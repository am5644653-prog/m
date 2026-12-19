import { useState } from 'react';
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  ClipboardCheck,
  ClockAlert,
  Database,
  HardHat,
  KeyRound,
  MessageCircle,
  Plus,
  Printer,
  ShieldAlert,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  ActiveOperator,
  AppTab,
  AttendanceRecord,
  CampusSettings,
  GatePermit,
  IncidentReport,
  IncidentSeverity,
  PatrolRound,
  SecurityKey,
} from '../types';
import {
  isWorkerRoleType,
  PERMIT_CATEGORY_LABELS,
  SEVERITY_LABELS,
} from '../types';
import { computeDurationHours, formatDurationAr } from '../lib/time';

interface DashboardTabProps {
  todayKey: string;
  nowTimeStr: string;
  settings: CampusSettings;
  hasCampusSettings: boolean;
  isAdmin: boolean;
  operator: ActiveOperator;
  attendance: AttendanceRecord[];
  permits: GatePermit[];
  keys: SecurityKey[];
  patrols: PatrolRound[];
  incidents: IncidentReport[];
  onNavigate: (tab: AppTab) => void;
  onInitializeDefaults: () => Promise<void>;
  onCreateIncident: (payload: {
    title: string;
    severity: IncidentSeverity;
    zone: string;
    description: string;
    actionTaken: string;
  }) => Promise<void>;
  onResolveIncident: (incident: IncidentReport) => Promise<void>;
  onOpenWhatsAppSummary: () => void;
}

