import { WifiOff } from 'lucide-react';
import { useLang } from '../lib/i18n';
import { useOnlineStatus } from '../lib/usePWAInstall';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  const { tr } = useLang();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="no-print fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-xl shadow-amber-950/40"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>
        {tr(
          'أنت غير متصل بالإنترنت — يتم عرض النسخة المحفوظة مؤقتاً',
          'Offline Mode — Showing cached app shell',
        )}
      </span>
    </div>
  );
}
