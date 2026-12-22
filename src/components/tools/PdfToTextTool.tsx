import { useState } from 'react';
import { Check, Copy, Download, Loader2, RefreshCw } from 'lucide-react';
import { DropZone } from '../DropZone';
import { Notice } from '../Notice';
import {
  copyToClipboard,
  downloadText,
  formatBytes,
  stripExtension,
  toArrayBufferCopy,
} from '../../utils/file';
import { extractPdfTextByPage, loadPdfProxy } from '../../utils/pdfEngine';

export function PdfToTextTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<{ pageNumber: number; text: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [includeHeaders, setIncludeHeaders] = useState(true);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError(null);
    setPages([]);
    setLoading(true);
    setCopied(false);

    try {
      const bytes = toArrayBufferCopy(await f.arrayBuffer());
      const loaded = await loadPdfProxy(bytes);
      const extracted = await extractPdfTextByPage(loaded.proxy);
      await loaded.destroy();
      setFile(f);
      setPages(extracted);
    } catch {
      setFile(null);
      setError('No se pudo extraer el texto. Verifica que el PDF no esté cifrado.');
    } finally {
      setLoading(false);
    }
  };

  const fullText = pages
    .map((p) => {
      if (includeHeaders) {
        return `--- Página ${p.pageNumber} ---\n${p.text || '(sin texto seleccionable)'}`;
      }
      return p.text;
    })
    .filter((s) => includeHeaders || s.trim().length > 0)
    .join('\n\n');

  const markdownText = pages
    .map((p) => `## Página ${p.pageNumber}\n\n${p.text || '_Sin texto seleccionable._'}`)
    .join('\n\n---\n\n');

  const wordCount = fullText.trim() ? fullText.trim().split(/\s+/).length : 0;
  const charCount = fullText.length;
  const isEmptyScan = pages.length > 0 && pages.every((p) => !p.text.trim());

  const handleCopy = async () => {
    const ok = await copyToClipboard(fullText);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!file && !loading) {
    return (
      <div className="space-y-4">
        <DropZone
          accept="application/pdf,.pdf"
          title="Suelta un PDF para extraer su texto"
          subtitle="Lee todo el texto seleccionable por página y expórtalo como archivo TXT o Markdown."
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
            <p className="truncate text-[13.5px] font-semibold text-[#f4f4f6]">
              {file?.name || 'Extrayendo texto…'}
            </p>
            {file && (
              <p className="text-[12px] text-[#9a9aa6] tabular-nums">
                {pages.length} páginas · {wordCount} palabras · {charCount} caracteres ·{' '}
                {formatBytes(file.size)}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="mr-1 inline-flex cursor-pointer items-center gap-1.5 text-[12px] text-[#9a9aa6]">
              <input
                type="checkbox"
                checked={includeHeaders}
                onChange={(e) => setIncludeHeaders(e.target.checked)}
                className="accent-[#f05a3e]"
              />
              <span>Separadores de página</span>
            </label>
            <button
              type="button"
              onClick={handleCopy}
              disabled={!fullText}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#222229] bg-[#0e0e11] px-3 py-1.5 text-[12px] font-medium text-[#f4f4f6] hover:bg-[#16161b] disabled:opacity-40 whitespace-nowrap"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#34c77b]" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copiado' : 'Copiar'}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                file &&
                downloadText(fullText, `${stripExtension(file.name)}.txt`, 'text/plain;charset=utf-8')
              }
              disabled={!fullText}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#222229] bg-[#0e0e11] px-3 py-1.5 text-[12px] font-medium text-[#f4f4f6] hover:bg-[#16161b] disabled:opacity-40 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>TXT</span>
            </button>
            <button
              type="button"
              onClick={() =>
                file &&
                downloadText(
                  markdownText,
                  `${stripExtension(file.name)}.md`,
                  'text/markdown;charset=utf-8'
                )
              }
              disabled={!pages.length}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#f05a3e] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#dc4a2f] disabled:opacity-40 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Markdown</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setPages([]);
                setError(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#9a9aa6] hover:bg-[#16161b] hover:text-[#f4f4f6]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Cambiar</span>
            </button>
          </div>
        </div>

        <div className="p-5">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-[13px] text-[#9a9aa6]">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Extrayendo texto de todas las páginas…</span>
            </div>
          ) : (
            <textarea
              readOnly
              value={fullText}
              className="h-[460px] w-full resize-y rounded-lg border border-[#222229] bg-[#141418] p-4 font-mono text-[12.5px] leading-relaxed text-[#f4f4f6] focus:border-[#f05a3e] focus:outline-none"
            />
          )}
        </div>
      </div>

      {isEmptyScan && (
        <Notice
          variant="info"
          message="No se encontró texto seleccionable. Es probable que este PDF contenga páginas escaneadas como imagen."
        />
      )}
      {error && <Notice variant="error" message={error} />}
    </div>
  );
}
