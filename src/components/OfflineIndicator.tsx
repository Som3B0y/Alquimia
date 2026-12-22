import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="no-print fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg border border-[#3a281e] bg-[#18120e] px-3.5 py-2 text-[12.5px] font-medium text-[#f4c09e]"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
      <span>Modo sin conexión — Las herramientas locales siguen funcionando.</span>
    </div>
  );
}
