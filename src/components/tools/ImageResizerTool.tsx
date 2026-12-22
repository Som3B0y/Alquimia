import { useEffect, useState } from 'react';
import { Download, Lock, RefreshCw, Unlock } from 'lucide-react';
import { DropZone } from '../DropZone';
import { Notice } from '../Notice';
import {
  canvasToBlob,
  downloadBlob,
  formatBytes,
  loadImageElement,
  stripExtension,
} from '../../utils/file';

type ResizeFormat = 'image/png' | 'image/jpeg' | 'image/webp';

const FORMAT_EXT: Record<ResizeFormat, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

export function ImageResizerTool() {
  const [file, setFile] = useState<File | null>(null);
  const [srcUrl, setSrcUrl] = useState<string | null>(null);
  const [origW, setOrigW] = useState(0);
  const [origH, setOrigH] = useState(0);

  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const [lockRatio, setLockRatio] = useState(true);
  const [format, setFormat] = useState<ResizeFormat>('image/png');
  const [quality, setQuality] = useState(0.9);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (srcUrl) URL.revokeObjectURL(srcUrl);
    };
  }, [srcUrl]);

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError(null);
    setSuccess(null);

    try {
      const url = URL.createObjectURL(f);
      const img = await loadImageElement(url);
      if (srcUrl) URL.revokeObjectURL(srcUrl);
      setFile(f);
      setSrcUrl(url);
      setOrigW(img.naturalWidth);
      setOrigH(img.naturalHeight);
      setWidth(img.naturalWidth);
      setHeight(img.naturalHeight);
      if (f.type === 'image/jpeg') setFormat('image/jpeg');
      else if (f.type === 'image/webp') setFormat('image/webp');
      else setFormat('image/png');
    } catch {
      setError('No se pudo cargar la imagen seleccionada.');
    }
  };

  const handleWidthChange = (nextW: number) => {
    const clamped = Math.max(1, Math.min(8000, nextW || 1));
    setWidth(clamped);
    if (lockRatio && origW > 0) {
      setHeight(Math.max(1, Math.round((clamped / origW) * origH)));
    }
  };

  const handleHeightChange = (nextH: number) => {
    const clamped = Math.max(1, Math.min(8000, nextH || 1));
    setHeight(clamped);
    if (lockRatio && origH > 0) {
      setWidth(Math.max(1, Math.round((clamped / origH) * origW)));
    }
  };

  const applyScale = (factor: number) => {
    setWidth(Math.max(1, Math.round(origW * factor)));
    setHeight(Math.max(1, Math.round(origH * factor)));
  };

  const handleDownload = async () => {
    if (!srcUrl || !file) return;
    setError(null);
    setSuccess(null);
    try {
      const img = await loadImageElement(srcUrl);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Error de lienzo');
      if (format === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, width, height);
      const blob = await canvasToBlob(canvas, format, quality);
      downloadBlob(blob, `${stripExtension(file.name)}-${width}x${height}.${FORMAT_EXT[format]}`);
      setSuccess(`Imagen descargada en ${width}×${height} px (${formatBytes(blob.size)}).`);
    } catch {
      setError('No se pudo redimensionar la imagen.');
    }
  };

  if (!file || !srcUrl) {
    return (
      <div className="space-y-4">
        <DropZone
          accept="image/*"
          title="Suelta la imagen que quieras redimensionar"
          subtitle="Ajusta dimensiones exactas en píxeles o porcentajes manteniendo la nitidez."
          buttonLabel="Elegir imagen"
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
              <p className="font-mono text-[12px] text-[#9a9aa6] tabular-nums">
                Original: {origW}×{origH} px · {formatBytes(file.size)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                URL.revokeObjectURL(srcUrl);
                setFile(null);
                setSrcUrl(null);
                setSuccess(null);
                setError(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#9a9aa6] hover:bg-[#16161b] hover:text-[#f4f4f6]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Cambiar</span>
            </button>
          </div>
          <div className="flex min-h-[360px] items-center justify-center bg-[#16161b] p-6">
            <img
              src={srcUrl}
              alt={file.name}
              className="max-h-[460px] max-w-full rounded-sm object-contain shadow-xs"
            />
          </div>
        </div>

        <aside className="space-y-4 rounded-xl border border-[#222229] bg-[#0e0e11] p-5">
          <h2 className="font-display text-[15px] font-semibold text-[#f4f4f6]">
            Nuevas dimensiones
          </h2>

          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label htmlFor="res-w" className="block text-[12px] font-medium text-[#9a9aa6]">
                Ancho (px)
              </label>
              <input
                id="res-w"
                type="number"
                value={width}
                onChange={(e) => handleWidthChange(parseInt(e.target.value, 10))}
                className="mt-1 w-full rounded-lg border border-[#30303a] px-3 py-2 font-mono text-[13px] text-[#f4f4f6] tabular-nums focus:border-[#f05a3e] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setLockRatio((v) => !v)}
              title={lockRatio ? 'Desbloquear proporción' : 'Bloquear proporción'}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                lockRatio
                  ? 'border-[#f05a3e] bg-[#24120f] text-[#f05a3e]'
                  : 'border-[#222229] bg-[#0e0e11] text-[#9a9aa6]'
              }`}
            >
              {lockRatio ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
            </button>
            <div className="flex-1">
              <label htmlFor="res-h" className="block text-[12px] font-medium text-[#9a9aa6]">
                Alto (px)
              </label>
              <input
                id="res-h"
                type="number"
                value={height}
                onChange={(e) => handleHeightChange(parseInt(e.target.value, 10))}
                className="mt-1 w-full rounded-lg border border-[#30303a] px-3 py-2 font-mono text-[13px] text-[#f4f4f6] tabular-nums focus:border-[#f05a3e] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <span className="block text-[12px] font-medium text-[#9a9aa6]">Escala rápida</span>
            <div className="mt-1.5 grid grid-cols-4 gap-1.5">
              {[0.25, 0.5, 0.75, 1].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => applyScale(f)}
                  className="rounded-md border border-[#222229] py-1.5 font-mono text-[12px] text-[#f4f4f6] hover:bg-[#16161b] tabular-nums"
                >
                  {Math.round(f * 100)}%
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-[12px] font-medium text-[#9a9aa6]">Formato</span>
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
                  className={`rounded-md py-1.5 text-[12px] font-medium ${
                    format === opt.id ? 'bg-[#26262e] text-[#f4f4f6]' : 'text-[#9a9aa6]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {format !== 'image/png' && (
            <div>
              <div className="flex justify-between text-[12px]">
                <span className="text-[#9a9aa6]">Calidad</span>
                <span className="font-mono text-[#f4f4f6] tabular-nums">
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
                className="mt-1.5 w-full accent-[#f05a3e]"
              />
            </div>
          )}

          <button
            type="button"
            onClick={handleDownload}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#f05a3e] px-4 py-2.5 text-[13.5px] font-medium text-white transition-colors hover:bg-[#dc4a2f]"
          >
            <Download className="h-4 w-4" />
            <span>Redimensionar y descargar</span>
          </button>
        </aside>
      </div>

      {error && <Notice variant="error" message={error} />}
      {success && <Notice variant="success" message={success} />}
    </div>
  );
}
