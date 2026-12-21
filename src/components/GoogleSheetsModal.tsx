import { useState } from 'react';
import { CheckCircle2, ExternalLink, FileSpreadsheet, Link2, RefreshCw, X } from 'lucide-react';
import { SHEET_TABS, SHEETS_TITLE, setSavedSpreadsheetId } from '../lib/googleSheets';

interface GoogleSheetsModalProps {
  open: boolean;
  syncing: boolean;
  sheetUrl: string | null;
  connected: boolean;
  counts: {
    staffAttendance: number;
    workerAttendance: number;
    permits: number;
    keys: number;
    keyLogs: number;
    patrols: number;
    handovers: number;
    gateCustodies: number;
    incidents: number;
    officialReports: number;
    staffRoster: number;
    workerRoster: number;
    regularVisitors: number;
    residents: number;
    residentLogs: number;
  };
  onSyncAll: () => void;
  onSheetLinkChanged: (url: string | null) => void;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', text: string) => void;
  onClose: () => void;
}

export function GoogleSheetsModal({
  open,
  syncing,
  sheetUrl,
  connected,
  counts,
  onSyncAll,
  onSheetLinkChanged,
  onNotify,
  onClose,
}: GoogleSheetsModalProps) {
  const [linkInput, setLinkInput] = useState('');

  if (!open) return null;

  const handleSaveCustomLink = () => {
    try {
      const id = setSavedSpreadsheetId(linkInput);
      onSheetLinkChanged(id ? `https://docs.google.com/spreadsheets/d/${id}/edit` : null);
      setLinkInput('');
      onNotify(
        'success',
        id
          ? 'تم ربط ملف Google Sheets المخصص بنجاح — اضغط «مزامنة الكل» لتحديث الأوراق.'
          : 'تم إلغاء الربط اليدوي — سيتم إنشاء أو استخدام الملف التلقائي.',
      );
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'رابط Google Sheet غير صالح');
    }
  };

  const tabRows = [
    { label: SHEET_TABS.staffAttendance, count: counts.staffAttendance },
    { label: SHEET_TABS.workerAttendance, count: counts.workerAttendance },
    { label: SHEET_TABS.permits, count: counts.permits },
    { label: SHEET_TABS.keys, count: counts.keys },
    { label: SHEET_TABS.keyLogs, count: counts.keyLogs },
    { label: SHEET_TABS.patrols, count: counts.patrols },
    { label: SHEET_TABS.handovers, count: counts.handovers },
    { label: SHEET_TABS.gateCustodies, count: counts.gateCustodies },
    { label: SHEET_TABS.incidents, count: counts.incidents },
    { label: SHEET_TABS.officialReports, count: counts.officialReports },
    { label: SHEET_TABS.staffRoster, count: counts.staffRoster },
    { label: SHEET_TABS.workerRoster, count: counts.workerRoster },
    { label: SHEET_TABS.regularVisitors, count: counts.regularVisitors },
    { label: SHEET_TABS.residents, count: counts.residents },
    { label: SHEET_TABS.residentLogs, count: counts.residentLogs },
  ];

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        dir="rtl"
        className="glass-panel rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 border border-emerald-500/35 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white">
                الربط والمزامنة مع Google Sheets
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">{SHEETS_TITLE}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Connection status & main actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800">
          <div className="flex items-center gap-2 text-xs font-bold">
            <CheckCircle2
              className={`w-4 h-4 ${connected ? 'text-emerald-400' : 'text-amber-400'}`}
            />
            <span className={connected ? 'text-emerald-300' : 'text-amber-200'}>
              {connected
                ? 'الحفظ التلقائي المباشر مفعّل لهذه الجلسة (كل عملية تسجيل أو تعديل تُحدّث الشيت تلقائياً).'
                : 'اضغط «مزامنة جميع السجلات الآن» للربط بحساب Google وتفعيل الحفظ التلقائي.'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {sheetUrl && (
              <a
                href={sheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>فتح Google Sheet</span>
              </a>
            )}
            <button
              type="button"
              onClick={onSyncAll}
              disabled={syncing}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? 'جاري المزامنة...' : 'مزامنة جميع السجلات الآن'}</span>
            </button>
          </div>
        </div>

        {/* 15 Separated Sheet Tabs */}
        <div className="space-y-2">
          <h3 className="text-xs font-extrabold text-teal-300">
            الأوراق المنفصلة داخل ملف Google Sheets (15 ورقة مستقلة):
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {tabRows.map((tab) => (
              <div
                key={tab.label}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950/60 border border-slate-800 text-xs"
              >
                <span className="font-bold text-slate-200">{tab.label}</span>
                <span className="font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md text-[11px]">
                  {tab.count}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Optional: Link a shared existing Google Sheet URL/ID */}
        <div className="space-y-2 pt-3 border-t border-slate-800">
          <label className="block text-xs font-bold text-slate-300 flex items-center gap-1.5">
            <Link2 className="w-3.5 h-3.5 text-slate-400" />
            <span>ربط رابط Google Sheet موجود مسبقاً (اختياري لمشاركة نفس الملف بين البوابات)</span>
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              dir="ltr"
              value={linkInput}
              onChange={(e) => setLinkInput(e.target.value)}
              placeholder="https://docs.google.com/spreadsheets/d/..."
              className="flex-1 min-w-[220px] bg-slate-950 border border-slate-700 focus:border-emerald-400 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none"
            />
            <button
              type="button"
              onClick={handleSaveCustomLink}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              حفظ الرابط
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
