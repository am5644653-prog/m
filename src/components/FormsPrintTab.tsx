import { useState } from 'react';
import { FileText, MessageCircle, Printer } from 'lucide-react';
import { SchutzLogo } from './SchutzLogo';
import type {
  ActiveOperator,
  AttendanceRecord,
  CampusSettings,
  GatePermit,
  IncidentReport,
  PatrolRound,
  SecurityKey,
} from '../types';
import {
  KEY_STATUS_LABELS,
  PATROL_RESULT_LABELS,
  PERMIT_CATEGORY_LABELS,
  PERMIT_STATUS_LABELS,
  ROLE_TYPE_LABELS,
} from '../types';

interface FormsPrintTabProps {
  todayKey: string;
  nowTimeStr: string;
  settings: CampusSettings;
  operator: ActiveOperator;
  attendance: AttendanceRecord[];
  permits: GatePermit[];
  keys: SecurityKey[];
  patrols: PatrolRound[];
  incidents: IncidentReport[];
  onOpenWhatsAppSummary: () => void;
}

type FormType = 'shift_summary' | 'attendance_sheet' | 'gates_sheet' | 'keys_patrols_sheet';

export function FormsPrintTab({
  todayKey,
  nowTimeStr,
  settings,
  operator,
  attendance,
  permits,
  keys,
  patrols,
  incidents,
  onOpenWhatsAppSummary,
}: FormsPrintTabProps) {
  const [formType, setFormType] = useState<FormType>('shift_summary');
  const [reportDate, setReportDate] = useState(todayKey);

  const dayAtt = attendance.filter((a) => a.dateKey === reportDate);
  const dayPermits = permits.filter((p) => p.dateKey === reportDate);
  const dayPatrols = patrols.filter((p) => p.dateKey === reportDate);
  const dayIncidents = incidents.filter((i) => i.dateKey === reportDate);
  const outKeys = keys.filter((k) => k.status === 'checked_out');

  const formTitles: Record<FormType, string> = {
    shift_summary: 'التقرير اليومي الشامل للعمليات والأمن',
    attendance_sheet: 'كشف الحضور والانصراف والتأخيرات اليومي',
    gates_sheet: 'سجل حركة البوابات والعمال والزوار والمركبات',
    keys_patrols_sheet: 'كشف عهدة المفاتيح والتفقدات الأمنية',
  };

  return (
    <div className="space-y-5">
      {/* Controls bar (hidden on print) */}
      <div className="no-print glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-950/80 rounded-xl border border-slate-800 overflow-x-auto max-w-full">
            {(
              [
                { id: 'shift_summary', label: 'التقرير الشامل' },
                { id: 'attendance_sheet', label: 'كشف الحضور' },
                { id: 'gates_sheet', label: 'حركة البوابات' },
                { id: 'keys_patrols_sheet', label: 'المفاتيح والتفقدات' },
              ] as Array<{ id: FormType; label: string }>
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFormType(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  formType === f.id ? 'bg-teal-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <input
            type="date"
            value={reportDate}
            onChange={(e) => setReportDate(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-mono text-white outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenWhatsAppSummary}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            <span>إرسال واتساب</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>طباعة رسمية A4</span>
          </button>
        </div>
      </div>

      {/* Printable Official A4 Preview */}
      <div id="print-sheet-wrapper" className="flex justify-center">
        <article
          id="a4-document"
          className="bg-white text-slate-900 w-full max-w-[210mm] min-h-[260mm] p-8 sm:p-10 rounded-xl shadow-2xl border-2 border-slate-300 flex flex-col justify-between"
        >
          <div className="space-y-6">
            {/* Official Header */}
            <header className="flex items-center justify-between gap-4 border-b-2 border-slate-900 pb-4">
              <div className="space-y-1">
                <h2 className="text-xl font-black text-slate-900">{settings.schoolNameAr}</h2>
                <p className="text-xs font-bold text-slate-600 tracking-wide" dir="ltr">
                  {settings.schoolNameEn} — Security & Operations Department
                </p>
                <p className="text-sm font-extrabold text-sky-900 pt-1">{formTitles[formType]}</p>
              </div>
              <div className="w-16 h-16 shrink-0 border border-slate-300 rounded-xl p-1 bg-white overflow-hidden">
                <SchutzLogo />
              </div>
            </header>

            {/* Metadata strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border border-slate-300 rounded-lg p-3 bg-slate-50">
              <div>
                <span className="text-slate-500 block">تاريخ التقرير</span>
                <strong className="font-mono">{reportDate}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">وقت الإصدار</span>
                <strong className="font-mono">{nowTimeStr}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">مسؤول الإعداد</span>
                <strong>{operator.name}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">النقطة / البوابة</span>
                <strong>{operator.gate}</strong>
              </div>
            </div>

            {/* Body based on formType */}
            {formType === 'shift_summary' && (
              <div className="space-y-5">
                <div className="grid grid-cols-4 gap-3 text-center">
                  <div className="border border-slate-300 rounded-lg p-3">
                    <div className="text-[11px] text-slate-600">إجمالي الحضور</div>
                    <div className="text-2xl font-black font-mono">{dayAtt.length}</div>
                  </div>
                  <div className="border border-slate-300 rounded-lg p-3">
                    <div className="text-[11px] text-slate-600">حالات التأخير</div>
                    <div className="text-2xl font-black font-mono">
                      {dayAtt.filter((a) => a.isLate).length}
                    </div>
                  </div>
                  <div className="border border-slate-300 rounded-lg p-3">
                    <div className="text-[11px] text-slate-600">حركة البوابات</div>
                    <div className="text-2xl font-black font-mono">{dayPermits.length}</div>
                  </div>
                  <div className="border border-slate-300 rounded-lg p-3">
                    <div className="text-[11px] text-slate-600">الجولات الأمنية</div>
                    <div className="text-2xl font-black font-mono">{dayPatrols.length}</div>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-extrabold text-slate-900 border-b border-slate-300 pb-1.5 mb-2 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    <span>المفاتيح المصروفة (عهدة مفتوحة وقت الطباعة)</span>
                  </h3>
                  {outKeys.length === 0 ? (
                    <p className="text-xs text-slate-500">جميع المفاتيح مودعة بالكامل داخل غرفة الأمن.</p>
                  ) : (
                    <table className="w-full text-right text-xs border-collapse border border-slate-300">
                      <thead className="bg-slate-100">
                        <tr>
                          <th className="border border-slate-300 p-2">الرمز</th>
                          <th className="border border-slate-300 p-2">الغرفة / المبنى</th>
                          <th className="border border-slate-300 p-2">المستلم</th>
                          <th className="border border-slate-300 p-2">وقت الصرف</th>
                        </tr>
                      </thead>
                      <tbody>
                        {outKeys.map((k) => (
                          <tr key={k.id}>
                            <td className="border border-slate-300 p-2 font-mono">{k.keyCode}</td>
                            <td className="border border-slate-300 p-2">{k.roomName}</td>
                            <td className="border border-slate-300 p-2">{k.currentHolder}</td>
                            <td className="border border-slate-300 p-2 font-mono">{k.checkedOutAt}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                <div>
                  <h3 className="text-xs font-extrabold text-slate-900 border-b border-slate-300 pb-1.5 mb-2">
                    البلاغات والملاحظات الهامة لتاريخ {reportDate}
                  </h3>
                  {dayIncidents.length === 0 ? (
                    <p className="text-xs text-slate-500">لا توجد حوادث أو ملاحظات غير اعتيادية خلال الوردية.</p>
                  ) : (
                    <table className="w-full text-right text-xs border-collapse border border-slate-300">
                      <thead className="bg-slate-100">
                        <tr>
                          <th className="border border-slate-300 p-2">الوقت</th>
                          <th className="border border-slate-300 p-2">العنوان</th>
                          <th className="border border-slate-300 p-2">التفاصيل</th>
                          <th className="border border-slate-300 p-2">الإجراء</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dayIncidents.map((i) => (
                          <tr key={i.id}>
                            <td className="border border-slate-300 p-2 font-mono">{i.timeStr}</td>
                            <td className="border border-slate-300 p-2 font-bold">{i.title}</td>
                            <td className="border border-slate-300 p-2">{i.description}</td>
                            <td className="border border-slate-300 p-2">{i.actionTaken || 'قيد المتابعة'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            )}

            {formType === 'attendance_sheet' && (
              <div>
                <table className="w-full text-right text-xs border-collapse border border-slate-300">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="border border-slate-300 p-2">#</th>
                      <th className="border border-slate-300 p-2">الاسم</th>
                      <th className="border border-slate-300 p-2">القسم</th>
                      <th className="border border-slate-300 p-2">الفئة</th>
                      <th className="border border-slate-300 p-2">الحضور</th>
                      <th className="border border-slate-300 p-2">الانصراف</th>
                      <th className="border border-slate-300 p-2">تأخير</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dayAtt.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="border border-slate-300 p-6 text-center text-slate-500">
                          لا توجد سجلات حضور لهذا التاريخ.
                        </td>
                      </tr>
                    ) : (
                      dayAtt.map((a, idx) => (
                        <tr key={a.id}>
                          <td className="border border-slate-300 p-2 font-mono">{idx + 1}</td>
                          <td className="border border-slate-300 p-2 font-bold">{a.personName}</td>
                          <td className="border border-slate-300 p-2">{a.department}</td>
                          <td className="border border-slate-300 p-2">{ROLE_TYPE_LABELS[a.roleType]}</td>
                          <td className="border border-slate-300 p-2 font-mono">{a.checkInTime}</td>
                          <td className="border border-slate-300 p-2 font-mono">{a.checkOutTime || '-'}</td>
                          <td className="border border-slate-300 p-2 font-mono">
                            {a.isLate ? `${a.lateMinutes} د` : '—'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {formType === 'gates_sheet' && (
              <div>
                <table className="w-full text-right text-xs border-collapse border border-slate-300">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="border border-slate-300 p-2">#</th>
                      <th className="border border-slate-300 p-2">الاسم / الشركة</th>
                      <th className="border border-slate-300 p-2">النوع</th>
                      <th className="border border-slate-300 p-2">الغرض</th>
                      <th className="border border-slate-300 p-2">دخول</th>
                      <th className="border border-slate-300 p-2">خروج</th>
                      <th className="border border-slate-300 p-2">الحالة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dayPermits.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="border border-slate-300 p-6 text-center text-slate-500">
                          لا توجد تصاريح أو حركة بوابات لهذا التاريخ.
                        </td>
                      </tr>
                    ) : (
                      dayPermits.map((p, idx) => (
                        <tr key={p.id}>
                          <td className="border border-slate-300 p-2 font-mono">{idx + 1}</td>
                          <td className="border border-slate-300 p-2">
                            <strong>{p.fullName}</strong>
                            {p.companyOrRelation ? ` — ${p.companyOrRelation}` : ''}
                          </td>
                          <td className="border border-slate-300 p-2">{PERMIT_CATEGORY_LABELS[p.category]}</td>
                          <td className="border border-slate-300 p-2">{p.purpose}</td>
                          <td className="border border-slate-300 p-2 font-mono">{p.entryTime}</td>
                          <td className="border border-slate-300 p-2 font-mono">{p.exitTime || '-'}</td>
                          <td className="border border-slate-300 p-2">{PERMIT_STATUS_LABELS[p.status]}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {formType === 'keys_patrols_sheet' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xs font-extrabold mb-2">حالة جميع المفاتيح</h3>
                  <table className="w-full text-right text-xs border-collapse border border-slate-300">
                    <thead className="bg-slate-100">
                      <tr>
                        <th className="border border-slate-300 p-2">الرمز</th>
                        <th className="border border-slate-300 p-2">الغرفة</th>
                        <th className="border border-slate-300 p-2">الحالة</th>
                        <th className="border border-slate-300 p-2">المستلم الحالي</th>
                      </tr>
                    </thead>
                    <tbody>
                      {keys.map((k) => (
                        <tr key={k.id}>
                          <td className="border border-slate-300 p-2 font-mono">{k.keyCode}</td>
                          <td className="border border-slate-300 p-2">{k.roomName}</td>
                          <td className="border border-slate-300 p-2">{KEY_STATUS_LABELS[k.status]}</td>
                          <td className="border border-slate-300 p-2">{k.currentHolder || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div>
                  <h3 className="text-xs font-extrabold mb-2">جولات التفقد الأمني ({reportDate})</h3>
                  <table className="w-full text-right text-xs border-collapse border border-slate-300">
                    <thead className="bg-slate-100">
                      <tr>
                        <th className="border border-slate-300 p-2">الوقت</th>
                        <th className="border border-slate-300 p-2">النقطة</th>
                        <th className="border border-slate-300 p-2">المفتش</th>
                        <th className="border border-slate-300 p-2">النتيجة</th>
                        <th className="border border-slate-300 p-2">ملاحظات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dayPatrols.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="border border-slate-300 p-4 text-center text-slate-500">
                            لا توجد جولات تفقد مسجلة لهذا التاريخ.
                          </td>
                        </tr>
                      ) : (
                        dayPatrols.map((p) => (
                          <tr key={p.id}>
                            <td className="border border-slate-300 p-2 font-mono">{p.timeStr}</td>
                            <td className="border border-slate-300 p-2">{p.checkpoint}</td>
                            <td className="border border-slate-300 p-2">{p.inspectorName}</td>
                            <td className="border border-slate-300 p-2">{PATROL_RESULT_LABELS[p.result]}</td>
                            <td className="border border-slate-300 p-2">{p.notes || '—'}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Official Signature Block */}
          <footer className="mt-10 pt-6 border-t border-slate-300 grid grid-cols-3 gap-6 text-center text-xs">
            <div className="space-y-8">
              <div className="font-bold text-slate-700">توقيع ضابط الأمن المناوب</div>
              <div className="border-t border-dotted border-slate-500 pt-1 text-slate-500">
                {operator.name}
              </div>
            </div>
            <div className="space-y-8">
              <div className="font-bold text-slate-700">مراجعة مشرف الوردية</div>
              <div className="border-t border-dotted border-slate-500 pt-1 text-slate-500">
                الاسم والتوقيع
              </div>
            </div>
            <div className="space-y-8">
              <div className="font-bold text-slate-700">اعتماد مدير الأمن</div>
              <div className="border-t border-dotted border-slate-500 pt-1 text-slate-500">
                الختم والتوقيع
              </div>
            </div>
          </footer>
        </article>
      </div>
    </div>
  );
}
