import {
  ArrowLeftRight,
  Car,
  CarFront,
  ClipboardCheck,
  GraduationCap,
  HardHat,
  KeyRound,
  Search,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type { AppTab, StationId } from '../types';
import { useLang } from '../lib/i18n';

interface BottomQuickBarProps {
  activeTab: AppTab;
  stationId: StationId;
  onNavigate: (tab: AppTab) => void;
  onOpenSearch: () => void;
  openIncidentsCount?: number;
  outKeysCount?: number;
  insideVisitsCount?: number;
}

interface QuickActionItem {
  id: string;
  labelAr: string;
  labelEn: string;
  icon: typeof UserCheck;
  tab?: AppTab;
  onClick?: () => void;
  badge?: number;
  accent?: string;
}

export function BottomQuickBar({
  activeTab,
  stationId,
  onNavigate,
  onOpenSearch,
  openIncidentsCount = 0,
  outKeysCount = 0,
  insideVisitsCount = 0,
}: BottomQuickBarProps) {
  const { tr } = useLang();

  const items: QuickActionItem[] = (() => {
    if (stationId === 'main_gate') {
      return [
        { id: 'att', labelAr: 'حضور', labelEn: 'Staff', icon: UserCheck, tab: 'attendance' },
        { id: 'stu', labelAr: 'طلاب', labelEn: 'Students', icon: GraduationCap, tab: 'students' },
        { id: 'sec', labelAr: 'الأمن', labelEn: 'Security', icon: ShieldCheck, tab: 'security_service' },
        { id: 'vis', labelAr: 'زيارة', labelEn: 'Visit', icon: Car, tab: 'permits_gates', badge: insideVisitsCount },
        { id: 'hnd', labelAr: 'الأحوال', labelEn: 'Status', icon: ArrowLeftRight, tab: 'handover' },
        { id: 'search', labelAr: 'بحث', labelEn: 'Search', icon: Search, onClick: onOpenSearch, accent: 'text-sky-300' },
      ];
    }
    if (stationId === 'nursery_gate') {
      return [
        { id: 'att', labelAr: 'حضور', labelEn: 'Staff', icon: UserCheck, tab: 'attendance' },
        { id: 'inc', labelAr: 'بلاغات', labelEn: 'Alerts', icon: ClipboardCheck, tab: 'keys_patrols', badge: openIncidentsCount },
        { id: 'search', labelAr: 'بحث / QR', labelEn: 'Search', icon: Search, onClick: onOpenSearch, accent: 'text-sky-300' },
      ];
    }
    if (stationId === 'workers_gate') {
      return [
        { id: 'att', labelAr: 'حضور', labelEn: 'Staff', icon: UserCheck, tab: 'attendance' },
        { id: 'wrk', labelAr: 'زيارات', labelEn: 'Visits', icon: HardHat, tab: 'permits_gates', badge: insideVisitsCount },
        { id: 'keys', labelAr: 'مفاتيح', labelEn: 'Keys', icon: KeyRound, tab: 'handover', badge: outKeysCount },
        { id: 'inc', labelAr: 'بلاغات', labelEn: 'Alerts', icon: ClipboardCheck, tab: 'keys_patrols', badge: openIncidentsCount },
        { id: 'search', labelAr: 'بحث / QR', labelEn: 'Search', icon: Search, onClick: onOpenSearch, accent: 'text-sky-300' },
      ];
    }
    if (stationId === 'garage_gate') {
      return [
        { id: 'att', labelAr: 'حضور', labelEn: 'Staff', icon: UserCheck, tab: 'attendance' },
        { id: 'veh', labelAr: 'سيارات', labelEn: 'Vehicles', icon: CarFront, tab: 'vehicles' },
        { id: 'vis', labelAr: 'زوار', labelEn: 'Visitors', icon: Car, tab: 'permits_gates', badge: insideVisitsCount },
        { id: 'inc', labelAr: 'بلاغات', labelEn: 'Alerts', icon: ClipboardCheck, tab: 'keys_patrols', badge: openIncidentsCount },
        { id: 'search', labelAr: 'بحث / QR', labelEn: 'Search', icon: Search, onClick: onOpenSearch, accent: 'text-sky-300' },
      ];
    }
    return [
      { id: 'att', labelAr: 'حضور', labelEn: 'Check In', icon: UserCheck, tab: 'attendance' },
      { id: 'vis', labelAr: 'زيارة', labelEn: 'Visit', icon: Car, tab: 'permits_gates', badge: insideVisitsCount },
      { id: 'keys', labelAr: 'مفاتيح', labelEn: 'Keys', icon: KeyRound, tab: 'handover', badge: outKeysCount },
      { id: 'inc', labelAr: 'بلاغات', labelEn: 'Alerts', icon: ClipboardCheck, tab: 'keys_patrols', badge: openIncidentsCount },
      { id: 'search', labelAr: 'بحث / QR', labelEn: 'Search', icon: Search, onClick: onOpenSearch, accent: 'text-sky-300' },
    ];
  })();

  return (
    <nav
      aria-label={tr('شريط الإجراءات السريعة', 'Quick Action Bar')}
      className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 bg-slate-950/95 backdrop-blur-lg border-t border-slate-700/80 shadow-[0_-8px_24px_rgba(2,6,23,0.65)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="flex items-stretch justify-around px-1 py-1.5 gap-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = item.tab ? activeTab === item.tab : false;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.onClick) {
                  item.onClick();
                } else if (item.tab) {
                  onNavigate(item.tab);
                }
              }}
              className={`relative flex-1 min-w-0 py-1.5 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition cursor-pointer ${
                isActive
                  ? 'bg-teal-500/20 text-teal-300'
                  : 'text-slate-300 hover:bg-slate-800/70 active:scale-95'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${item.accent && !isActive ? item.accent : ''}`} />
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-400 text-slate-950 font-mono font-black text-[9px] leading-4 text-center tabular-nums">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-bold leading-tight whitespace-nowrap">
                {tr(item.labelAr, item.labelEn)}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
