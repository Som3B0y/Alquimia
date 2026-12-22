import { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { ArrowDown, ArrowUp, Download, FileText, Loader2, Plus, Trash2 } from 'lucide-react';
import { DropZone } from '../DropZone';
import { Notice } from '../Notice';
import { downloadBytes, formatBytes, toArrayBufferCopy, uid } from '../../utils/file';

interface PdfItem {
  id: string;
  file: File;
  bytes: Uint8Array;
  pageCount: number;
}

export function MergePdfTool() {
  const [items, setItems] = useState<PdfItem[]>([]);
  const [outputName, setOutputName] = useState('documento-unido.pdf');
  const [processing, setProcessing] = useState(false);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleAddFiles = async (files: File[]) => {
    setError(null);
    setSuccess(null);
    setLoadingFiles(true);
    const added: PdfItem[] = [];
    const failed: string[] = [];

    for (const file of files) {
      if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
        failed.push(`${file.name} (no es PDF)`);
        continue;
      }
      try {
        const buffer = await file.arrayBuffer();
        const bytes = toArrayBufferCopy(buffer);
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: false });
        added.push({
          id: uid('pdf'),
          file,
          bytes,
          pageCount: doc.getPageCount(),
        });
      } catch {
        failed.push(`${file.name} (archivo cifrado o dañado)`);
      }
    }

    if (added.length > 0) {
      setItems((prev) => [...prev, ...added]);
    }
    if (failed.length > 0) {
      setError(`No se pudieron cargar: ${failed.join(', ')}.`);
    }
    setLoadingFiles(false);
  };

  const moveItem = (index: number, delta: number) => {
    setItems((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
    setSuccess(null);
  };

  const handleMerge = async () => {
    if (items.length < 2) {
      setError('Agrega al menos 2 archivos PDF para poder unirlos.');
      return;
    }
    setProcessing(true);
    setError(null);
    setSuccess(null);

    try {
      const merged = await PDFDocument.create();
      for (const item of items) {
        const srcDoc = await PDFDocument.load(item.bytes);
        const copiedPages = await merged.copyPages(srcDoc, srcDoc.getPageIndices());
        copiedPages.forEach((page) => merged.addPage(page));
      }
      const saved = await merged.save();
      const finalName = outputName.trim().toLowerCase().endsWith('.pdf')
        ? outputName.trim()
        : `${outputName.trim() || 'documento-unido'}.pdf`;
      downloadBytes(saved, finalName, 'application/pdf');
      setSuccess(
        `Listo: se unieron ${items.length} archivos (${merged.getPageCount()} páginas · ${formatBytes(saved.byteLength)}).`
      );
    } catch {
      setError('Ocurrió un error al combinar los documentos. Verifica que no estén protegidos.');
    } finally {
      setProcessing(false);
    }
  };

  const totalPages = items.reduce((acc, item) => acc + item.pageCount, 0);
  const totalBytes = items.reduce((acc, item) => acc + item.file.size, 0);

  return (
    <div className="space-y-6">
      {items.length === 0 ? (
        <DropZone
          accept="application/pdf,.pdf"
          multiple
          title="Arrastra tus archivos PDF aquí"
          subtitle="Puedes añadir varios documentos y ordenarlos antes de unirlos. Todo ocurre en tu equipo."
          buttonLabel={loadingFiles ? 'Leyendo archivos…' : 'Elegir archivos PDF'}
          onFiles={handleAddFiles}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
          <div className="overflow-hidden rounded-xl border border-[#222229] bg-[#0e0e11]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#222229] px-5 py-3.5">
              <div className="flex items-center gap-2 text-[13px] text-[#9a9aa6] tabular-nums">
                <span className="font-semibold text-[#f4f4f6]">
                  {items.length} {items.length === 1 ? 'archivo' : 'archivos'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{totalPages} páginas</span>
                <span aria-hidden="true">·</span>
                <span>{formatBytes(totalBytes)}</span>
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#222229] bg-[#0e0e11] px-3 py-1.5 text-[12px] font-medium text-[#f4f4f6] transition-colors hover:bg-[#16161b] whitespace-nowrap">
                  <Plus className="h-3.5 w-3.5" />
                  <span>Añadir más</span>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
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
                    setItems([]);
                    setError(null);
                    setSuccess(null);
                  }}
                  className="rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#9a9aa6] transition-colors hover:bg-[#16161b] hover:text-[#f26b6b] whitespace-nowrap"
                >
                  Vaciar lista
                </button>
              </div>
            </div>

            <ul className="divide-y divide-[#1f1f26]">
              {items.map((item, idx) => (
                <li
                  key={item.id}
                  className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-[#141418]"
                >
                  <span className="w-6 shrink-0 font-mono text-[12px] text-[#787886] tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#16161b] text-[#9a9aa6]">
                    <FileText className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-medium text-[#f4f4f6]">
                      {item.file.name}
                    </p>
                    <p className="text-[12px] text-[#9a9aa6] tabular-nums">
                      {item.pageCount} {item.pageCount === 1 ? 'página' : 'páginas'} ·{' '}
                      {formatBytes(item.file.size)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveItem(idx, -1)}
                      disabled={idx === 0}
                      title="Subir"
                      aria-label={`Subir ${item.file.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-[#9a9aa6] transition-colors hover:bg-[#16161b] hover:text-[#f4f4f6] disabled:opacity-30"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(idx, 1)}
                      disabled={idx === items.length - 1}
                      title="Bajar"
                      aria-label={`Bajar ${item.file.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-[#9a9aa6] transition-colors hover:bg-[#16161b] hover:text-[#f4f4f6] disabled:opacity-30"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      title="Quitar"
                      aria-label={`Quitar ${item.file.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-[#9a9aa6] transition-colors hover:bg-[#261212] hover:text-[#f26b6b]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <aside className="space-y-4 rounded-xl border border-[#222229] bg-[#0e0e11] p-5">
            <div>
              <h2 className="font-display text-[15px] font-semibold text-[#f4f4f6]">
                Opciones de salida
              </h2>
              <p className="mt-1 text-[13px] text-[#9a9aa6]">
                El documento final seguirá exactamente el orden de la lista.
              </p>
            </div>

            <div>
              <label
                htmlFor="merge-filename"
                className="block text-[12.5px] font-medium text-[#f4f4f6]"
              >
                Nombre del archivo
              </label>
              <input
                id="merge-filename"
                type="text"
                value={outputName}
                onChange={(e) => setOutputName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#30303a] bg-[#0e0e11] px-3 py-2 text-[13px] text-[#f4f4f6] focus:border-[#f05a3e] focus:outline-none"
                placeholder="documento-unido.pdf"
              />
            </div>

            <div className="space-y-1.5 border-t border-[#222229] pt-3.5 text-[12.5px] tabular-nums">
              <div className="flex justify-between text-[#9a9aa6]">
                <span>Documentos</span>
                <span className="font-mono text-[#f4f4f6]">{items.length}</span>
              </div>
              <div className="flex justify-between text-[#9a9aa6]">
                <span>Total de páginas</span>
                <span className="font-mono text-[#f4f4f6]">{totalPages}</span>
              </div>
              <div className="flex justify-between text-[#9a9aa6]">
                <span>Tamaño combinado aprox.</span>
                <span className="font-mono text-[#f4f4f6]">{formatBytes(totalBytes)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleMerge}
              disabled={processing || items.length < 2}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#f05a3e] px-4 py-2.5 text-[13.5px] font-medium text-white transition-colors hover:bg-[#dc4a2f] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {processing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Uniendo PDF…</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  <span>Unir y descargar PDF</span>
                </>
              )}
            </button>

            {items.length < 2 && (
              <p className="text-[12px] text-[#787886]">
                Añade al menos un archivo más para habilitar la unión.
              </p>
            )}
          </aside>
        </div>
      )}

      {error && <Notice variant="error" message={error} />}
      {success && <Notice variant="success" message={success} />}
    </div>
  );
}
