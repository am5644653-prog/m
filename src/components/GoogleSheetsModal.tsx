import { useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FolderOpen,
  HardDrive,
  Link2,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { DRIVE_BACKUPS_SUBFOLDER_NAME, type DriveFileSummary } from '../lib/googleDrive';
import { SHEET_TABS, SHEETS_TITLE, setSavedSpreadsheetId } from '../lib/googleSheets';

interface GoogleSheetsModalProps {
  open: boolean;
  syncing: boolean;
  backingUp: boolean;
  loadingBackups: boolean;
  sheetUrl: string | null;
  driveFolderUrl: string | null;
  driveBackups: DriveFileSummary[];
  autoDriveBackup: boolean;
  totalBackupRecords: number;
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
    securityShifts: number;
    suppliers: number;
    students: number;
    sosAlerts: number;
    gateInstructions: number;
    fireAlarms: number;
    schoolEvents: number;
  };
  onSyncAll: () => void;
  onBackupToDrive: () => void;
  onRefreshBackups: () => void;
  onDownloadDriveBackup: (file: DriveFileSummary) => void;
  onDeleteDriveBackup: (file: DriveFileSummary) => void;
  onDownloadLocalBackup: () => void;
  onToggleAutoDriveBackup: () => void;
  onSheetLinkChanged: (url: string | null) => void;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', text: string) => void;
  onClose: () => void;
}

export function GoogleSheetsModal({
  open,
  syncing,
  backingUp,
  loadingBackups,
  sheetUrl,
  driveFolderUrl,
  driveBackups,
  autoDriveBackup,
  totalBackupRecords,
  connected,
  counts,
  onSyncAll,
  onBackupToDrive,
  onRefreshBackups,
  onDownloadDriveBackup,
  onDeleteDriveBackup,
  onDownloadLocalBackup,
  onToggleAutoDriveBackup,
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
    { label: SHEET_TABS.securityShifts, count: counts.securityShifts },
    { label: SHEET_TABS.suppliers, count: counts.suppliers },
    { label: SHEET_TABS.students, count: counts.students },
    { label: SHEET_TABS.sosAlerts, count: counts.sosAlerts },
    { label: SHEET_TABS.gateInstructions, count: counts.gateInstructions },
    { label: SHEET_TABS.fireAlarms, count: counts.fireAlarms },
    { label: SHEET_TABS.schoolEvents, count: counts.schoolEvents },
  ];

  const formatDate = (iso?: string) => {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleString('ar-EG', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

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
              <HardDrive className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white">
                Google Drive & Google Sheets
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                نسخ احتياطي كامل لكل بيانات النظام على Google Drive + مزامنة 22 ورقة Sheets
              </p>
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

        {/* Section 1: Full Google Drive Backup Hub */}
        <div className="rounded-2xl bg-sky-500/5 border border-sky-500/30 p-4 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h3 className="text-sm font-black text-sky-300 flex items-center gap-2">
                <CloudUpload className="w-4 h-4" />
                <span>النسخ الاحتياطي الكامل على Google Drive</span>
              </h3>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                يحفظ جميع السجلات ({totalBackupRecords} سجل) بما فيها الحضور، الزيارات، المفاتيح، البلاغات،
                الطلاب، الأمن والشرطة، المحاضر، المقيمين، التعليمات، وإنذارات SOS داخل مجلد:
                <span className="text-white font-bold"> «{DRIVE_BACKUPS_SUBFOLDER_NAME}»</span>.
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-lg border ${
                connected
                  ? 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10'
                  : 'text-amber-200 border-amber-500/30 bg-amber-500/10'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{connected ? 'متصل بـ Google Drive' : 'اضغط للحفظ والربط'}</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onBackupToDrive}
              disabled={backingUp || syncing}
              className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <CloudUpload className={`w-4 h-4 ${backingUp ? 'animate-bounce' : ''}`} />
              <span>{backingUp ? 'جاري الرفع لـ Drive...' : 'حفظ نسخة كاملة على Google Drive'}</span>
            </button>

            <button
              type="button"
              onClick={onRefreshBackups}
              disabled={loadingBackups}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-slate-100 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>{loadingBackups ? 'جاري التحديث...' : 'عرض النسخ المحفوظة'}</span>
            </button>

            <button
              type="button"
              onClick={onDownloadLocalBackup}
              className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تحميل على الجهاز (JSON)</span>
            </button>

            {driveFolderUrl && (
              <a
                href={driveFolderUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 border border-sky-500/30 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>فتح مجلد Drive</span>
              </a>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleAutoDriveBackup}
            className={`w-full sm:w-auto px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
              autoDriveBackup
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'border-slate-700 bg-slate-950/60 text-slate-400'
            }`}
          >
            <CheckCircle2 className={`w-4 h-4 ${autoDriveBackup ? 'text-emerald-400' : 'text-slate-600'}`} />
            <span>حفظ نسخة كاملة في Google Drive تلقائياً عند مزامنة Google Sheets</span>
          </button>

          {driveBackups.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
              <p className="text-[11px] font-bold text-slate-300">
                أحدث النسخ المحفوظة في Google Drive ({driveBackups.length}):
              </p>
              <div className="max-h-44 overflow-y-auto space-y-1.5 pr-0.5">
                {driveBackups.map((file) => (
                  <div
                    key={file.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-950/75 border border-slate-800 text-[11px]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-slate-100 truncate text-left" dir="ltr">
                        {file.name}
                      </div>
                      {file.createdTime && (
                        <div className="text-[10px] text-slate-400">{formatDate(file.createdTime)}</div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={file.webViewLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300"
                        title="فتح في Google Drive"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => onDownloadDriveBackup(file)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 cursor-pointer"
                        title="تحميل النسخة"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteDriveBackup(file)}
                        className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 cursor-pointer"
                        title="حذف من Drive"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Section 2: Google Sheets Live Sync (22 separated tabs) */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800">
          <div className="flex items-center gap-2 text-xs font-bold">
            <FileSpreadsheet className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className={connected ? 'text-emerald-300' : 'text-amber-200'}>
              {connected
                ? `${SHEETS_TITLE} — الحفظ التلقائي المباشر مفعّل لهذه الجلسة.`
                : 'اضغط «مزامنة جميع السجلات الآن» للربط بحساب Google وتحديث الـ 22 ورقة.'}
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
              disabled={syncing || backingUp}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? 'جاري المزامنة...' : 'مزامنة جميع السجلات الآن'}</span>
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-extrabold text-teal-300">
            الأوراق المنفصلة داخل ملف Google Sheets (22 ورقة مستقلة):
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
