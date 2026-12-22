import { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { Download, Eraser, Loader2, RefreshCw } from 'lucide-react';
import { DropZone } from '../DropZone';
import { Notice } from '../Notice';
import { downloadBytes, formatBytes, stripExtension, toArrayBufferCopy } from '../../utils/file';

interface MetadataForm {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
}

export function PdfMetadataTool() {
  const [file, setFile] = useState<File | null>(null);
  const [rawBytes, setRawBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [form, setForm] = useState<MetadataForm>({
    title: '',
    author: '',
    subject: '',
    keywords: '',
    creator: '',
    producer: '',
  });
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError(null);
    setSuccess(null);

    try {
      const bytes = toArrayBufferCopy(await f.arrayBuffer());
      const doc = await PDFDocument.load(bytes);
      setFile(f);
      setRawBytes(bytes);
      setPageCount(doc.getPageCount());
      setForm({
        title: doc.getTitle() || '',
        author: doc.getAuthor() || '',
        subject: doc.getSubject() || '',
        keywords: doc.getKeywords() || '',
        creator: doc.getCreator() || '',
        producer: doc.getProducer() || '',
      });
    } catch {
      setFile(null);
      setRawBytes(null);
      setError('No se pudo leer este PDF. Comprueba que no tenga contraseña.');
    }
  };

  const handleClear = () => {
    setForm({
      title: '',
      author: '',
      subject: '',
      keywords: '',
      creator: '',
      producer: '',
    });
    setSuccess(null);
  };

  const handleSave = async () => {
    if (!rawBytes || !file) return;
    setProcessing(true);
    setError(null);
    setSuccess(null);

    try {
      const doc = await PDFDocument.load(rawBytes);
      doc.setTitle(form.title);
      doc.setAuthor(form.author);
      doc.setSubject(form.subject);
      doc.setKeywords(
        form.keywords
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean)
      );
      doc.setCreator(form.creator);
      doc.setProducer(form.producer);
      const saved = await doc.save();
      downloadBytes(saved, `${stripExtension(file.name)}-metadatos.pdf`, 'application/pdf');
      setSuccess(`Metadatos actualizados y descargados (${formatBytes(saved.byteLength)}).`);
    } catch {
      setError('No se pudieron guardar los metadatos.');
    } finally {
      setProcessing(false);
    }
  };

  if (!file) {
    return (
      <div className="space-y-4">
        <DropZone
          accept="application/pdf,.pdf"
          title="Suelta un PDF para ver o editar sus metadatos"
          subtitle="Actualiza título, autor y asunto o borra todos los rastros de edición antes de compartirlo."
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
              {pageCount} páginas · {formatBytes(file.size)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#222229] bg-[#0e0e11] px-3 py-1.5 text-[12px] font-medium text-[#f4f4f6] hover:bg-[#16161b] whitespace-nowrap"
            >
              <Eraser className="h-3.5 w-3.5" />
              <span>Limpiar campos</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setRawBytes(null);
                setError(null);
                setSuccess(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#9a9aa6] hover:bg-[#16161b] hover:text-[#f4f4f6]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Cambiar</span>
            </button>
          </div>
        </div>

        <div className="grid gap-5 p-6 sm:grid-cols-2">
          {(
            [
              { key: 'title', label: 'Título del documento', placeholder: 'Ej: Propuesta anual 2026' },
              { key: 'author', label: 'Autor', placeholder: 'Ej: Nombre o equipo' },
              { key: 'subject', label: 'Asunto', placeholder: 'Breve descripción' },
              {
                key: 'keywords',
                label: 'Palabras clave (separadas por coma)',
                placeholder: 'Ej: contrato, borrador, finanzas',
              },
              { key: 'creator', label: 'Aplicación creadora', placeholder: 'Opcional' },
              { key: 'producer', label: 'Productor PDF', placeholder: 'Opcional' },
            ] as const
          ).map((field) => (
            <div key={field.key}>
              <label
                htmlFor={`meta-${field.key}`}
                className="block text-[12.5px] font-medium text-[#f4f4f6]"
              >
                {field.label}
              </label>
              <input
                id={`meta-${field.key}`}
                type="text"
                value={form[field.key]}
                onChange={(e) => setForm((prev) => ({ ...prev, [field.key]: e.target.value }))}
                placeholder={field.placeholder}
                className="mt-1.5 w-full rounded-lg border border-[#30303a] bg-[#0e0e11] px-3 py-2 text-[13px] text-[#f4f4f6] focus:border-[#f05a3e] focus:outline-none"
              />
            </div>
          ))}
        </div>

        <div className="flex justify-end border-t border-[#222229] bg-[#141418] px-6 py-4">
          <button
            type="button"
            onClick={handleSave}
            disabled={processing}
            className="inline-flex items-center gap-2 rounded-lg bg-[#f05a3e] px-5 py-2.5 text-[13.5px] font-medium text-white transition-colors hover:bg-[#dc4a2f] disabled:opacity-50"
          >
            {processing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Guardando…</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                <span>Guardar metadatos y descargar</span>
              </>
            )}
          </button>
        </div>
      </div>

      {error && <Notice variant="error" message={error} />}
      {success && <Notice variant="success" message={success} />}
    </div>
  );
}
