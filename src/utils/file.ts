export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const exp = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, exp);
  return `${value >= 100 || exp === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[exp]}`;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadBytes(bytes: Uint8Array, filename: string, mime = 'application/pdf'): void {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  downloadBlob(new Blob([buffer], { type: mime }), filename);
}

export function downloadText(text: string, filename: string, mime = 'text/plain;charset=utf-8'): void {
  downloadBlob(new Blob([text], { type: mime }), filename);
}

export function stripExtension(filename: string): string {
  const idx = filename.lastIndexOf('.');
  return idx > 0 ? filename.slice(0, idx) : filename;
}

export function getExtension(filename: string): string {
  const idx = filename.lastIndexOf('.');
  return idx >= 0 ? filename.slice(idx + 1).toLowerCase() : '';
}

export function uid(prefix = 'item'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Parses human page range notation like "1-3, 5, 8-10" into sorted unique 1-based page numbers.
 */
export function parsePageRanges(input: string, maxPages: number): number[] {
  const trimmed = input.trim();
  if (!trimmed) return [];
  const result = new Set<number>();
  const segments = trimmed.split(',');

  for (const rawSegment of segments) {
    const seg = rawSegment.trim();
    if (!seg) continue;
    const rangeMatch = seg.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeMatch) {
      const start = Math.max(1, parseInt(rangeMatch[1], 10));
      const end = Math.min(maxPages, parseInt(rangeMatch[2], 10));
      const low = Math.min(start, end);
      const high = Math.max(start, end);
      for (let i = low; i <= high; i++) {
        if (i >= 1 && i <= maxPages) result.add(i);
      }
    } else if (/^\d+$/.test(seg)) {
      const page = parseInt(seg, 10);
      if (page >= 1 && page <= maxPages) result.add(page);
    }
  }

  return Array.from(result).sort((a, b) => a - b);
}

/**
 * Groups page ranges into separate arrays, e.g. "1-3, 4-6" -> [[1,2,3], [4,5,6]]
 */
export function parseRangeGroups(input: string, maxPages: number): number[][] {
  const groups: number[][] = [];
  const segments = input.split(',');

  for (const rawSegment of segments) {
    const seg = rawSegment.trim();
    if (!seg) continue;
    const rangeMatch = seg.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeMatch) {
      const start = Math.max(1, parseInt(rangeMatch[1], 10));
      const end = Math.min(maxPages, parseInt(rangeMatch[2], 10));
      if (start <= maxPages && end >= 1) {
        const low = Math.min(start, end);
        const high = Math.max(start, end);
        const group: number[] = [];
        for (let i = low; i <= high; i++) group.push(i);
        if (group.length > 0) groups.push(group);
      }
    } else if (/^\d+$/.test(seg)) {
      const page = parseInt(seg, 10);
      if (page >= 1 && page <= maxPages) groups.push([page]);
    }
  }

  return groups;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo cargar la imagen.'));
    img.src = src;
  });
}

export function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('No se pudo generar la imagen de salida.'));
      },
      mime,
      quality
    );
  });
}

export function toArrayBufferCopy(data: ArrayBuffer | Uint8Array): Uint8Array {
  if (data instanceof Uint8Array) {
    return data.slice();
  }
  return new Uint8Array(data.slice(0));
}
