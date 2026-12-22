import { useState } from 'react';
import { degrees, PDFDocument } from 'pdf-lib';
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Loader2,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Trash2,
} from 'lucide-react';
import { DropZone } from '../DropZone';
import { Notice } from '../Notice';
import { downloadBytes, formatBytes, stripExtension, toArrayBufferCopy } from '../../utils/file';
import { loadPdfProxy, renderPageToDataUrl } from '../../utils/pdfEngine';

interface PageEntry {
  originalIndex: number; // 0-based
  pageNumber: number; // 1-based display
  rotation: number; // delta degrees
  thumbUrl: string;
}

export function OrganizePdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pages, setPages] = useState<PageEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError(null);
    setSuccess(null);
    setPages([]);
    setLoading(true);

    try {
      const buffer = await f.arrayBuffer();
      const rawBytes = toArrayBufferCopy(buffer);
      const doc = await PDFDocument.load(rawBytes);
      const total = doc.getPageCount();
      setFile(f);
      setBytes(rawBytes);

      const loaded = await loadPdfProxy(rawBytes);
      const entries: PageEntry[] = [];
      for (let i = 1; i <= total; i++) {
        const res = await renderPageToDataUrl(loaded.proxy, i, { scale: 0.35, quality: 0.72 });
        entries.push({
          originalIndex: i - 1,
          pageNumber: i,
          rotation: 0,
          thumbUrl: res.dataUrl,
        });
        setPages([...entries]);
      }
      await loaded.destroy();
    } catch {
      setFile(null);
      setBytes(null);
      setError('No se pudo abrir el PDF. Comprueba que no esté cifrado con contraseña.');
    } finally {
      setLoading(false);
    }
  };

  const rotatePage = (idx: number, delta: number) => {
    setPages((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, rotation: (p.rotation + delta + 360) % 360 } : p))
    );
  };

  const rotateAll = (delta: number) => {
    setPages((prev) =>
      prev.map((p) => ({ ...p, rotation: (p.rotation + delta + 360) % 360 }))
    );
  };

  const movePage = (idx: number, delta: number) => {
    setPages((prev) => {
      const target = idx + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const removePage = (idx: number) => {
    setPages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    if (!bytes || !file) return;
    if (pages.length === 0) {
      setError('Debes conservar al menos una página.');
      return;
    }
    setProcessing(true);
    setError(null);
    setSuccess(null);

    try {
      const srcDoc = await PDFDocument.load(bytes);
      const outDoc = await PDFDocument.create();
      const copied = await outDoc.copyPages(
        srcDoc,
        pages.map((p) => p.originalIndex)
      );

      copied.forEach((page, i) => {
        const currentRot = page.getRotation().angle;
        const delta = pages[i].rotation;
        if (delta !== 0) {
          page.setRotation(degrees((currentRot + delta) % 360));
        }
        outDoc.addPage(page);
      });

      const saved = await outDoc.save();
      downloadBytes(saved, `${stripExtension(file.name)}-organizado.pdf`, 'application/pdf');
      setSuccess(
        `PDF guardado correctamente con ${pages.length} páginas (${formatBytes(saved.byteLength)}).`
      );
    } catch {
      setError('No se pudo guardar el documento reorganizado.');
    } finally {
      setProcessing(false);
    }
  };

  if (!file) {
    return (
      <div className="space-y-4">
        <DropZone
          accept="application/pdf,.pdf"
          title="Abre un PDF para organizar o rotar"
          subtitle="Mueve las páginas en el orden deseado, gíralas 90° o elimina las que no necesites."
          buttonLabel="Elegir archivo PDF"
          onFiles={handleFile}
        />
        {error && <Notice variant="error" message={error} />}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="overflow-hidden rounded-xl border border-[#222229] bg-[#0e0e11]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#222229] px-5 py-3.5">
          <div className="min-w-0">
            <p className="truncate text-[13.5px] font-semibold text-[#f4f4f6]">{file.name}</p>
            <p className="text-[12px] text-[#9a9aa6] tabular-nums">
              {pages.length} páginas actuales · {formatBytes(file.size)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => rotateAll(-90)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#222229] bg-[#0e0e11] px-3 py-1.5 text-[12px] font-medium text-[#f4f4f6] hover:bg-[#16161b] whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Girar todo -90°</span>
            </button>
            <button
              type="button"
              onClick={() => rotateAll(90)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#222229] bg-[#0e0e11] px-3 py-1.5 text-[12px] font-medium text-[#f4f4f6] hover:bg-[#16161b] whitespace-nowrap"
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span>Girar todo +90°</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setBytes(null);
                setPages([]);
                setError(null);
                setSuccess(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#9a9aa6] hover:bg-[#16161b] hover:text-[#f4f4f6] whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Cambiar PDF</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={processing || pages.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#f05a3e] px-4 py-1.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#dc4a2f] disabled:opacity-50 whitespace-nowrap"
            >
              {processing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              <span>Guardar PDF</span>
            </button>
          </div>
        </div>

        <div className="p-5">
          {loading && pages.length === 0 ? (
            <div className="flex items-center justify-center gap-2 py-16 text-[13px] text-[#9a9aa6]">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Cargando páginas…</span>
            </div>
          ) : pages.length === 0 ? (
            <div className="py-12 text-center text-[13px] text-[#9a9aa6]">
              Eliminaste todas las páginas. Cambia de archivo para volver a empezar.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
              {pages.map((p, idx) => (
                <div
                  key={`${p.originalIndex}-${idx}`}
                  className="flex flex-col overflow-hidden rounded-lg border border-[#222229] bg-[#16161b]"
                >
                  <div className="flex aspect-[3/4] items-center justify-center overflow-hidden bg-white p-3">
                    <img
                      src={p.thumbUrl}
                      alt={`Página original ${p.pageNumber}`}
                      style={{ transform: `rotate(${p.rotation}deg)` }}
                      className="max-h-full max-w-full object-contain transition-transform duration-150"
                    />
                  </div>
                  <div className="flex items-center justify-between px-2.5 py-1.5 text-[11.5px] text-[#9a9aa6] tabular-nums">
                    <span className="font-mono">
                      #{idx + 1} (orig. {p.pageNumber})
                    </span>
                    {p.rotation !== 0 && (
                      <span className="font-mono text-[#f05a3e]">{p.rotation}°</span>
                    )}
                  </div>
                  <div className="grid grid-cols-5 border-t border-[#222229] bg-[#0e0e11]">
                    <button
                      type="button"
                      onClick={() => movePage(idx, -1)}
                      disabled={idx === 0}
                      title="Mover antes"
                      className="flex h-8 items-center justify-center text-[#9a9aa6] hover:bg-[#16161b] hover:text-[#f4f4f6] disabled:opacity-30"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => movePage(idx, 1)}
                      disabled={idx === pages.length - 1}
                      title="Mover después"
                      className="flex h-8 items-center justify-center text-[#9a9aa6] hover:bg-[#16161b] hover:text-[#f4f4f6] disabled:opacity-30"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => rotatePage(idx, -90)}
                      title="Girar izquierda"
                      className="flex h-8 items-center justify-center text-[#9a9aa6] hover:bg-[#16161b] hover:text-[#f4f4f6]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => rotatePage(idx, 90)}
                      title="Girar derecha"
                      className="flex h-8 items-center justify-center text-[#9a9aa6] hover:bg-[#16161b] hover:text-[#f4f4f6]"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removePage(idx)}
                      title="Eliminar página"
                      className="flex h-8 items-center justify-center text-[#9a9aa6] hover:bg-[#261212] hover:text-[#f26b6b]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {error && <Notice variant="error" message={error} />}
      {success && <Notice variant="success" message={success} />}
    </div>
  );
}
