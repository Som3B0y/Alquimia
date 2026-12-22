import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

export interface LoadedPdfDocument {
  numPages: number;
  proxy: pdfjsLib.PDFDocumentProxy;
  destroy: () => Promise<void>;
}

export async function loadPdfProxy(data: Uint8Array): Promise<LoadedPdfDocument> {
  // Pass a copy so pdf.js transferring the buffer to its worker never detaches caller data
  const copy = data.slice();
  const loadingTask = pdfjsLib.getDocument({ data: copy });
  const proxy = await loadingTask.promise;
  return {
    numPages: proxy.numPages,
    proxy,
    destroy: async () => {
      await loadingTask.destroy();
    },
  };
}

export async function renderPageToDataUrl(
  proxy: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  options: { scale?: number; format?: 'image/png' | 'image/jpeg' | 'image/webp'; quality?: number; rotation?: number } = {}
): Promise<{ dataUrl: string; width: number; height: number }> {
  const { scale = 0.5, format = 'image/jpeg', quality = 0.82, rotation } = options;
  const page = await proxy.getPage(pageNumber);
  const baseRotation = rotation !== undefined ? (page.rotate + rotation + 360) % 360 : undefined;
  const viewport = page.getViewport({
    scale,
    ...(baseRotation !== undefined ? { rotation: baseRotation } : {}),
  });

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el lienzo 2D.');
  }

  if (format === 'image/jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  await page.render({ canvasContext: ctx, viewport, canvas }).promise;
  const dataUrl = canvas.toDataURL(format, quality);
  page.cleanup();
  return { dataUrl, width: canvas.width, height: canvas.height };
}

export async function renderPageToBlob(
  proxy: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  options: { scale?: number; format?: 'image/png' | 'image/jpeg' | 'image/webp'; quality?: number } = {}
): Promise<{ blob: Blob; width: number; height: number }> {
  const { scale = 2, format = 'image/png', quality = 0.9 } = options;
  const page = await proxy.getPage(pageNumber);
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el lienzo 2D.');
  }

  if (format === 'image/jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  await page.render({ canvasContext: ctx, viewport, canvas }).promise;
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error('No se pudo exportar la página como imagen.'));
      },
      format,
      quality
    );
  });
  page.cleanup();
  return { blob, width: canvas.width, height: canvas.height };
}

export async function extractPdfTextByPage(
  proxy: pdfjsLib.PDFDocumentProxy,
  onProgress?: (current: number, total: number) => void
): Promise<{ pageNumber: number; text: string }[]> {
  const results: { pageNumber: number; text: string }[] = [];
  for (let i = 1; i <= proxy.numPages; i++) {
    const page = await proxy.getPage(i);
    const content = await page.getTextContent();
    let lastY: number | null = null;
    const lines: string[] = [];
    let currentLine = '';

    for (const item of content.items) {
      if ('str' in item) {
        const y = Array.isArray(item.transform) ? item.transform[5] : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
          lines.push(currentLine.trimEnd());
          currentLine = '';
        }
        currentLine += item.str + (item.hasEOL ? '\n' : '');
        if (item.hasEOL) {
          lines.push(currentLine.trimEnd());
          currentLine = '';
          lastY = null;
        } else {
          lastY = y;
        }
      }
    }
    if (currentLine.trim()) lines.push(currentLine.trimEnd());
    results.push({ pageNumber: i, text: lines.join('\n').trim() });
    page.cleanup();
    onProgress?.(i, proxy.numPages);
  }
  return results;
}
