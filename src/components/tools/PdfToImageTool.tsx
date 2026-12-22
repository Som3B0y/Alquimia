import { useEffect, useState } from 'react';
import JSZip from 'jszip';
import { Archive, Download, Loader2, RefreshCw } from 'lucide-react';
import { DropZone } from '../DropZone';
import { Notice } from '../Notice';
import {
  downloadBlob,
  formatBytes,
  parsePageRanges,
  stripExtension,
  toArrayBufferCopy,
} from '../../utils/file';
import { loadPdfProxy, renderPageToBlob } from '../../utils/pdfEngine';

type ImgFormat = 'image/png' | 'image/jpeg' | 'image/webp';

interface RenderedImage {
  pageNumber: number;
  blob: Blob;
  url: string;
  width: number;
  height: number;
}

const FORMAT_EXT: Record<ImgFormat, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

export function PdfToImageTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);

  const [format, setFormat] = useState<ImgFormat>('image/png');
  const [scale, setScale] = useState(2);
  const [quality, setQuality] = useState(0.9);
  const [rangeText, setRangeText] = useState('');

  const [results, setResults] = useState<RenderedImage[]>([]);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      results.forEach((r) => URL.revokeObjectURL(r.url));
    };
  }, [results]);

  const clearResults = () => {
    results.forEach((r) => URL.revokeObjectURL(r.url));
    setResults([]);
  };

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError(null);
    setSuccess(null);
    clearResults();

    try {
      const rawBytes = toArrayBufferCopy(await f.arrayBuffer());
      const loaded = await loadPdfProxy(rawBytes);
      setFile(f);
      setBytes(rawBytes);
      setPageCount(loaded.numPages);
      setRangeText(`1-${loaded.numPages}`);
      await loaded.destroy();
    } catch {
      setFile(null);
      setBytes(null);
      setError('No se pudo leer el PDF. Verifica que no tenga contraseña.');
    }
  };

  const handleConvert = async () => {
    if (!bytes || !file) return;
    const pages = rangeText.trim()
      ? parsePageRanges(rangeText, pageCount)
      : Array.from({ length: pageCount }, (_, i) => i + 1);
    if (pages.length === 0) {
      setError(`Especifica páginas válidas entre 1 y ${pageCount}.`);
      return;
    }

    clearResults();
    setError(null);
    setSuccess(null);
    setProgress({ current: 0, total: pages.length });

    try {
      const loaded = await loadPdfProxy(bytes);
      const rendered: RenderedImage[] = [];
      for (let i = 0; i < pages.length; i++) {
        const pageNum = pages[i];
        const { blob, width, height } = await renderPageToBlob(loaded.proxy, pageNum, {
          scale,
          format,
          quality,
        });
        rendered.push({
          pageNumber: pageNum,
          blob,
          url: URL.createObjectURL(blob),
          width,
          height,
        });
        setProgress({ current: i + 1, total: pages.length });
      }
      await loaded.destroy();
      setResults(rendered);
      setSuccess(
        `Se convirtieron ${rendered.length} páginas a ${FORMAT_EXT[format].toUpperCase()}.`
      );
    } catch {
      setError('Ocurrió un error al renderizar las páginas.');
    } finally {
      setProgress(null);
    }
  };

  const handleDownloadAll = async () => {
    if (!file || results.length === 0) return;
    const zip = new JSZip();
    const base = stripExtension(file.name);
    const ext = FORMAT_EXT[format];
    results.forEach((item) => {
      zip.file(`${base}-pag-${String(item.pageNumber).padStart(2, '0')}.${ext}`, item.blob);
    });
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(zipBlob, `${base}-imagenes.zip`);
  };

  if (!file) {
    return (
      <div className="space-y-4">
        <DropZone
          accept="application/pdf,.pdf"
          title="Suelta un PDF para pasarlo a imágenes"
          subtitle="Convierte páginas completas a PNG, JPG o WebP eligiendo la resolución y el rango."
          buttonLabel="Elegir archivo PDF"
          onFiles={handleFile}
        />
        {error && <Notice variant="error" message={error} />}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="overflow-hidden rounded-xl border border-[#222229] bg-[#0e0e11]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#222229] px-5 py-3.5">
            <div className="min-w-0">
              <p className="truncate text-[13.5px] font-semibold text-[#f4f4f6]">{file.name}</p>
              <p className="text-[12px] text-[#9a9aa6] tabular-nums">
                {pageCount} {pageCount === 1 ? 'página' : 'páginas'} · {formatBytes(file.size)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {results.length > 1 && (
                <button
                  type="button"
                  onClick={handleDownloadAll}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#222229] bg-[#0e0e11] px-3 py-1.5 text-[12px] font-medium text-[#f4f4f6] hover:bg-[#16161b] whitespace-nowrap"
                >
                  <Archive className="h-3.5 w-3.5" />
                  <span>Descargar todo (ZIP)</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  clearResults();
                  setFile(null);
                  setBytes(null);
                  setError(null);
                  setSuccess(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#9a9aa6] hover:bg-[#16161b] hover:text-[#f4f4f6] whitespace-nowrap"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Cambiar PDF</span>
              </button>
            </div>
          </div>

          <div className="p-5">
            {progress ? (
              <div className="flex flex-col items-center justify-center gap-3 py-16">
                <Loader2 className="h-5 w-5 animate-spin text-[#f05a3e]" />
                <p className="text-[13.5px] text-[#9a9aa6] tabular-nums">
                  Renderizando página {progress.current} de {progress.total}…
                </p>
              </div>
            ) : results.length === 0 ? (
              <div className="py-14 text-center text-[13.5px] text-[#9a9aa6]">
                Ajusta el formato y la resolución a la derecha y pulsa <strong className="font-medium text-[#f4f4f6]">Convertir páginas</strong>.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {results.map((item) => (
                  <div
                    key={item.pageNumber}
                    className="flex flex-col overflow-hidden rounded-lg border border-[#222229] bg-[#16161b]"
                  >
                    <div className="flex aspect-[3/4] items-center justify-center overflow-hidden bg-white p-2.5">
                      <img
                        src={item.url}
                        alt={`Página ${item.pageNumber}`}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-[#222229] bg-[#0e0e11] px-3 py-2">
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-medium text-[#f4f4f6] tabular-nums">
                          Página {item.pageNumber}
                        </p>
                        <p className="font-mono text-[11px] text-[#787886] tabular-nums">
                          {item.width}×{item.height} · {formatBytes(item.blob.size)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          downloadBlob(
                            item.blob,
                            `${stripExtension(file.name)}-pag-${String(item.pageNumber).padStart(2, '0')}.${FORMAT_EXT[format]}`
                          )
                        }
                        className="inline-flex h-8 items-center gap-1 rounded-md border border-[#222229] px-2.5 text-[12px] font-medium text-[#f4f4f6] hover:bg-[#16161b]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Bajar</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <aside className="space-y-4 rounded-xl border border-[#222229] bg-[#0e0e11] p-5">
          <div>
            <h2 className="font-display text-[15px] font-semibold text-[#f4f4f6]">
              Ajustes de exportación
            </h2>
          </div>

          <div>
            <span className="block text-[12.5px] font-medium text-[#f4f4f6]">Formato</span>
            <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-[#16161b] p-1">
              {(
                [
                  { id: 'image/png', label: 'PNG' },
                  { id: 'image/jpeg', label: 'JPG' },
                  { id: 'image/webp', label: 'WebP' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFormat(opt.id)}
                  className={`rounded-md py-1.5 text-[12.5px] font-medium transition-colors ${
                    format === opt.id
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
            <div className="flex items-center justify-between text-[12.5px]">
              <label htmlFor="pdf-img-scale" className="font-medium text-[#f4f4f6]">
                Resolución
              </label>
              <span className="font-mono text-[#9a9aa6] tabular-nums">
                {Math.round(scale * 72)} DPI ({scale}x)
              </span>
            </div>
            <input
              id="pdf-img-scale"
              type="range"
              min={1}
              max={3}
              step={0.5}
              value={scale}
              onChange={(e) => setScale(parseFloat(e.target.value))}
              className="mt-2 w-full accent-[#f05a3e]"
            />
          </div>

          {format !== 'image/png' && (
            <div>
              <div className="flex items-center justify-between text-[12.5px]">
                <label htmlFor="pdf-img-quality" className="font-medium text-[#f4f4f6]">
                  Calidad
                </label>
                <span className="font-mono text-[#9a9aa6] tabular-nums">
                  {Math.round(quality * 100)}%
                </span>
              </div>
              <input
                id="pdf-img-quality"
                type="range"
                min={0.5}
                max={1}
                step={0.05}
                value={quality}
                onChange={(e) => setQuality(parseFloat(e.target.value))}
                className="mt-2 w-full accent-[#f05a3e]"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="pdf-img-range"
              className="block text-[12.5px] font-medium text-[#f4f4f6]"
            >
              Páginas a convertir
            </label>
            <input
              id="pdf-img-range"
              type="text"
              value={rangeText}
              onChange={(e) => setRangeText(e.target.value)}
              placeholder={`1-${pageCount}`}
              className="mt-1.5 w-full rounded-lg border border-[#30303a] bg-[#0e0e11] px-3 py-2 font-mono text-[13px] text-[#f4f4f6] focus:border-[#f05a3e] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleConvert}
            disabled={progress !== null}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#f05a3e] px-4 py-2.5 text-[13.5px] font-medium text-white transition-colors hover:bg-[#dc4a2f] disabled:opacity-50"
          >
            {progress ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Convirtiendo…</span>
              </>
            ) : (
              <span>Convertir páginas</span>
            )}
          </button>
        </aside>
      </div>

      {error && <Notice variant="error" message={error} />}
      {success && <Notice variant="success" message={success} />}
    </div>
  );
}
