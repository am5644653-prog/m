import { useState } from 'react';
import { Check, Copy, Printer, X } from 'lucide-react';
import type {
  ActiveOperator,
  AttendanceRecord,
  CampusSettings,
  GatePermit,
  IncidentReport,
  SecurityKey,
  SosAlert,
} from '../types';
import { SEVERITY_LABELS, SOS_CATEGORY_LABELS, SOS_STATUS_LABELS } from '../types';
import { translateGateName, useLang } from '../lib/i18n';
import { SchutzLogo } from './SchutzLogo';

interface ShiftHandoverReportModalProps {
  open: boolean;
  todayKey: string;
  nowTimeStr: string;
  settings: CampusSettings;
  operator: ActiveOperator;
  attendance: AttendanceRecord[];
  permits: GatePermit[];
  keys: SecurityKey[];
  incidents: IncidentReport[];
  sosAlerts: SosAlert[];
  onClose: () => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', text: string) => void;
}

export function ShiftHandoverReportModal({
  open,
  todayKey,
  nowTimeStr,
  settings,
  operator,
  attendance,
  permits,
  keys,
  incidents,
  sosAlerts,
  onClose,
  onNotify,
}: ShiftHandoverReportModalProps) {
  const { isEn, tr } = useLang();
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const todayAtt = attendance.filter((a) => a.dateKey === todayKey);
  const lateAtt = todayAtt.filter((a) => a.isLate);
  const insideAtt = todayAtt.filter((a) => a.status === 'in');
  const todayPermits = permits.filter((p) => p.dateKey === todayKey);
  const insidePermits = permits.filter((p) => p.status === 'inside');
  const exitedPermits = todayPermits.filter((p) => p.status === 'exited');
  const checkedOutKeys = keys.filter((k) => k.status === 'checked_out');
  const openIncidents = incidents.filter((i) => i.status === 'open');
  const todaySos = sosAlerts.filter((a) => a.dateKey === todayKey || a.status !== 'resolved');

  const gateStats = settings.gates.map((gateName) => {
    const attCount = todayAtt.filter((a) => a.gate === gateName).length;
    const visitCount = todayPermits.filter((p) => p.gate === gateName).length;
    const incCount = openIncidents.filter((i) => i.zone === gateName).length;
    return { gateName, attCount, visitCount, incCount };
  });

  const buildWhatsAppText = () => {
    const lines = [
      `📋 *تقرير تسليم الوردية — ${settings.schoolNameAr}*`,
      `📅 التاريخ: ${todayKey} | الساعة: ${nowTimeStr}`,
      `👤 مسؤول التسليم: ${operator.name}`,
      '──────────────────',
      `👥 حضور الموظفين اليوم: ${todayAtt.length} (متأخرين: ${lateAtt.length} | بالداخل: ${insideAtt.length})`,
      `🚶 الزيارات والتصاريح اليوم: ${todayPermits.length} (بالداخل الآن: ${insidePermits.length} | غادر: ${exitedPermits.length})`,
      `🔑 مفاتيح مصروفة غير مرجعة: ${checkedOutKeys.length}`,
      `⚠️ بلاغات مفتوحة: ${openIncidents.length}`,
      `🚨 إنذارات SOS اليوم/النشطة: ${todaySos.length}`,
    ];
    if (checkedOutKeys.length > 0) {
      lines.push('', '🔑 *مفاتيح بالخارج:*');
      checkedOutKeys.slice(0, 8).forEach((k) => {
        lines.push(`• ${k.keyCode} (${k.roomName}) — ${k.currentHolder || 'غير محدد'}`);
      });
    }
    if (openIncidents.length > 0) {
      lines.push('', '⚠️ *بلاغات مفتوحة:*');
      openIncidents.slice(0, 6).forEach((i) => {
        lines.push(`• ${i.title} — ${i.zone} (${SEVERITY_LABELS[i.severity]})`);
      });
    }
    if (todaySos.length > 0) {
      lines.push('', '🚨 *إنذارات SOS:*');
      todaySos.slice(0, 5).forEach((a) => {
        lines.push(`• ${SOS_CATEGORY_LABELS[a.category].ar} — ${a.gate} (${a.timeStr}) [${SOS_STATUS_LABELS[a.status].ar}]`);
      });
    }
    return lines.join('\n');
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildWhatsAppText());
      setCopied(true);
      onNotify?.('success', tr('تم نسخ ملخص تسليم الوردية للواتساب', 'Shift report summary copied for WhatsApp'));
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify?.('error', tr('تعذر النسخ التلقائي', 'Unable to copy automatically'));
    }
  };

  const handlePrint = () => {
    window.setTimeout(() => window.print(), 120);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm overflow-y-auto p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Floating controls (hidden on print) */}
      <div className="no-print max-w-4xl mx-auto mb-3 flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-slate-700 rounded-2xl p-3">
        <div className="text-sm font-black text-white">
          {tr('تقرير تسليم الوردية التلقائي (A4 / PDF)', 'Automatic Shift Handover Report (A4 / PDF)')}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopySummary}
            className="px-3 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/35 text-emerald-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? tr('تم النسخ', 'Copied') : tr('نسخ لواتساب', 'Copy WhatsApp')}</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{tr('طباعة / حفظ PDF', 'Print / Save PDF')}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            aria-label={tr('إغلاق', 'Close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Printable A4 Sheet */}
      <div id="print-sheet-wrapper" className="max-w-4xl mx-auto">
        <article
          id="a4-document"
          dir="rtl"
          className="bg-white text-slate-900 rounded-2xl p-6 sm:p-8 shadow-2xl border border-slate-300 space-y-5"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-4 border-b-2 border-slate-900 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 rounded-xl border border-slate-300 p-1 flex items-center justify-center shrink-0">
                <SchutzLogo />
              </div>
              <div>
                <h1 className="text-xl font-black text-slate-900">{settings.schoolNameAr}</h1>
                <p className="text-xs font-bold text-slate-600">{settings.schoolNameEn} — إدارة الأمن والعمليات</p>
                <p className="text-sm font-extrabold text-teal-800 mt-1">
                  تقرير تسليم الوردية اليومي التلقائي
                </p>
              </div>
            </div>
            <div className="text-left text-xs font-mono space-y-1">
              <div><span className="font-sans font-bold text-slate-600">التاريخ: </span>{todayKey}</div>
              <div><span className="font-sans font-bold text-slate-600">الوقت: </span>{nowTimeStr}</div>
              <div><span className="font-sans font-bold text-slate-600">المسؤول: </span>{operator.name}</div>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center">
            <div className="border border-slate-300 rounded-lg p-2.5 bg-slate-50">
              <div className="text-[11px] font-bold text-slate-600">حضور اليوم</div>
              <div className="text-xl font-black font-mono text-slate-900">{todayAtt.length}</div>
            </div>
            <div className="border border-slate-300 rounded-lg p-2.5 bg-amber-50">
              <div className="text-[11px] font-bold text-amber-800">متأخرين</div>
              <div className="text-xl font-black font-mono text-amber-900">{lateAtt.length}</div>
            </div>
            <div className="border border-slate-300 rounded-lg p-2.5 bg-sky-50">
              <div className="text-[11px] font-bold text-sky-800">زيارات بالداخل</div>
              <div className="text-xl font-black font-mono text-sky-900">{insidePermits.length}</div>
            </div>
            <div className="border border-slate-300 rounded-lg p-2.5 bg-orange-50">
              <div className="text-[11px] font-bold text-orange-800">مفاتيح بالخارج</div>
              <div className="text-xl font-black font-mono text-orange-900">{checkedOutKeys.length}</div>
            </div>
            <div className="border border-slate-300 rounded-lg p-2.5 bg-red-50">
              <div className="text-[11px] font-bold text-red-800">بلاغات مفتوحة</div>
              <div className="text-xl font-black font-mono text-red-900">{openIncidents.length}</div>
            </div>
          </div>

          {/* Gate breakdown table */}
          <div>
            <h2 className="text-sm font-black text-slate-900 mb-2">ملخص الحركة حسب البوابة</h2>
            <table className="w-full text-xs border-collapse border border-slate-300">
              <thead>
                <tr className="bg-slate-100 text-slate-800">
                  <th className="border border-slate-300 p-2 text-right">البوابة</th>
                  <th className="border border-slate-300 p-2 text-center">حضور موظفين</th>
                  <th className="border border-slate-300 p-2 text-center">زيارات اليوم</th>
                  <th className="border border-slate-300 p-2 text-center">بلاغات مفتوحة</th>
                </tr>
              </thead>
              <tbody>
                {gateStats.map((g) => (
                  <tr key={g.gateName}>
                    <td className="border border-slate-300 p-2 font-bold">{g.gateName}</td>
                    <td className="border border-slate-300 p-2 text-center font-mono">{g.attCount}</td>
                    <td className="border border-slate-300 p-2 text-center font-mono">{g.visitCount}</td>
                    <td className="border border-slate-300 p-2 text-center font-mono">{g.incCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Active Inside Visits */}
          {insidePermits.length > 0 && (
            <div>
              <h2 className="text-sm font-black text-slate-900 mb-2">زوار / عمال لا يزالون بالداخل ({insidePermits.length})</h2>
              <table className="w-full text-xs border-collapse border border-slate-300">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-300 p-2 text-right">الاسم</th>
                    <th className="border border-slate-300 p-2 text-right">الغرض</th>
                    <th className="border border-slate-300 p-2 text-center">البوابة</th>
                    <th className="border border-slate-300 p-2 text-center">الدخول</th>
                  </tr>
                </thead>
                <tbody>
                  {insidePermits.slice(0, 15).map((p) => (
                    <tr key={p.id}>
                      <td className="border border-slate-300 p-2 font-bold">{p.fullName}</td>
                      <td className="border border-slate-300 p-2">{p.purpose}</td>
                      <td className="border border-slate-300 p-2 text-center">{translateGateName(p.gate, isEn)}</td>
                      <td className="border border-slate-300 p-2 text-center font-mono">{p.dateKey} {p.entryTime}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Keys out */}
          {checkedOutKeys.length > 0 && (
            <div>
              <h2 className="text-sm font-black text-slate-900 mb-2">مفاتيح مصروفة غير مرجَعة ({checkedOutKeys.length})</h2>
              <table className="w-full text-xs border-collapse border border-slate-300">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-300 p-2 text-center">كود المفتاح</th>
                    <th className="border border-slate-300 p-2 text-right">الغرفة</th>
                    <th className="border border-slate-300 p-2 text-right">المستلم</th>
                    <th className="border border-slate-300 p-2 text-center">وقت الصرف</th>
                  </tr>
                </thead>
                <tbody>
                  {checkedOutKeys.slice(0, 15).map((k) => (
                    <tr key={k.id}>
                      <td className="border border-slate-300 p-2 text-center font-mono font-bold">{k.keyCode}</td>
                      <td className="border border-slate-300 p-2">{k.roomName}</td>
                      <td className="border border-slate-300 p-2">{k.currentHolder}</td>
                      <td className="border border-slate-300 p-2 text-center font-mono">{k.checkedOutAt || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Open Incidents & SOS */}
          {(openIncidents.length > 0 || todaySos.length > 0) && (
            <div className="space-y-3">
              {openIncidents.length > 0 && (
                <div>
                  <h2 className="text-sm font-black text-red-900 mb-2">البلاغات المفتوحة ({openIncidents.length})</h2>
                  <ul className="border border-slate-300 rounded-lg divide-y divide-slate-200 text-xs">
                    {openIncidents.slice(0, 10).map((inc) => (
                      <li key={inc.id} className="p-2 flex justify-between gap-3">
                        <span><strong>{inc.title}</strong> — {inc.zone} ({SEVERITY_LABELS[inc.severity]})</span>
                        <span className="font-mono text-slate-600 shrink-0">{inc.dateKey} {inc.timeStr}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {todaySos.length > 0 && (
                <div>
                  <h2 className="text-sm font-black text-red-900 mb-2">إنذارات الطوارئ SOS ({todaySos.length})</h2>
                  <ul className="border border-red-300 bg-red-50/40 rounded-lg divide-y divide-red-200 text-xs">
                    {todaySos.slice(0, 8).map((a) => (
                      <li key={a.id} className="p-2 flex justify-between gap-3">
                        <span>
                          <strong>{SOS_CATEGORY_LABELS[a.category].ar}</strong> — {a.gate} ({a.guardName}) · {SOS_STATUS_LABELS[a.status].ar}
                          {a.note ? ` · ${a.note}` : ''}
                        </span>
                        <span className="font-mono text-slate-600 shrink-0">{a.timeStr}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Signatures */}
          <div className="grid grid-cols-3 gap-6 pt-8 mt-6 border-t border-slate-300 text-center text-xs font-bold text-slate-700">
            <div>
              <div className="mb-8">توقيع مشرف الوردية المسلِّم</div>
              <div className="border-b border-slate-400 mx-4" />
            </div>
            <div>
              <div className="mb-8">توقيع مشرف الوردية المستلِم</div>
              <div className="border-b border-slate-400 mx-4" />
            </div>
            <div>
              <div className="mb-8">اعتماد مدير الأمن</div>
              <div className="border-b border-slate-400 mx-4" />
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
