import { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { Download, Loader2, RefreshCw } from 'lucide-react';
import { DropZone } from '../DropZone';
import { Notice } from '../Notice';
import { downloadBytes, formatBytes, stripExtension, toArrayBufferCopy } from '../../utils/file';
import { loadPdfProxy, renderPageToBlob } from '../../utils/pdfEngine';

type CompressMode = 'light' | 'strong';

interface CompressResult {
  bytes: Uint8Array;
  originalSize: number;
  compressedSize: number;
  filename: string;
  keptOriginal: boolean;
}

export function CompressPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [rawBytes, setRawBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);

  const [mode, setMode] = useState<CompressMode>('light');
  const [jpegQuality, setJpegQuality] = useState(0.68);
  const [dpiScale, setDpiScale] = useState(1.5);

  const [progress, setProgress] = useState<string | null>(null);
  const [result, setResult] = useState<CompressResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError(null);
    setResult(null);

    try {
      const bytes = toArrayBufferCopy(await f.arrayBuffer());
      const doc = await PDFDocument.load(bytes);
      setFile(f);
      setRawBytes(bytes);
      setPageCount(doc.getPageCount());
    } catch {
      setFile(null);
      setRawBytes(null);
      setError('No se pudo cargar el archivo PDF. Verifica que no esté cifrado.');
    }
  };

  const handleCompress = async () => {
    if (!file || !rawBytes) return;
    setError(null);
    setResult(null);
    setProgress('Analizando estructura del documento…');

    try {
      let candidate: Uint8Array;
      if (mode === 'light') {
        const doc = await PDFDocument.load(rawBytes);
        candidate = await doc.save({ useObjectStreams: true, addDefaultPage: false });
      } else {
        const loaded = await loadPdfProxy(rawBytes);
        const out = await PDFDocument.create();

        for (let i = 1; i <= loaded.numPages; i++) {
          setProgress(`Optimizando página ${i} de ${loaded.numPages}…`);
          const page = await loaded.proxy.getPage(i);
          const originalViewport = page.getViewport({ scale: 1 });
          page.cleanup();

          const { blob } = await renderPageToBlob(loaded.proxy, i, {
            scale: dpiScale,
            format: 'image/jpeg',
            quality: jpegQuality,
          });
          const jpg = await out.embedJpg(await blob.arrayBuffer());
          const newPage = out.addPage([originalViewport.width, originalViewport.height]);
          newPage.drawImage(jpg, {
            x: 0,
            y: 0,
            width: originalViewport.width,
            height: originalViewport.height,
          });
        }
        await loaded.destroy();
        candidate = await out.save({ useObjectStreams: true });
      }

      const filename = `${stripExtension(file.name)}-comprimido.pdf`;
      const isSmaller = candidate.byteLength < rawBytes.byteLength;
      setResult({
        bytes: isSmaller ? candidate : rawBytes,
        originalSize: rawBytes.byteLength,
        compressedSize: candidate.byteLength,
        filename,
        keptOriginal: !isSmaller,
      });
    } catch {
      setError('No se pudo comprimir este PDF. Prueba con el modo Ligera.');
    } finally {
      setProgress(null);
    }
  };

  if (!file) {
    return (
      <div className="space-y-4">
        <DropZone
          accept="application/pdf,.pdf"
          title="Suelta el PDF que quieres comprimir"
          subtitle="Optimización rápida sin pérdida de texto o recompresión visual para archivos escaneados pesados."
          buttonLabel="Elegir archivo PDF"
          onFiles={handleFile}
        />
        {error && <Notice variant="error" message={error} />}
      </div>
    );
  }

  const savedPercent =
    result && result.originalSize > 0
      ? Math.round(((result.originalSize - result.compressedSize) / result.originalSize) * 100)
      : 0;

  return (
    <div className="space-y-5">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="space-y-5 rounded-xl border border-[#222229] bg-[#0e0e11] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#222229] pb-4">
            <div className="min-w-0">
              <p className="truncate text-[14.5px] font-semibold text-[#f4f4f6]">{file.name}</p>
              <p className="text-[12.5px] text-[#9a9aa6] tabular-nums">
                {pageCount} {pageCount === 1 ? 'página' : 'páginas'} · Original:{' '}
                {formatBytes(file.size)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setRawBytes(null);
                setResult(null);
                setError(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#9a9aa6] hover:bg-[#16161b] hover:text-[#f4f4f6]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Cambiar PDF</span>
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setMode('light')}
              className={`rounded-lg border p-4 text-left transition-colors ${
                mode === 'light'
                  ? 'border-[#f05a3e] bg-[#24120f]'
                  : 'border-[#222229] bg-[#0e0e11] hover:bg-[#141418]'
              }`}
            >
              <p className="text-[13.5px] font-semibold text-[#f4f4f6]">
                Optimización ligera
              </p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[#9a9aa6]">
                Conserva el texto seleccionable y vectores originales. Compacta la estructura interna del PDF.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMode('strong')}
              className={`rounded-lg border p-4 text-left transition-colors ${
                mode === 'strong'
                  ? 'border-[#f05a3e] bg-[#24120f]'
                  : 'border-[#222229] bg-[#0e0e11] hover:bg-[#141418]'
              }`}
            >
              <p className="text-[13.5px] font-semibold text-[#f4f4f6]">
                Compresión fuerte (visual)
              </p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[#9a9aa6]">
                Convierte cada página a JPEG optimizado. Ideal para escaneos o PDFs con fotos pesadas (el texto pasa a imagen).
              </p>
            </button>
          </div>

          {mode === 'strong' && (
            <div className="grid gap-5 border-t border-[#222229] pt-5 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between text-[12.5px]">
                  <label htmlFor="compress-dpi" className="font-medium text-[#f4f4f6]">
                    Resolución de páginas
                  </label>
                  <span className="font-mono text-[#9a9aa6] tabular-nums">
                    {Math.round(dpiScale * 72)} DPI
                  </span>
                </div>
                <input
                  id="compress-dpi"
                  type="range"
                  min={1}
                  max={2.2}
                  step={0.2}
                  value={dpiScale}
                  onChange={(e) => setDpiScale(parseFloat(e.target.value))}
                  className="mt-2 w-full accent-[#f05a3e]"
                />
              </div>
              <div>
                <div className="flex items-center justify-between text-[12.5px]">
                  <label htmlFor="compress-quality" className="font-medium text-[#f4f4f6]">
                    Calidad JPEG
                  </label>
                  <span className="font-mono text-[#9a9aa6] tabular-nums">
                    {Math.round(jpegQuality * 100)}%
                  </span>
                </div>
                <input
                  id="compress-quality"
                  type="range"
                  min={0.35}
                  max={0.9}
                  step={0.05}
                  value={jpegQuality}
                  onChange={(e) => setJpegQuality(parseFloat(e.target.value))}
                  className="mt-2 w-full accent-[#f05a3e]"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={handleCompress}
              disabled={progress !== null}
              className="inline-flex items-center gap-2 rounded-lg bg-[#f05a3e] px-5 py-2.5 text-[13.5px] font-medium text-white transition-colors hover:bg-[#dc4a2f] disabled:opacity-50"
            >
              {progress ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{progress}</span>
                </>
              ) : (
                <span>Comprimir PDF</span>
              )}
            </button>
          </div>
        </div>

        <aside className="space-y-4 rounded-xl border border-[#222229] bg-[#0e0e11] p-5">
          <h2 className="font-display text-[15px] font-semibold text-[#f4f4f6]">Resultado</h2>
          {!result ? (
            <p className="text-[13px] leading-relaxed text-[#9a9aa6]">
              Ejecuta la compresión para comparar el peso original frente al optimizado y descargar el nuevo archivo.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2 border-b border-[#222229] pb-4 text-[13px] tabular-nums">
                <div className="flex justify-between text-[#9a9aa6]">
                  <span>Tamaño original</span>
                  <span className="font-mono text-[#f4f4f6]">
                    {formatBytes(result.originalSize)}
                  </span>
                </div>
                <div className="flex justify-between text-[#9a9aa6]">
                  <span>Tamaño resultante</span>
                  <span className="font-mono text-[#f4f4f6]">
                    {formatBytes(result.compressedSize)}
                  </span>
                </div>
                <div className="flex justify-between font-medium">
                  <span className="text-[#f4f4f6]">Diferencia</span>
                  <span
                    className={`font-mono ${
                      savedPercent > 0 ? 'text-[#34c77b]' : 'text-[#9a9aa6]'
                    }`}
                  >
                    {savedPercent > 0 ? `-${savedPercent}%` : `+${Math.abs(savedPercent)}%`}
                  </span>
                </div>
              </div>

              {result.keptOriginal && (
                <Notice
                  variant="info"
                  message="Este PDF ya estaba muy optimizado. Prueba el modo Compresión fuerte si necesitas bajar aún más su peso."
                />
              )}

              <button
                type="button"
                onClick={() => downloadBytes(result.bytes, result.filename, 'application/pdf')}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#f4f4f6] px-4 py-2.5 text-[13.5px] font-medium text-black transition-colors hover:bg-[#0e0e11]"
              >
                <Download className="h-4 w-4" />
                <span>
                  {result.keptOriginal ? 'Descargar PDF original' : 'Descargar PDF comprimido'}
                </span>
              </button>
            </div>
          )}
        </aside>
      </div>

      {error && <Notice variant="error" message={error} />}
    </div>
  );
}
