import { useMemo, useState } from 'react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { Check, Copy, Download, Printer, Upload } from 'lucide-react';
import { copyToClipboard, downloadText } from '../../utils/file';

const SAMPLE_MD = `# Informe trimestral

Escribe o pega tu **Markdown** a la izquierda para ver el resultado al instante.

## Puntos principales
- Todo se procesa **100% en tu navegador**, sin subir archivos.
- Puedes exportar como \`HTML\` limpio con estilos o imprimir directo a \`PDF\`.
- Compatible con tablas, listas, citas y bloques de código.

| Área | Estado | Avance |
| --- | --- | --- |
| Documentos PDF | Activo | 100% |
| Convertidores | Activo | 100% |

> Consejo: usa el botón **Guardar como PDF** para generar una copia lista para imprimir o compartir.
`;

export function MarkdownConverterTool() {
  const [markdown, setMarkdown] = useState(SAMPLE_MD);
  const [title, setTitle] = useState('documento-markdown');
  const [copied, setCopied] = useState(false);

  const sanitizedHtml = useMemo(() => {
    const raw = marked.parse(markdown, { async: false }) as string;
    return DOMPurify.sanitize(raw);
  }, [markdown]);

  const handleLoadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const text = await f.text();
    setMarkdown(text);
    setTitle(f.name.replace(/\.(md|markdown|txt)$/i, '') || 'documento');
    e.target.value = '';
  };

  const buildStandaloneHtml = () => `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title.replace(/[<>"]/g, '')}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 760px; margin: 48px auto; padding: 0 24px; color: #14181f; line-height: 1.65; }
    h1 { border-bottom: 1px solid #e2e6ed; padding-bottom: 8px; }
    pre { background: #14181f; color: #f5f6f8; padding: 14px; border-radius: 8px; overflow-x: auto; }
    code { background: #eff1f5; padding: 2px 5px; border-radius: 4px; font-size: 0.9em; }
    pre code { background: transparent; padding: 0; }
    table { border-collapse: collapse; width: 100%; margin: 16px 0; }
    th, td { border: 1px solid #e2e6ed; padding: 8px 12px; text-align: left; }
    th { background: #f5f6f8; }
    blockquote { margin: 16px 0; padding: 10px 16px; background: #f5f6f8; border-radius: 6px; color: #464e5c; }
  </style>
</head>
<body>
${sanitizedHtml}
</body>
</html>`;

  const handleCopyHtml = async () => {
    const ok = await copyToClipboard(sanitizedHtml);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#222229] bg-[#0e0e11] px-5 py-3">
        <div className="flex items-center gap-3">
          <label
            htmlFor="md-title"
            className="text-[12.5px] font-medium text-[#9a9aa6] whitespace-nowrap"
          >
            Nombre
          </label>
          <input
            id="md-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-44 rounded-lg border border-[#30303a] px-2.5 py-1.5 text-[13px] text-[#f4f4f6] focus:border-[#f05a3e] focus:outline-none sm:w-56"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#222229] bg-[#0e0e11] px-3 py-1.5 text-[12px] font-medium text-[#f4f4f6] hover:bg-[#16161b] whitespace-nowrap">
            <Upload className="h-3.5 w-3.5" />
            <span>Abrir .md</span>
            <input
              type="file"
              accept=".md,.markdown,.txt"
              className="hidden"
              onChange={handleLoadFile}
            />
          </label>
          <button
            type="button"
            onClick={handleCopyHtml}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#222229] bg-[#0e0e11] px-3 py-1.5 text-[12px] font-medium text-[#f4f4f6] hover:bg-[#16161b] whitespace-nowrap"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#34c77b]" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copiado' : 'Copiar HTML'}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              downloadText(
                buildStandaloneHtml(),
                `${title.trim() || 'documento'}.html`,
                'text/html;charset=utf-8'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#222229] bg-[#0e0e11] px-3 py-1.5 text-[12px] font-medium text-[#f4f4f6] hover:bg-[#16161b] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>HTML</span>
          </button>
          <button
            type="button"
            onClick={() =>
              downloadText(markdown, `${title.trim() || 'documento'}.md`, 'text/markdown;charset=utf-8')
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#222229] bg-[#0e0e11] px-3 py-1.5 text-[12px] font-medium text-[#f4f4f6] hover:bg-[#16161b] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>MD</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#f05a3e] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#dc4a2f] whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Guardar como PDF</span>
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2 lg:items-stretch">
        <div className="no-print flex flex-col overflow-hidden rounded-xl border border-[#222229] bg-[#0e0e11]">
          <div className="border-b border-[#222229] bg-[#141418] px-4 py-2 text-[12px] font-medium text-[#9a9aa6]">
            Editor Markdown
          </div>
          <textarea
            value={markdown}
            onChange={(e) => setMarkdown(e.target.value)}
            aria-label="Editor de texto Markdown"
            className="min-h-[500px] flex-1 resize-none p-4 font-mono text-[13px] leading-relaxed text-[#f4f4f6] focus:outline-none"
          />
        </div>

        <div className="print-only-prose flex flex-col overflow-hidden rounded-xl border border-[#222229] bg-[#0e0e11]">
          <div className="no-print border-b border-[#222229] bg-[#141418] px-4 py-2 text-[12px] font-medium text-[#9a9aa6]">
            Vista previa
          </div>
          <div
            className="md-preview max-h-[600px] flex-1 overflow-y-auto p-6 text-[14.5px]"
            dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
          />
        </div>
      </div>
    </div>
  );
}
