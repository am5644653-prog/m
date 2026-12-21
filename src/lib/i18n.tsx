import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Globe } from 'lucide-react';
import type { IncidentSeverity, PermitCategory, StationId } from '../types';
import { startDomTranslation, stopAndRestoreDomTranslation } from './autoTranslate';

export type AppLang = 'ar' | 'en';

interface LanguageContextValue {
  lang: AppLang;
  isEn: boolean;
  setLang: (next: AppLang) => void;
  toggleLang: () => void;
  tr: (ar: string, en: string) => string;
}

const STORAGE_KEY = 'schutz_lang';

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'ar',
  isEn: false,
  setLang: () => {},
  toggleLang: () => {},
  tr: (ar) => ar,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<AppLang>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'ar') return saved;
    } catch {
      // ignore storage errors
    }
    return 'ar';
  });

  useEffect(() => {
    const dir = lang === 'en' ? 'ltr' : 'rtl';
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
    if (lang === 'en') {
      startDomTranslation();
    } else {
      stopAndRestoreDomTranslation();
    }
  }, [lang]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      isEn: lang === 'en',
      setLang: setLangState,
      toggleLang: () => setLangState((prev) => (prev === 'ar' ? 'en' : 'ar')),
      tr: (ar: string, en: string) => (lang === 'en' ? en : ar),
    }),
    [lang],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLang() {
  return useContext(LanguageContext);
}

export function LanguageToggle({ className = '' }: { className?: string }) {
  const { lang, toggleLang } = useLang();
  const isEn = lang === 'en';
  return (
    <button
      type="button"
      onClick={toggleLang}
      title={isEn ? 'التحويل إلى العربية' : 'Switch to English'}
      aria-label={isEn ? 'Switch language to Arabic' : 'Switch language to English'}
      className={`px-2.5 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 border border-sky-400/35 transition inline-flex items-center gap-1.5 text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0 ${className}`}
    >
      <Globe className="w-3.5 h-3.5 text-sky-300" />
      <span>{isEn ? 'عربي' : 'EN'}</span>
    </button>
  );
}

export const STATION_LABELS_EN: Record<StationId, string> = {
  main_gate: 'Main Gate',
  nursery_gate: 'Nursery Gate 2',
  workers_gate: 'Workers Gate',
  garage_gate: 'Garage Gate',
  control_room: 'Control Room',
};

export const PERMIT_CATEGORY_LABELS_EN: Record<PermitCategory, string> = {
  worker: 'Worker / Contractor',
  visitor: 'Visitor',
  vehicle: 'Vehicle',
  exit_permit: 'Exit Permit',
};

export const SEVERITY_LABELS_EN: Record<IncidentSeverity, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
};

export function translateGateName(gateAr: string, isEn: boolean): string {
  if (!isEn) return gateAr;
  const map: Record<string, string> = {
    'البوابة الرئيسية': 'Main Gate',
    'بوابة الحضانة 2': 'Nursery Gate 2',
    'بوابة العمال': 'Workers Gate',
    'بوابة الجراج': 'Garage Gate',
    'غرفة التحكم': 'Control Room',
    'بوابة 1 (المشاة)': 'Gate 1 (Pedestrians)',
    'بوابة 2 (السيارات)': 'Gate 2 (Vehicles)',
    'بوابة الباصات': 'Bus Gate',
    'السور والمحيط الخارجي': 'Perimeter & Fence',
    'المباني والفصول': 'Buildings & Classrooms',
  };
  return map[gateAr] || gateAr;
}

export function translateRoleLabel(roleAr: string, isEn: boolean): string {
  if (!isEn) return roleAr;
  const map: Record<string, string> = {
    'مدير الأمن': 'Security Director',
    'غرفة التحكم': 'Control Room',
    'مشرف وردية': 'Shift Supervisor',
    'ضابط بوابة': 'Gate Officer',
    'ضابط أمن': 'Security Officer',
  };
  return map[roleAr] || roleAr;
}