export function DashboardTab({
  todayKey,
  nowTimeStr,
  settings,
  hasCampusSettings,
  isAdmin,
  operator,
  attendance,
  permits,
  keys,
  patrols,
  incidents,
  onNavigate,
  onInitializeDefaults,
  onCreateIncident,
  onResolveIncident,
  onOpenWhatsAppSummary,
}: DashboardTabProps) {
  const [initializing, setInitializing] = useState(false);
  const [showIncidentForm, setShowIncidentForm] = useState(false);
  const [incTitle, setIncTitle] = useState('');
  const [incSeverity, setIncSeverity] = useState<IncidentSeverity>('medium');
  const [incZone, setIncZone] = useState(settings.gates[0] || 'البوابة الرئيسية');
  const [incDesc, setIncDesc] = useState('');
  const [incAction, setIncAction] = useState('');
  const [savingInc, setSavingInc] = useState(false);

  const todayAttendance = attendance.filter((a) => a.dateKey === todayKey);
  const staffToday = todayAttendance.filter((a) => !isWorkerRoleType(a.roleType)).length;
  const workersAttToday = todayAttendance.filter((a) => isWorkerRoleType(a.roleType)).length;
  const lateToday = todayAttendance.filter((a) => a.isLate);
  const workersInside = permits.filter((p) => p.category === 'worker' && p.status === 'inside');
  const visitorsInside = permits.filter((p) => p.category !== 'worker' && p.status === 'inside');
  const overtimeWorkers = workersInside.filter(
    (w) =>
      computeDurationHours(w.dateKey, w.entryTime, { dateKey: todayKey, timeStr: nowTimeStr }) >=
      settings.workerOvertimeHours,
  );
  const checkedOutKeys = keys.filter((k) => k.status === 'checked_out');
  const todayPatrols = patrols.filter((p) => p.dateKey === todayKey);
  const openIncidents = incidents.filter((i) => i.status === 'open');

  const handleInit = async () => {
    setInitializing(true);
    try {
      await onInitializeDefaults();
    } finally {
      setInitializing(false);
    }
  };

  const handleAddIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incTitle.trim() || !incDesc.trim()) return;
    setSavingInc(true);
    try {
      await onCreateIncident({
        title: incTitle,
        severity: incSeverity,
        zone: incZone,
        description: incDesc,
        actionTaken: incAction,
      });
      setIncTitle('');
      setIncDesc('');
      setIncAction('');
      setShowIncidentForm(false);
    } finally {
      setSavingInc(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* First-time setup callout for Admin only */}
      {isAdmin && !hasCampusSettings && (
        <div className="glass-panel rounded-2xl p-4 sm:p-5 border border-amber-500/35 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Database className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-extrabold text-white">تهيئة البيانات الأساسية للمدرسة</h3>
              <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                لم يتم إعداد قائمة البوابات والمفاتيح الأساسية وفريق الورديات بعد. اضغط لإضافة الإعدادات الافتراضية (6 مفاتيح رئيسية و4 نقاط وردية) لمرة واحدة.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={initializing}
            onClick={handleInit}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-extrabold text-xs transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            {initializing ? 'جاري التهيئة...' : 'تهيئة الإعدادات الأساسية'}
          </button>
        </div>
      )}

      {/* Overtime workers alert */}
      {overtimeWorkers.length > 0 && (
        <div className="glass-panel pulse-danger rounded-2xl p-4 border border-red-500/50 bg-red-950/35 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-red-200">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
            <div>
              <p className="text-sm font-extrabold text-white">
                تنبيه: {overtimeWorkers.length} عامل/مقاول تجاوز مدة {settings.workerOvertimeHours} ساعات بالداخل
              </p>
              <p className="text-xs text-red-200/80 mt-0.5">
                {overtimeWorkers
                  .slice(0, 3)
                  .map(
                    (w) =>
                      `${w.fullName} (${formatDurationAr(
                        computeDurationHours(w.dateKey, w.entryTime, {
                          dateKey: todayKey,
                          timeStr: nowTimeStr,
                        }),
                      )})`,
                  )
                  .join(' · ')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('permits_gates')}
            className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            مراجعة التصاريح
          </button>
        </div>
      )}

      {/* 6 Primary KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('attendance')}
          className="glass-panel rounded-2xl p-4 text-right hover:border-teal-500/40 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>حضور اليوم</span>
            <Users className="w-4 h-4 text-teal-400" />
          </div>
          <div className="text-2xl font-black text-white font-mono tabular-nums">
            {todayAttendance.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
            {staffToday} موظف · {workersAttToday} عامل
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('attendance')}
          className="glass-panel rounded-2xl p-4 text-right hover:border-amber-500/40 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>متأخرون ({settings.lateThreshold})</span>
            <ClockAlert className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-amber-400 font-mono tabular-nums">
            {lateToday.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">بعد موعد الحضور</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('permits_gates')}
          className="glass-panel rounded-2xl p-4 text-right hover:border-sky-500/40 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>عمال بالداخل</span>
            <HardHat className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-black text-sky-400 font-mono tabular-nums">
            {workersInside.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
            {overtimeWorkers.length} تجاوزوا {settings.workerOvertimeHours} س
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('keys_patrols')}
          className="glass-panel rounded-2xl p-4 text-right hover:border-amber-400/40 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>مفاتيح مصروفة</span>
            <KeyRound className="w-4 h-4 text-amber-300" />
          </div>
          <div className="text-2xl font-black text-amber-300 font-mono tabular-nums">
            {checkedOutKeys.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
            من أصل {keys.length} مفتاح
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('keys_patrols')}
          className="glass-panel rounded-2xl p-4 text-right hover:border-emerald-500/40 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>التفقدات الأمنية</span>
            <ClipboardCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-400 font-mono tabular-nums">
            {todayPatrols.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">جولة مسجلة اليوم</div>
        </button>

        <div className="glass-panel rounded-2xl p-4 text-right">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span>بلاغات مفتوحة</span>
            <ShieldAlert className={`w-4 h-4 ${openIncidents.length > 0 ? 'text-red-400' : 'text-slate-400'}`} />
          </div>
          <div
            className={`text-2xl font-black font-mono tabular-nums ${
              openIncidents.length > 0 ? 'text-red-400' : 'text-slate-200'
            }`}
          >
            {openIncidents.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">تسليم وتسلم الوردية</div>
        </div>
      </div>

      {/* Quick Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-1">
        <div className="text-xs text-slate-400">
          <span>المناوب الحالي: </span>
          <strong className="text-slate-100">{operator.name}</strong>
          <span className="mx-1.5 text-slate-600">·</span>
          <span>{operator.gate}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('attendance')}
            className="px-3.5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <UserCheck className="w-4 h-4" />
            <span>تسجيل حضور</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('permits_gates')}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Car className="w-4 h-4 text-sky-400" />
            <span>تصريح دخول جديد</span>
          </button>
          <button
            type="button"
            onClick={onOpenWhatsAppSummary}
            className="px-3.5 py-2 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 text-white font-bold text-xs transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            <span>ملخص واتساب</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('forms_print')}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-4 h-4 text-amber-300" />
            <span>طباعة A4</span>
          </button>
        </div>
      </div>

      {/* Main 2-column operational view */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Active inside campus list */}
        <div className="lg:col-span-7 glass-panel rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-white">المتواجدون حالياً داخل الحرم (عمال وزوار ومركبات)</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                إجمالي بالداخل: {workersInside.length + visitorsInside.length} تصريح نشط
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('permits_gates')}
              className="text-xs font-bold text-teal-400 hover:text-teal-300 whitespace-nowrap cursor-pointer"
            >
              إدارة الحركة
            </button>
          </div>

          {workersInside.length + visitorsInside.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs space-y-2">
              <p>لا يوجد عمال أو زوار مسجلون بالداخل حالياً.</p>
              <button
                type="button"
                onClick={() => onNavigate('permits_gates')}
                className="text-teal-400 hover:text-teal-300 font-bold cursor-pointer"
              >
                تسجيل أول تصريح دخول
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800/80">
                  <tr>
                    <th className="py-3 px-4 font-semibold">الاسم / الجهة</th>
                    <th className="py-3 px-3 font-semibold">النوع</th>
                    <th className="py-3 px-3 font-semibold">البوابة</th>
                    <th className="py-3 px-3 font-semibold">الدخول</th>
                    <th className="py-3 px-4 font-semibold">المدة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {[...workersInside, ...visitorsInside].slice(0, 8).map((p) => {
                    const hrs = computeDurationHours(p.dateKey, p.entryTime, {
                      dateKey: todayKey,
                      timeStr: nowTimeStr,
                    });
                    const isOver = p.category === 'worker' && hrs >= settings.workerOvertimeHours;
                    return (
                      <tr key={p.id} className={isOver ? 'bg-red-950/25' : 'hover:bg-slate-800/35'}>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-100">{p.fullName}</div>
                          <div className="text-[11px] text-slate-400">
                            {p.companyOrRelation || p.purpose}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-slate-300 whitespace-nowrap">
                          {PERMIT_CATEGORY_LABELS[p.category]}
                        </td>
                        <td className="py-3 px-3 text-slate-400 whitespace-nowrap">{p.gate}</td>
                        <td className="py-3 px-3 font-mono tabular-nums text-slate-300 whitespace-nowrap">
                          {p.entryTime}
                        </td>
                        <td
                          className={`py-3 px-4 font-mono tabular-nums font-bold whitespace-nowrap ${
                            isOver ? 'text-red-400' : 'text-teal-300'
                          }`}
                        >
                          {formatDurationAr(hrs)}
                          {isOver ? ' (تجاوز)' : ''}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Incidents & Shift Handover Notes */}
        <div className="lg:col-span-5 glass-panel rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-white">ملاحظات وبلاغات الوردية</h2>
              <p className="text-xs text-slate-400 mt-0.5">لتسليم وتسلم الورديات بسلاسة</p>
            </div>
            <button
              type="button"
              onClick={() => setShowIncidentForm((v) => !v)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-teal-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>بلاغ جديد</span>
            </button>
          </div>

          {showIncidentForm && (
            <form onSubmit={handleAddIncident} className="p-4 border-b border-slate-800/80 bg-slate-950/50 space-y-3">
              <input
                type="text"
                required
                maxLength={140}
                value={incTitle}
                onChange={(e) => setIncTitle(e.target.value)}
                placeholder="عنوان الملاحظة أو البلاغ..."
                className="w-full bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={incSeverity}
                  onChange={(e) => setIncSeverity(e.target.value as IncidentSeverity)}
                  className="bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                >
                  <option value="low">أهمية منخفضة</option>
                  <option value="medium">أهمية متوسطة</option>
                  <option value="high">أهمية عاجلة</option>
                </select>
                <select
                  value={incZone}
                  onChange={(e) => setIncZone(e.target.value)}
                  className="bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                >
                  {settings.gates.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                  <option value="السور والمحيط الخارجي">السور والمحيط الخارجي</option>
                  <option value="المباني والفصول">المباني والفصول</option>
                </select>
              </div>
              <textarea
                required
                maxLength={800}
                rows={2}
                value={incDesc}
                onChange={(e) => setIncDesc(e.target.value)}
                placeholder="تفاصيل الواقعة أو الملاحظة..."
                className="w-full bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none resize-none"
              />
              <input
                type="text"
                maxLength={500}
                value={incAction}
                onChange={(e) => setIncAction(e.target.value)}
                placeholder="الإجراء المتخذ (اختياري)"
                className="w-full bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowIncidentForm(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={savingInc}
                  className="px-3.5 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  {savingInc ? 'جاري الحفظ...' : 'حفظ البلاغ'}
                </button>
              </div>
            </form>
          )}

          <div className="divide-y divide-slate-800/60 max-h-96 overflow-y-auto">
            {incidents.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                لا توجد بلاغات مسجلة. جميع القطاعات مستقرة.
              </div>
            ) : (
              incidents.slice(0, 8).map((inc) => (
                <div key={inc.id} className="p-4 space-y-2 hover:bg-slate-800/25">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-bold text-white">{inc.title}</h3>
                      <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                        {inc.zone} · {inc.dateKey} {inc.timeStr} · {SEVERITY_LABELS[inc.severity]}
                      </p>
                    </div>
                    {inc.status === 'open' ? (
                      <button
                        type="button"
                        onClick={() => onResolveIncident(inc)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>إغلاق</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-emerald-400 font-semibold whitespace-nowrap shrink-0">
                        تمت المعالجة
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{inc.description}</p>
                  {inc.actionTaken && (
                    <p className="text-[11px] text-teal-300/90">الإجراء: {inc.actionTaken}</p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Checked-out keys spotlight */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-white">المفاتيح المصروفة حالياً (عهدة مفتوحة)</h2>
          <button
            type="button"
            onClick={() => onNavigate('keys_patrols')}
            className="text-xs font-bold text-amber-300 hover:text-amber-200 whitespace-nowrap cursor-pointer"
          >
            فتح سجل المفاتيح
          </button>
        </div>
        {checkedOutKeys.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400">
            جميع المفاتيح متوفرة داخل غرفة الأمن حالياً.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-slate-800/70">
            {checkedOutKeys.slice(0, 4).map((k) => (
              <div key={k.id} className="p-4 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-amber-300">{k.keyCode}</span>
                  <span className="text-[11px] text-slate-400">{k.building}</span>
                </div>
                <div className="text-xs font-bold text-white">{k.roomName}</div>
                <div className="text-[11px] text-slate-300">
                  المستلم: {k.currentHolder} · {k.holderDepartment || 'عام'}
                </div>
                <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                  {k.checkedOutAt}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
