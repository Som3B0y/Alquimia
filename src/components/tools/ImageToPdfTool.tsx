import { useEffect, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { ArrowLeft, ArrowRight, Download, Loader2, Plus, Trash2 } from 'lucide-react';
import { DropZone } from '../DropZone';
import { Notice } from '../Notice';
import { canvasToBlob, downloadBytes, formatBytes, loadImageElement, uid } from '../../utils/file';

interface ImgEntry {
  id: string;
  file: File;
  url: string;
  width: number;
  height: number;
}

type PageSizePreset = 'a4' | 'letter' | 'fit';
type Orientation = 'auto' | 'portrait' | 'landscape';
type MarginPreset = 0 | 20 | 44;

const PAGE_DIMS: Record<'a4' | 'letter', [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792],
};

export function ImageToPdfTool() {
  const [images, setImages] = useState<ImgEntry[]>([]);
  const [pageSize, setPageSize] = useState<PageSizePreset>('a4');
  const [orientation, setOrientation] = useState<Orientation>('auto');
  const [margin, setMargin] = useState<MarginPreset>(20);
  const [outputName, setOutputName] = useState('imagenes.pdf');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      images.forEach((img) => URL.revokeObjectURL(img.url));
    };
  }, [images]);

  const handleAddFiles = async (files: File[]) => {
    setError(null);
    setSuccess(null);
    const added: ImgEntry[] = [];
    const failed: string[] = [];

    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        failed.push(file.name);
        continue;
      }
      try {
        const url = URL.createObjectURL(file);
        const el = await loadImageElement(url);
        added.push({
          id: uid('img'),
          file,
          url,
          width: el.naturalWidth,
          height: el.naturalHeight,
        });
      } catch {
        failed.push(file.name);
      }
    }

    if (added.length > 0) setImages((prev) => [...prev, ...added]);
    if (failed.length > 0) {
      setError(`No se pudieron leer estas imágenes: ${failed.join(', ')}.`);
    }
  };

  const move = (idx: number, delta: number) => {
    setImages((prev) => {
      const target = idx + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const remove = (id: string) => {
    setImages((prev) => {
      const found = prev.find((i) => i.id === id);
      if (found) URL.revokeObjectURL(found.url);
      return prev.filter((i) => i.id !== id);
    });
  };

  const embedNormalized = async (doc: PDFDocument, entry: ImgEntry) => {
    if (entry.file.type === 'image/jpeg' || entry.file.type === 'image/jpg') {
      const buf = await entry.file.arrayBuffer();
      return doc.embedJpg(buf);
    }
    if (entry.file.type === 'image/png') {
      const buf = await entry.file.arrayBuffer();
      return doc.embedPng(buf);
    }
    // WebP, GIF, BMP, etc.: transcode cleanly to PNG via local Canvas
    const imgEl = await loadImageElement(entry.url);
    const canvas = document.createElement('canvas');
    canvas.width = imgEl.naturalWidth;
    canvas.height = imgEl.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No se pudo procesar la imagen.');
    ctx.drawImage(imgEl, 0, 0);
    const pngBlob = await canvasToBlob(canvas, 'image/png');
    return doc.embedPng(await pngBlob.arrayBuffer());
  };

  const handleGenerate = async () => {
    if (images.length === 0) return;
    setProcessing(true);
    setError(null);
    setSuccess(null);

    try {
      const doc = await PDFDocument.create();
      for (const entry of images) {
        const embedded = await embedNormalized(doc, entry);
        const imgW = embedded.width;
        const imgH = embedded.height;

        if (pageSize === 'fit') {
          const page = doc.addPage([imgW + margin * 2, imgH + margin * 2]);
          page.drawImage(embedded, { x: margin, y: margin, width: imgW, height: imgH });
        } else {
          let [pw, ph] = PAGE_DIMS[pageSize];
          const isImgLandscape = imgW > imgH;
          if (
            orientation === 'landscape' ||
            (orientation === 'auto' && isImgLandscape)
          ) {
            [pw, ph] = [ph, pw];
          }
          const page = doc.addPage([pw, ph]);
          const maxW = Math.max(10, pw - margin * 2);
          const maxH = Math.max(10, ph - margin * 2);
          const ratio = Math.min(maxW / imgW, maxH / imgH);
          const drawW = imgW * ratio;
          const drawH = imgH * ratio;
          page.drawImage(embedded, {
            x: (pw - drawW) / 2,
            y: (ph - drawH) / 2,
            width: drawW,
            height: drawH,
          });
        }
      }

      const saved = await doc.save();
      const name = outputName.trim().toLowerCase().endsWith('.pdf')
        ? outputName.trim()
        : `${outputName.trim() || 'imagenes'}.pdf`;
      downloadBytes(saved, name, 'application/pdf');
      setSuccess(
        `PDF creado con ${images.length} ${images.length === 1 ? 'imagen' : 'imágenes'} (${formatBytes(saved.byteLength)}).`
      );
    } catch {
      setError('Ocurrió un error al crear el PDF a partir de las imágenes.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-5">
      {images.length === 0 ? (
        <DropZone
          accept="image/*"
          multiple
          title="Arrastra tus imágenes aquí"
          subtitle="Admite JPG, PNG, WebP, GIF y BMP. Las ordenas antes de generar el PDF."
          buttonLabel="Elegir imágenes"
          onFiles={handleAddFiles}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
          <div className="overflow-hidden rounded-xl border border-[#222229] bg-[#0e0e11]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#222229] px-5 py-3.5">
              <p className="text-[13px] text-[#9a9aa6] tabular-nums">
                <span className="font-semibold text-[#f4f4f6]">
                  {images.length} {images.length === 1 ? 'imagen' : 'imágenes'}
                </span>{' '}
                · {formatBytes(images.reduce((s, i) => s + i.file.size, 0))}
              </p>
              <div className="flex items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#222229] bg-[#0e0e11] px-3 py-1.5 text-[12px] font-medium text-[#f4f4f6] hover:bg-[#16161b] whitespace-nowrap">
                  <Plus className="h-3.5 w-3.5" />
                  <span>Añadir más</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files) handleAddFiles(Array.from(e.target.files));
                      e.target.value = '';
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    images.forEach((img) => URL.revokeObjectURL(img.url));
                    setImages([]);
                    setSuccess(null);
                  }}
                  className="rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#9a9aa6] hover:bg-[#16161b] hover:text-[#f26b6b]"
                >
                  Vaciar
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 p-5 sm:grid-cols-3 md:grid-cols-4">
              {images.map((img, idx) => (
                <div
                  key={img.id}
                  className="flex flex-col overflow-hidden rounded-lg border border-[#222229] bg-[#16161b]"
                >
                  <div className="flex aspect-[3/4] items-center justify-center overflow-hidden bg-white p-2">
                    <img
                      src={img.url}
                      alt={img.file.name}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <div className="px-2.5 py-1.5">
                    <p className="truncate text-[12px] font-medium text-[#f4f4f6]">
                      {img.file.name}
                    </p>
                    <p className="font-mono text-[11px] text-[#787886] tabular-nums">
                      {img.width}×{img.height}
                    </p>
                  </div>
                  <div className="grid grid-cols-3 border-t border-[#222229] bg-[#0e0e11]">
                    <button
                      type="button"
                      onClick={() => move(idx, -1)}
                      disabled={idx === 0}
                      title="Mover antes"
                      className="flex h-8 items-center justify-center text-[#9a9aa6] hover:bg-[#16161b] hover:text-[#f4f4f6] disabled:opacity-30"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(idx, 1)}
                      disabled={idx === images.length - 1}
                      title="Mover después"
                      className="flex h-8 items-center justify-center text-[#9a9aa6] hover:bg-[#16161b] hover:text-[#f4f4f6] disabled:opacity-30"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(img.id)}
                      title="Quitar imagen"
                      className="flex h-8 items-center justify-center text-[#9a9aa6] hover:bg-[#261212] hover:text-[#f26b6b]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <aside className="space-y-4 rounded-xl border border-[#222229] bg-[#0e0e11] p-5">
            <h2 className="font-display text-[15px] font-semibold text-[#f4f4f6]">
              Configuración de página
            </h2>

            <div>
              <span className="block text-[12.5px] font-medium text-[#f4f4f6]">Tamaño de hoja</span>
              <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-[#16161b] p-1">
                {(
                  [
                    { id: 'a4', label: 'A4' },
                    { id: 'letter', label: 'Carta' },
                    { id: 'fit', label: 'Ajustar' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPageSize(opt.id)}
                    className={`rounded-md py-1.5 text-[12.5px] font-medium transition-colors ${
                      pageSize === opt.id
                        ? 'bg-[#26262e] text-[#f4f4f6]'
                        : 'text-[#9a9aa6] hover:text-[#f4f4f6]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {pageSize !== 'fit' && (
              <div>
                <span className="block text-[12.5px] font-medium text-[#f4f4f6]">Orientación</span>
                <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-[#16161b] p-1">
                  {(
                    [
                      { id: 'auto', label: 'Auto' },
                      { id: 'portrait', label: 'Vertical' },
                      { id: 'landscape', label: 'Horizontal' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setOrientation(opt.id)}
                      className={`rounded-md py-1.5 text-[12px] font-medium transition-colors ${
                        orientation === opt.id
                          ? 'bg-[#26262e] text-[#f4f4f6]'
                          : 'text-[#9a9aa6] hover:text-[#f4f4f6]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <span className="block text-[12.5px] font-medium text-[#f4f4f6]">Margen</span>
              <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-[#16161b] p-1">
                {(
                  [
                    { val: 0, label: 'Ninguno' },
                    { val: 20, label: 'Pequeño' },
                    { val: 44, label: 'Amplio' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setMargin(opt.val)}
                    className={`rounded-md py-1.5 text-[12px] font-medium transition-colors ${
                      margin === opt.val
                        ? 'bg-[#26262e] text-[#f4f4f6]'
                        : 'text-[#9a9aa6] hover:text-[#f4f4f6]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="img-pdf-name"
                className="block text-[12.5px] font-medium text-[#f4f4f6]"
              >
                Nombre de salida
              </label>
              <input
                id="img-pdf-name"
                type="text"
                value={outputName}
                onChange={(e) => setOutputName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#30303a] bg-[#0e0e11] px-3 py-2 text-[13px] text-[#f4f4f6] focus:border-[#f05a3e] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleGenerate}
              disabled={processing}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#f05a3e] px-4 py-2.5 text-[13.5px] font-medium text-white transition-colors hover:bg-[#dc4a2f] disabled:opacity-50"
            >
              {processing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Generando PDF…</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  <span>Crear y descargar PDF</span>
                </>
              )}
            </button>
          </aside>
        </div>
      )}

      {error && <Notice variant="error" message={error} />}
      {success && <Notice variant="success" message={success} />}
    </div>
  );
}
