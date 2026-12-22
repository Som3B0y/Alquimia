import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'sidebar';
}

export function PWAInstallButton({ variant = 'header' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  const buttonClass =
    variant === 'sidebar'
      ? 'flex w-full items-center justify-center gap-2 rounded-lg bg-[#f05a3e] px-3.5 py-2 text-[12.5px] font-medium text-white transition-colors hover:bg-[#dc4a2f] whitespace-nowrap'
      : 'inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#f05a3e] px-3 py-1.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#dc4a2f] whitespace-nowrap';

  if (isInstallable) {
    return (
      <button type="button" onClick={install} className={buttonClass}>
        <Download className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
        <span>Instalar app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'sidebar'
              ? 'flex w-full items-center justify-center gap-2 rounded-lg border border-[#2c2c36] bg-[#141418] px-3.5 py-2 text-[12.5px] font-medium text-[#f4f4f6] transition-colors hover:bg-[#1b1b21] whitespace-nowrap'
              : 'inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#2c2c36] bg-[#141418] px-3 py-1.5 text-[12.5px] font-medium text-[#f4f4f6] transition-colors hover:bg-[#1b1b21] whitespace-nowrap'
          }
        >
          <Share className="h-3.5 w-3.5 shrink-0" strokeWidth={1.9} />
          <span>Instalar en iOS</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="ios-install-title"
              className="w-full max-w-sm rounded-xl border border-[#24242d] bg-[#0e0e11] p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <h2
                  id="ios-install-title"
                  className="font-display text-[17px] font-semibold text-[#f4f4f6]"
                >
                  Instalar Alquimia en iPhone o iPad
                </h2>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Cerrar instrucciones"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-[#8a8a96] hover:bg-[#1b1b21] hover:text-[#f4f4f6]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-[13.5px] leading-relaxed text-[#b4b4c0]">
                <li>
                  1. Toca el botón <strong className="font-medium text-[#f4f4f6]">Compartir</strong>{' '}
                  en la barra de Safari.
                </li>
                <li>
                  2. Desplázate y elige{' '}
                  <strong className="font-medium text-[#f4f4f6]">Añadir a pantalla de inicio</strong>.
                </li>
                <li>
                  3. Pulsa <strong className="font-medium text-[#f4f4f6]">Añadir</strong> para abrir
                  Alquimia en pantalla completa.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-lg bg-[#f05a3e] py-2 text-[13px] font-medium text-white transition-colors hover:bg-[#dc4a2f]"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
