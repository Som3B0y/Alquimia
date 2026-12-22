import { useEffect, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import { Check, Download, Loader2, RefreshCw } from 'lucide-react';
import { DropZone } from '../DropZone';
import { Notice } from '../Notice';
import {
  downloadBlob,
  downloadBytes,
  formatBytes,
  parsePageRanges,
  parseRangeGroups,
  stripExtension,
  toArrayBufferCopy,
} from '../../utils/file';
import { loadPdfProxy, renderPageToDataUrl } from '../../utils/pdfEngine';

type SplitMode = 'selected' | 'range-single' | 'range-zip' | 'every-page';

interface PageThumb {
  pageNumber: number;
  dataUrl: string;
}

export function SplitPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [thumbs, setThumbs] = useState<PageThumb[]>([]);
  const [loadingThumbs, setLoadingThumbs] = useState(false);

  const [mode, setMode] = useState<SplitMode>('selected');
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [rangeText, setRangeText] = useState('');

  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      setThumbs([]);
    };
  }, []);

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError(null);
    setSuccess(null);
    setThumbs([]);
    setSelected(new Set());

    try {
      const buffer = await f.arrayBuffer();
      const rawBytes = toArrayBufferCopy(buffer);
      const doc = await PDFDocument.load(rawBytes);
      const total = doc.getPageCount();
      setFile(f);
      setBytes(rawBytes);
      setPageCount(total);
      setRangeText(total > 1 ? `1-${Math.min(2, total)}` : '1');

      setLoadingThumbs(true);
      const loaded = await loadPdfProxy(rawBytes);
      const previewLimit = Math.min(total, 60);
      const rendered: PageThumb[] = [];
      for (let i = 1; i <= previewLimit; i++) {
        const res = await renderPageToDataUrl(loaded.proxy, i, { scale: 0.35, quality: 0.72 });
        rendered.push({ pageNumber: i, dataUrl: res.dataUrl });
        setThumbs([...rendered]);
      }
      await loaded.destroy();
    } catch {
      setFile(null);
      setBytes(null);
      setPageCount(0);
      setError('No se pudo leer este archivo PDF. Verifica que no tenga contraseña ni esté dañado.');
    } finally {
      setLoadingThumbs(false);
    }
  };

  const togglePage = (pageNum: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(pageNum)) next.delete(pageNum);
      else next.add(pageNum);
      return next;
    });
  };

  const handleExecute = async () => {
    if (!bytes || !file) return;
    setError(null);
    setSuccess(null);
    setProcessing(true);

    try {
      const baseName = stripExtension(file.name);
      const srcDoc = await PDFDocument.load(bytes);

      if (mode === 'selected') {
        const pages = Array.from(selected).sort((a, b) => a - b);
        if (pages.length === 0) {
          setError('Selecciona al menos una página haciendo clic en las miniaturas.');
          setProcessing(false);
          return;
        }
        const out = await PDFDocument.create();
        const copied = await out.copyPages(srcDoc, pages.map((p) => p - 1));
        copied.forEach((p) => out.addPage(p));
        const saved = await out.save();
        downloadBytes(saved, `${baseName}-seleccion.pdf`, 'application/pdf');
        setSuccess(`Se extrajeron ${pages.length} páginas en un nuevo PDF (${formatBytes(saved.byteLength)}).`);
      } else if (mode === 'range-single') {
        const pages = parsePageRanges(rangeText, pageCount);
        if (pages.length === 0) {
          setError(`Ingresa rangos válidos entre 1 y ${pageCount} (ejemplo: 1-3, 5).`);
          setProcessing(false);
          return;
        }
        const out = await PDFDocument.create();
        const copied = await out.copyPages(srcDoc, pages.map((p) => p - 1));
        copied.forEach((p) => out.addPage(p));
        const saved = await out.save();
        downloadBytes(saved, `${baseName}-paginas.pdf`, 'application/pdf');
        setSuccess(`PDF generado con ${pages.length} páginas (${formatBytes(saved.byteLength)}).`);
      } else if (mode === 'range-zip') {
        const groups = parseRangeGroups(rangeText, pageCount);
        if (groups.length === 0) {
          setError(`Ingresa uno o más rangos separados por coma (ejemplo: 1-2, 3-5).`);
          setProcessing(false);
          return;
        }
        const zip = new JSZip();
        for (let i = 0; i < groups.length; i++) {
          const group = groups[i];
          const out = await PDFDocument.create();
          const copied = await out.copyPages(srcDoc, group.map((p) => p - 1));
          copied.forEach((p) => out.addPage(p));
          const saved = await out.save();
          const label =
            group.length === 1 ? `p${group[0]}` : `p${group[0]}-${group[group.length - 1]}`;
          zip.file(`${baseName}-${label}.pdf`, saved);
        }
        const blob = await zip.generateAsync({ type: 'blob' });
        downloadBlob(blob, `${baseName}-partes.zip`);
        setSuccess(`Se generaron ${groups.length} archivos PDF dentro del ZIP (${formatBytes(blob.size)}).`);
      } else if (mode === 'every-page') {
        const zip = new JSZip();
        for (let i = 0; i < pageCount; i++) {
          const out = await PDFDocument.create();
          const [copied] = await out.copyPages(srcDoc, [i]);
          out.addPage(copied);
          const saved = await out.save();
          zip.file(`${baseName}-pag-${String(i + 1).padStart(2, '0')}.pdf`, saved);
        }
        const blob = await zip.generateAsync({ type: 'blob' });
        downloadBlob(blob, `${baseName}-por-pagina.zip`);
        setSuccess(`Se separaron ${pageCount} páginas en archivos individuales (${formatBytes(blob.size)}).`);
      }
    } catch {
      setError('No se pudo dividir el documento. Intenta con otro rango o archivo.');
    } finally {
      setProcessing(false);
    }
  };

  if (!file) {
    return (
      <div className="space-y-4">
        <DropZone
          accept="application/pdf,.pdf"
          title="Suelta el PDF que quieres dividir"
          subtitle="Podrás elegir páginas de forma visual, definir rangos o separar cada hoja en un ZIP."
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
                {mode === 'selected' && ` · ${selected.size} seleccionadas`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {mode === 'selected' && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setSelected(new Set(Array.from({ length: pageCount }, (_, i) => i + 1)))
                    }
                    className="rounded-lg border border-[#222229] px-2.5 py-1.5 text-[12px] font-medium text-[#f4f4f6] hover:bg-[#16161b] whitespace-nowrap"
                  >
                    Todas
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelected(new Set())}
                    className="rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#9a9aa6] hover:bg-[#16161b] whitespace-nowrap"
                  >
                    Ninguna
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setBytes(null);
                  setThumbs([]);
                  setSuccess(null);
                  setError(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#9a9aa6] hover:bg-[#16161b] hover:text-[#f4f4f6] whitespace-nowrap"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Cambiar PDF</span>
              </button>
            </div>
          </div>

          <div className="p-5">
            {loadingThumbs && thumbs.length === 0 ? (
              <div className="flex items-center justify-center gap-2 py-16 text-[13px] text-[#9a9aa6]">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Generando vista previa de páginas…</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {thumbs.map((thumb) => {
                  const isSelected = selected.has(thumb.pageNumber);
                  const interactive = mode === 'selected';
                  return (
                    <button
                      key={thumb.pageNumber}
                      type="button"
                      onClick={() => {
                        if (interactive) togglePage(thumb.pageNumber);
                        else {
                          setMode('selected');
                          togglePage(thumb.pageNumber);
                        }
                      }}
                      className={`group relative flex flex-col overflow-hidden rounded-lg border text-left transition-colors ${
                        interactive && isSelected
                          ? 'border-[#f05a3e] bg-[#24120f]'
                          : 'border-[#222229] bg-[#16161b] hover:border-[#464652]'
                      }`}
                    >
                      <div className="relative flex aspect-[3/4] w-full items-center justify-center overflow-hidden bg-white p-2">
                        <img
                          src={thumb.dataUrl}
                          alt={`Página ${thumb.pageNumber}`}
                          className="h-full w-full object-contain"
                        />
                        {interactive && isSelected && (
                          <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#f05a3e] text-white">
                            <Check className="h-3 w-3" strokeWidth={2.5} />
                          </span>
                        )}
                      </div>
                      <span className="px-2.5 py-1.5 font-mono text-[11.5px] text-[#9a9aa6] tabular-nums">
                        Pág. {thumb.pageNumber}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            {pageCount > 60 && (
              <p className="mt-4 text-[12px] text-[#787886]">
                Mostrando las primeras 60 miniaturas por rendimiento. Usa el modo de rangos para extraer cualquier página hasta la {pageCount}.
              </p>
            )}
          </div>
        </div>

        <aside className="space-y-4 rounded-xl border border-[#222229] bg-[#0e0e11] p-5">
          <div>
            <h2 className="font-display text-[15px] font-semibold text-[#f4f4f6]">
              Modo de división
            </h2>
            <p className="mt-1 text-[13px] text-[#9a9aa6]">
              Elige cómo quieres extraer o separar el documento.
            </p>
          </div>

          <div className="space-y-2">
            {[
              { id: 'selected', label: 'Extraer páginas seleccionadas', desc: 'Crea 1 PDF con las hojas marcadas.' },
              { id: 'range-single', label: 'Extraer rango en un PDF', desc: 'Ejemplo: 1-3, 5, 8.' },
              { id: 'range-zip', label: 'Separar rangos en ZIP', desc: 'Cada coma crea un PDF distinto.' },
              { id: 'every-page', label: 'Una página por archivo', desc: 'Descarga todo dentro de un ZIP.' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id as SplitMode)}
                className={`w-full rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                  mode === opt.id
                    ? 'border-[#f05a3e] bg-[#24120f]'
                    : 'border-[#222229] bg-[#0e0e11] hover:bg-[#141418]'
                }`}
              >
                <p className="text-[13px] font-medium text-[#f4f4f6]">{opt.label}</p>
                <p className="mt-0.5 text-[12px] text-[#9a9aa6]">{opt.desc}</p>
              </button>
            ))}
          </div>

          {(mode === 'range-single' || mode === 'range-zip') && (
            <div>
              <label
                htmlFor="split-range"
                className="block text-[12.5px] font-medium text-[#f4f4f6]"
              >
                Rangos de páginas (1–{pageCount})
              </label>
              <input
                id="split-range"
                type="text"
                value={rangeText}
                onChange={(e) => setRangeText(e.target.value)}
                placeholder="Ej: 1-3, 5, 7-9"
                className="mt-1.5 w-full rounded-lg border border-[#30303a] bg-[#0e0e11] px-3 py-2 font-mono text-[13px] text-[#f4f4f6] focus:border-[#f05a3e] focus:outline-none"
              />
            </div>
          )}

          <button
            type="button"
            onClick={handleExecute}
            disabled={processing}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#f05a3e] px-4 py-2.5 text-[13.5px] font-medium text-white transition-colors hover:bg-[#dc4a2f] disabled:opacity-50"
          >
            {processing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Procesando…</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                <span>
                  {mode === 'range-zip' || mode === 'every-page'
                    ? 'Dividir y descargar ZIP'
                    : 'Extraer y descargar PDF'}
                </span>
              </>
            )}
          </button>
        </aside>
      </div>

      {error && <Notice variant="error" message={error} />}
      {success && <Notice variant="success" message={success} />}
    </div>
  );
}
