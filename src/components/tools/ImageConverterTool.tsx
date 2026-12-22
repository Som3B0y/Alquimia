import { useEffect, useState } from 'react';
import JSZip from 'jszip';
import { Archive, Download, Loader2, Plus, Trash2 } from 'lucide-react';
import { DropZone } from '../DropZone';
import { Notice } from '../Notice';
import {
  canvasToBlob,
  downloadBlob,
  formatBytes,
  loadImageElement,
  stripExtension,
  uid,
} from '../../utils/file';

type OutputFormat = 'image/webp' | 'image/jpeg' | 'image/png';

interface ImgQueueItem {
  id: string;
  file: File;
  srcUrl: string;
  width: number;
  height: number;
  outputBlob?: Blob;
  outputExt?: string;
}

const EXT_MAP: Record<OutputFormat, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png',
};

export function ImageConverterTool() {
  const [items, setItems] = useState<ImgQueueItem[]>([]);
  const [targetFormat, setTargetFormat] = useState<OutputFormat>('image/webp');
  const [quality, setQuality] = useState(0.85);
  const [bgColor, setBgColor] = useState('#ffffff');
  const [maxWidth, setMaxWidth] = useState<string>('');
  const [converting, setConverting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      items.forEach((i) => URL.revokeObjectURL(i.srcUrl));
    };
  }, [items]);

  const handleAddFiles = async (files: File[]) => {
    setError(null);
    setSuccess(null);
    const added: ImgQueueItem[] = [];

    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      try {
        const srcUrl = URL.createObjectURL(file);
        const el = await loadImageElement(srcUrl);
        added.push({
          id: uid('imgc'),
          file,
          srcUrl,
          width: el.naturalWidth,
          height: el.naturalHeight,
        });
      } catch {
        setError(`No se pudo abrir ${file.name}.`);
      }
    }
    if (added.length > 0) setItems((prev) => [...prev, ...added]);
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.srcUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleConvertAll = async () => {
    if (items.length === 0) return;
    setConverting(true);
    setError(null);
    setSuccess(null);

    try {
      const parsedMaxW = maxWidth.trim() ? parseInt(maxWidth, 10) : 0;
      const ext = EXT_MAP[targetFormat];
      const nextItems: ImgQueueItem[] = [];

      for (const item of items) {
        const el = await loadImageElement(item.srcUrl);
        let w = el.naturalWidth;
        let h = el.naturalHeight;
        if (parsedMaxW > 0 && w > parsedMaxW) {
          const ratio = parsedMaxW / w;
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Error de canvas');

        if (targetFormat === 'image/jpeg') {
          ctx.fillStyle = bgColor;
          ctx.fillRect(0, 0, w, h);
        }
        ctx.drawImage(el, 0, 0, w, h);
        const blob = await canvasToBlob(canvas, targetFormat, quality);
        nextItems.push({ ...item, outputBlob: blob, outputExt: ext });
      }

      setItems(nextItems);
      setSuccess(
        `Se convirtieron ${nextItems.length} ${nextItems.length === 1 ? 'imagen' : 'imágenes'} a ${ext.toUpperCase()}.`
      );
    } catch {
      setError('Ocurrió un problema al convertir una o más imágenes.');
    } finally {
      setConverting(false);
    }
  };

  const handleDownloadZip = async () => {
    const converted = items.filter((i) => i.outputBlob && i.outputExt);
    if (converted.length === 0) return;
    const zip = new JSZip();
    converted.forEach((item) => {
      zip.file(`${stripExtension(item.file.name)}.${item.outputExt}`, item.outputBlob!);
    });
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(zipBlob, `imagenes-convertidas.zip`);
  };

  const convertedCount = items.filter((i) => Boolean(i.outputBlob)).length;

  return (
    <div className="space-y-5">
      {items.length === 0 ? (
        <DropZone
          accept="image/*"
          multiple
          title="Arrastra las imágenes que quieras convertir"
          subtitle="Convierte en lote entre PNG, JPG y WebP ajustando calidad, fondo y ancho máximo."
          buttonLabel="Elegir imágenes"
          onFiles={handleAddFiles}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
          <div className="overflow-hidden rounded-xl border border-[#222229] bg-[#0e0e11]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#222229] px-5 py-3.5">
              <p className="text-[13px] text-[#9a9aa6] tabular-nums">
                <span className="font-semibold text-[#f4f4f6]">
                  {items.length} {items.length === 1 ? 'imagen' : 'imágenes'}
                </span>
                {convertedCount > 0 && ` · ${convertedCount} listas`}
              </p>
              <div className="flex items-center gap-2">
                {convertedCount > 1 && (
                  <button
                    type="button"
                    onClick={handleDownloadZip}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#222229] bg-[#0e0e11] px-3 py-1.5 text-[12px] font-medium text-[#f4f4f6] hover:bg-[#16161b] whitespace-nowrap"
                  >
                    <Archive className="h-3.5 w-3.5" />
                    <span>Descargar ZIP</span>
                  </button>
                )}
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#222229] bg-[#0e0e11] px-3 py-1.5 text-[12px] font-medium text-[#f4f4f6] hover:bg-[#16161b] whitespace-nowrap">
                  <Plus className="h-3.5 w-3.5" />
                  <span>Añadir</span>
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
                    items.forEach((i) => URL.revokeObjectURL(i.srcUrl));
                    setItems([]);
                    setSuccess(null);
                  }}
                  className="rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#9a9aa6] hover:bg-[#16161b] hover:text-[#f26b6b]"
                >
                  Vaciar
                </button>
              </div>
            </div>

            <ul className="divide-y divide-[#1f1f26]">
              {items.map((item) => {
                const diffPct = item.outputBlob
                  ? Math.round(((item.file.size - item.outputBlob.size) / item.file.size) * 100)
                  : null;
                return (
                  <li key={item.id} className="flex items-center gap-3 px-5 py-3">
                    <img
                      src={item.srcUrl}
                      alt={item.file.name}
                      className="h-12 w-12 shrink-0 rounded-md border border-[#222229] bg-[#16161b] object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-medium text-[#f4f4f6]">
                        {item.file.name}
                      </p>
                      <p className="font-mono text-[11.5px] text-[#9a9aa6] tabular-nums">
                        {item.width}×{item.height} · {formatBytes(item.file.size)}
                        {item.outputBlob && (
                          <>
                            {' → '}
                            <span className="text-[#f4f4f6]">
                              {item.outputExt?.toUpperCase()} {formatBytes(item.outputBlob.size)}
                            </span>
                            {diffPct !== null && (
                              <span
                                className={
                                  diffPct > 0 ? ' ml-1 text-[#34c77b]' : ' ml-1 text-[#787886]'
                                }
                              >
                                ({diffPct > 0 ? `-${diffPct}%` : `+${Math.abs(diffPct)}%`})
                              </span>
                            )}
                          </>
                        )}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {item.outputBlob && (
                        <button
                          type="button"
                          onClick={() =>
                            downloadBlob(
                              item.outputBlob!,
                              `${stripExtension(item.file.name)}.${item.outputExt}`
                            )
                          }
                          className="inline-flex h-8 items-center gap-1 rounded-md border border-[#222229] px-2.5 text-[12px] font-medium text-[#f4f4f6] hover:bg-[#16161b]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Bajar</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        title="Quitar"
                        className="flex h-8 w-8 items-center justify-center rounded-md text-[#9a9aa6] hover:bg-[#261212] hover:text-[#f26b6b]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <aside className="space-y-4 rounded-xl border border-[#222229] bg-[#0e0e11] p-5">
            <h2 className="font-display text-[15px] font-semibold text-[#f4f4f6]">
              Opciones de conversión
            </h2>

            <div>
              <span className="block text-[12.5px] font-medium text-[#f4f4f6]">Formato final</span>
              <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-[#16161b] p-1">
                {(
                  [
                    { id: 'image/webp', label: 'WebP' },
                    { id: 'image/jpeg', label: 'JPG' },
                    { id: 'image/png', label: 'PNG' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTargetFormat(opt.id)}
                    className={`rounded-md py-1.5 text-[12.5px] font-medium transition-colors ${
                      targetFormat === opt.id
                        ? 'bg-[#26262e] text-[#f4f4f6]'
                        : 'text-[#9a9aa6] hover:text-[#f4f4f6]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {targetFormat !== 'image/png' && (
              <div>
                <div className="flex justify-between text-[12.5px]">
                  <span className="font-medium text-[#f4f4f6]">Calidad</span>
                  <span className="font-mono text-[#9a9aa6] tabular-nums">
                    {Math.round(quality * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={1}
                  step={0.05}
                  value={quality}
                  onChange={(e) => setQuality(parseFloat(e.target.value))}
                  className="mt-2 w-full accent-[#f05a3e]"
                />
              </div>
            )}

            {targetFormat === 'image/jpeg' && (
              <div className="flex items-center justify-between text-[12.5px]">
                <label htmlFor="jpg-bg" className="font-medium text-[#f4f4f6]">
                  Fondo para transparencias
                </label>
                <input
                  id="jpg-bg"
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="h-7 w-12 cursor-pointer rounded border border-[#30303a] bg-[#0e0e11] p-0.5"
                />
              </div>
            )}

            <div>
              <label htmlFor="img-max-w" className="block text-[12.5px] font-medium text-[#f4f4f6]">
                Ancho máximo (opcional)
              </label>
              <input
                id="img-max-w"
                type="number"
                min={16}
                placeholder="Mantener original"
                value={maxWidth}
                onChange={(e) => setMaxWidth(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#30303a] bg-[#0e0e11] px-3 py-2 font-mono text-[13px] text-[#f4f4f6] focus:border-[#f05a3e] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleConvertAll}
              disabled={converting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#f05a3e] px-4 py-2.5 text-[13.5px] font-medium text-white transition-colors hover:bg-[#dc4a2f] disabled:opacity-50"
            >
              {converting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Convirtiendo…</span>
                </>
              ) : (
                <span>Convertir {items.length === 1 ? 'imagen' : `${items.length} imágenes`}</span>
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
