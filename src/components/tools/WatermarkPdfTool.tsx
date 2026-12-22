import { useState } from 'react';
import { degrees, PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { Download, Loader2, RefreshCw } from 'lucide-react';
import { DropZone } from '../DropZone';
import { Notice } from '../Notice';
import { downloadBytes, formatBytes, stripExtension, toArrayBufferCopy } from '../../utils/file';
import { loadPdfProxy, renderPageToDataUrl } from '../../utils/pdfEngine';

type NumberPos = 'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-right';

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const int = parseInt(clean, 16);
  return {
    r: ((int >> 16) & 255) / 255,
    g: ((int >> 8) & 255) / 255,
    b: (int & 255) / 255,
  };
}

export function WatermarkPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [rawBytes, setRawBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [enableWatermark, setEnableWatermark] = useState(true);
  const [watermarkText, setWatermarkText] = useState('CONFIDENCIAL');
  const [fontSize, setFontSize] = useState(44);
  const [opacity, setOpacity] = useState(0.22);
  const [angle, setAngle] = useState(45);
  const [color, setColor] = useState('#f05a3e');

  const [enableNumbers, setEnableNumbers] = useState(false);
  const [numberPos, setNumberPos] = useState<NumberPos>('bottom-center');
  const [numberFormat, setNumberFormat] = useState<'short' | 'full'>('full');

  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError(null);
    setSuccess(null);
    setPreviewUrl(null);

    try {
      const bytes = toArrayBufferCopy(await f.arrayBuffer());
      const doc = await PDFDocument.load(bytes);
      setFile(f);
      setRawBytes(bytes);
      setPageCount(doc.getPageCount());

      const loaded = await loadPdfProxy(bytes);
      const rendered = await renderPageToDataUrl(loaded.proxy, 1, { scale: 0.9, quality: 0.85 });
      setPreviewUrl(rendered.dataUrl);
      await loaded.destroy();
    } catch {
      setFile(null);
      setRawBytes(null);
      setError('No se pudo leer este PDF. Verifica que no esté protegido.');
    }
  };

  const handleApply = async () => {
    if (!rawBytes || !file) return;
    if (!enableWatermark && !enableNumbers) {
      setError('Activa al menos la marca de agua o la numeración de páginas.');
      return;
    }
    if (enableWatermark && !watermarkText.trim()) {
      setError('Escribe el texto de la marca de agua.');
      return;
    }

    setProcessing(true);
    setError(null);
    setSuccess(null);

    try {
      const doc = await PDFDocument.load(rawBytes);
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const regularFont = await doc.embedFont(StandardFonts.Helvetica);
      const pages = doc.getPages();
      const { r, g, b } = hexToRgb(color);

      pages.forEach((page, index) => {
        const { width, height } = page.getSize();

        if (enableWatermark && watermarkText.trim()) {
          const text = watermarkText.trim();
          const textWidth = font.widthOfTextAtSize(text, fontSize);
          const rad = (angle * Math.PI) / 180;
          const x = width / 2 - (textWidth / 2) * Math.cos(rad) + (fontSize / 3) * Math.sin(rad);
          const y = height / 2 - (textWidth / 2) * Math.sin(rad) - (fontSize / 3) * Math.cos(rad);
          page.drawText(text, {
            x,
            y,
            size: fontSize,
            font,
            color: rgb(r, g, b),
            opacity,
            rotate: degrees(angle),
          });
        }

        if (enableNumbers) {
          const label =
            numberFormat === 'full' ? `Página ${index + 1} de ${pages.length}` : `${index + 1}`;
          const numSize = 10;
          const labelW = regularFont.widthOfTextAtSize(label, numSize);
          let nx = (width - labelW) / 2;
          let ny = 22;
          if (numberPos === 'bottom-right') {
            nx = width - labelW - 28;
          } else if (numberPos === 'bottom-left') {
            nx = 28;
          } else if (numberPos === 'top-right') {
            nx = width - labelW - 28;
            ny = height - 28;
          }
          page.drawText(label, {
            x: nx,
            y: ny,
            size: numSize,
            font: regularFont,
            color: rgb(0.28, 0.32, 0.38),
          });
        }
      });

      const saved = await doc.save();
      downloadBytes(saved, `${stripExtension(file.name)}-marcado.pdf`, 'application/pdf');
      setSuccess(
        `Cambios aplicados en ${pages.length} ${pages.length === 1 ? 'página' : 'páginas'} (${formatBytes(saved.byteLength)}).`
      );
    } catch {
      setError('No se pudo modificar el PDF. Evita caracteres especiales no compatibles.');
    } finally {
      setProcessing(false);
    }
  };

  if (!file) {
    return (
      <div className="space-y-4">
        <DropZone
          accept="application/pdf,.pdf"
          title="Suelta un PDF para añadir marca de agua o numeración"
          subtitle="Previsualiza cómo lucirá sobre la primera hoja antes de descargar el archivo."
          buttonLabel="Elegir archivo PDF"
          onFiles={handleFile}
        />
        {error && <Notice variant="error" message={error} />}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="overflow-hidden rounded-xl border border-[#222229] bg-[#0e0e11]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#222229] px-5 py-3.5">
            <div className="min-w-0">
              <p className="truncate text-[13.5px] font-semibold text-[#f4f4f6]">{file.name}</p>
              <p className="text-[12px] text-[#9a9aa6] tabular-nums">
                Vista previa de la página 1 de {pageCount} · {formatBytes(file.size)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setRawBytes(null);
                setPreviewUrl(null);
                setError(null);
                setSuccess(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#9a9aa6] hover:bg-[#16161b] hover:text-[#f4f4f6]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Cambiar PDF</span>
            </button>
          </div>

          <div className="flex items-center justify-center bg-[#16161b] p-8">
            <div className="relative inline-block overflow-hidden rounded-sm bg-white shadow-sm">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Vista previa primera página"
                  className="block max-h-[540px] w-auto object-contain"
                />
              ) : (
                <div className="flex h-[420px] w-[300px] items-center justify-center text-[13px] text-[#787886]">
                  Cargando vista previa…
                </div>
              )}

              {enableWatermark && watermarkText.trim() && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
                  <span
                    style={{
                      color,
                      opacity,
                      fontSize: `${Math.max(12, Math.round(fontSize * 0.65))}px`,
                      transform: `rotate(${-angle}deg)`,
                    }}
                    className="font-display font-bold tracking-wide whitespace-nowrap select-none"
                  >
                    {watermarkText}
                  </span>
                </div>
              )}

              {enableNumbers && (
                <span
                  className={`pointer-events-none absolute font-sans text-[11px] text-[#475261] ${
                    numberPos === 'bottom-center'
                      ? 'bottom-3 left-1/2 -translate-x-1/2'
                      : numberPos === 'bottom-right'
                        ? 'bottom-3 right-4'
                        : numberPos === 'bottom-left'
                          ? 'bottom-3 left-4'
                          : 'right-4 top-3'
                  }`}
                >
                  {numberFormat === 'full' ? `Página 1 de ${pageCount}` : '1'}
                </span>
              )}
            </div>
          </div>
        </div>

        <aside className="space-y-5 rounded-xl border border-[#222229] bg-[#0e0e11] p-5">
          <div className="space-y-3.5">
            <label className="flex cursor-pointer items-center justify-between gap-2">
              <span className="font-display text-[14.5px] font-semibold text-[#f4f4f6]">
                Marca de agua
              </span>
              <input
                type="checkbox"
                checked={enableWatermark}
                onChange={(e) => setEnableWatermark(e.target.checked)}
                className="h-4 w-4 accent-[#f05a3e]"
              />
            </label>

            {enableWatermark && (
              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="wm-text"
                    className="block text-[12px] font-medium text-[#9a9aa6]"
                  >
                    Texto
                  </label>
                  <input
                    id="wm-text"
                    type="text"
                    value={watermarkText}
                    onChange={(e) => setWatermarkText(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#30303a] px-3 py-2 text-[13px] text-[#f4f4f6] focus:border-[#f05a3e] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[12px]">
                    <span className="text-[#9a9aa6]">Tamaño</span>
                    <span className="font-mono text-[#f4f4f6] tabular-nums">{fontSize} pt</span>
                  </div>
                  <input
                    type="range"
                    min={18}
                    max={80}
                    value={fontSize}
                    onChange={(e) => setFontSize(Number(e.target.value))}
                    className="mt-1 w-full accent-[#f05a3e]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[12px]">
                    <span className="text-[#9a9aa6]">Opacidad</span>
                    <span className="font-mono text-[#f4f4f6] tabular-nums">
                      {Math.round(opacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.06}
                    max={0.85}
                    step={0.02}
                    value={opacity}
                    onChange={(e) => setOpacity(Number(e.target.value))}
                    className="mt-1 w-full accent-[#f05a3e]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[12px]">
                      <span className="text-[#9a9aa6]">Ángulo</span>
                      <span className="font-mono text-[#f4f4f6] tabular-nums">{angle}°</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={90}
                      step={5}
                      value={angle}
                      onChange={(e) => setAngle(Number(e.target.value))}
                      className="mt-1 w-full accent-[#f05a3e]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="wm-color"
                      className="block text-[12px] text-[#9a9aa6]"
                    >
                      Color
                    </label>
                    <input
                      id="wm-color"
                      type="color"
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      className="mt-1 h-7 w-full cursor-pointer rounded border border-[#30303a] bg-[#0e0e11] p-0.5"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3.5 border-t border-[#222229] pt-4">
            <label className="flex cursor-pointer items-center justify-between gap-2">
              <span className="font-display text-[14.5px] font-semibold text-[#f4f4f6]">
                Numeración de páginas
              </span>
              <input
                type="checkbox"
                checked={enableNumbers}
                onChange={(e) => setEnableNumbers(e.target.checked)}
                className="h-4 w-4 accent-[#f05a3e]"
              />
            </label>

            {enableNumbers && (
              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="num-pos"
                    className="block text-[12px] font-medium text-[#9a9aa6]"
                  >
                    Posición
                  </label>
                  <select
                    id="num-pos"
                    value={numberPos}
                    onChange={(e) => setNumberPos(e.target.value as NumberPos)}
                    className="mt-1 w-full rounded-lg border border-[#30303a] bg-[#0e0e11] px-3 py-2 text-[13px] text-[#f4f4f6] focus:border-[#f05a3e] focus:outline-none"
                  >
                    <option value="bottom-center">Abajo centrado</option>
                    <option value="bottom-right">Abajo derecha</option>
                    <option value="bottom-left">Abajo izquierda</option>
                    <option value="top-right">Arriba derecha</option>
                  </select>
                </div>

                <div>
                  <span className="block text-[12px] font-medium text-[#9a9aa6]">Formato</span>
                  <div className="mt-1 grid grid-cols-2 gap-1 rounded-lg bg-[#16161b] p-1">
                    <button
                      type="button"
                      onClick={() => setNumberFormat('full')}
                      className={`rounded-md py-1.5 text-[12px] font-medium ${
                        numberFormat === 'full'
                          ? 'bg-[#26262e] text-[#f4f4f6]'
                          : 'text-[#9a9aa6]'
                      }`}
                    >
                      Página 1 de N
                    </button>
                    <button
                      type="button"
                      onClick={() => setNumberFormat('short')}
                      className={`rounded-md py-1.5 text-[12px] font-medium ${
                        numberFormat === 'short'
                          ? 'bg-[#26262e] text-[#f4f4f6]'
                          : 'text-[#9a9aa6]'
                      }`}
                    >
                      Solo número
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleApply}
            disabled={processing}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#f05a3e] px-4 py-2.5 text-[13.5px] font-medium text-white transition-colors hover:bg-[#dc4a2f] disabled:opacity-50"
          >
            {processing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Aplicando…</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                <span>Aplicar y descargar PDF</span>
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
