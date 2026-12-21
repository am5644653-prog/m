import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Plus,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ActiveOperator,
  CampusSettings,
  IncidentReport,
  IncidentSeverity,
  PatrolResult,
  PatrolRound,
} from '../types';
import { PATROL_RESULT_LABELS, SEVERITY_LABELS } from '../types';
import { IncidentPhotoGallery, IncidentPhotoPicker } from './IncidentPhotoPicker';
import { IncidentWhatsAppButton } from './IncidentWhatsAppButton';

interface KeysPatrolsTabProps {
  settings: CampusSettings;
  operator: ActiveOperator;
  isAdmin: boolean;
  canEditTime: boolean;
  patrols: PatrolRound[];
  incidents: IncidentReport[];
  onAddPatrol: (payload: {
    checkpoint: string;
    zone: string;
    inspectorName: string;
    gate: string;
    result: PatrolResult;
    notes: string;
    timeStr?: string;
  }) => Promise<void>;
  onUpdatePatrolResult: (patrol: PatrolRound, result: PatrolResult) => Promise<void>;
  onUpdatePatrolTime: (patrol: PatrolRound, timeStr: string) => Promise<void>;
  onDeletePatrol: (patrol: PatrolRound) => void;
  onAddIncident: (payload: {
    title: string;
    severity: IncidentSeverity;
    zone: string;
    description: string;
    actionTaken: string;
    photoFiles?: File[];
  }) => Promise<void>;
  onResolveIncident: (incident: IncidentReport) => Promise<void>;
}

const SEVERITY_OPTIONS: Array<{
  id: IncidentSeverity;
  label: string;
  activeClass: string;
  badgeClass: string;
}> = [
  {
    id: 'low',
    label: 'منخفضة',
    activeClass: 'bg-slate-600/30 border-slate-400 text-slate-200',
    badgeClass: 'text-slate-300 bg-slate-700/40 border-slate-600/50',
  },
  {
    id: 'medium',
    label: 'متوسطة',
    activeClass: 'bg-sky-500/20 border-sky-400 text-sky-300',
    badgeClass: 'text-sky-300 bg-sky-500/15 border-sky-500/35',
  },
  {
    id: 'high',
    label: 'عاجلة',
    activeClass: 'bg-amber-500/20 border-amber-400 text-amber-300',
    badgeClass: 'text-amber-300 bg-amber-500/15 border-amber-500/35',
  },
  {
    id: 'critical',
    label: 'قصوى',
    activeClass: 'bg-red-600/30 border-red-400 text-red-200 ring-1 ring-red-500/50',
    badgeClass: 'text-red-200 bg-red-600/30 border-red-500/60 font-black',
  },
];

const SEVERITY_BADGE_MAP: Record<IncidentSeverity, string> = SEVERITY_OPTIONS.reduce(
  (acc, item) => {
    acc[item.id] = item.badgeClass;
    return acc;
  },
  {} as Record<IncidentSeverity, string>,
);

export function KeysPatrolsTab({
  settings,
  operator,
  isAdmin,
  canEditTime,
  patrols,
  incidents,
  onAddPatrol,
  onUpdatePatrolResult,
  onUpdatePatrolTime,
  onDeletePatrol,
  onAddIncident,
  onResolveIncident,
}: KeysPatrolsTabProps) {
  // Patrol Form State
  const [checkpoint, setCheckpoint] = useState('');
  const [zone, setZone] = useState(settings.gates[0] || 'البوابة الرئيسية');
  const [inspectorName, setInspectorName] = useState(operator.name);
  const [patrolResult, setPatrolResult] = useState<PatrolResult>('normal');
  const [patrolNotes, setPatrolNotes] = useState('');
  const [manualPatrolTime, setManualPatrolTime] = useState('');
  const [savingPatrol, setSavingPatrol] = useState(false);

  // Manual Patrol Time Edit Modal (Supervisor & Control Room only)
  const [editPatrol, setEditPatrol] = useState<PatrolRound | null>(null);
  const [editPatrolTime, setEditPatrolTime] = useState('');
  const [savingPatrolTime, setSavingPatrolTime] = useState(false);

  // Incident Report Form State (inside Patrols)
  const [incTitle, setIncTitle] = useState('');
  const [incSeverity, setIncSeverity] = useState<IncidentSeverity>('high');
  const [incZone, setIncZone] = useState(settings.gates[0] || 'البوابة الرئيسية');
  const [incDesc, setIncDesc] = useState('');
  const [incAction, setIncAction] = useState('');
  const [incPhotos, setIncPhotos] = useState<File[]>([]);
  const [savingInc, setSavingInc] = useState(false);
  const [severityFilter, setSeverityFilter] = useState<'all' | IncidentSeverity>('all');

  // Quick escalate patrol -> incident modal
  const [reportPatrol, setReportPatrol] = useState<PatrolRound | null>(null);
  const [escTitle, setEscTitle] = useState('');
  const [escSeverity, setEscSeverity] = useState<IncidentSeverity>('high');
  const [escDesc, setEscDesc] = useState('');
  const [escAction, setEscAction] = useState('');
  const [escPhotos, setEscPhotos] = useState<File[]>([]);
  const [savingEsc, setSavingEsc] = useState(false);

  const openIncidentsCount = useMemo(
    () => incidents.filter((i) => i.status === 'open').length,
    [incidents],
  );
  const criticalOpenCount = useMemo(
    () => incidents.filter((i) => i.status === 'open' && i.severity === 'critical').length,
    [incidents],
  );

  const filteredIncidents = useMemo(() => {
    const base =
      severityFilter === 'all'
        ? incidents
        : incidents.filter((i) => i.severity === severityFilter);
    return [...base].sort((a, b) => {
      if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
      const weight = (s: IncidentSeverity) =>
        s === 'critical' ? 4 : s === 'high' ? 3 : s === 'medium' ? 2 : 1;
      if (a.status === 'open' && weight(a.severity) !== weight(b.severity)) {
        return weight(b.severity) - weight(a.severity);
      }
      return `${b.dateKey} ${b.timeStr}`.localeCompare(`${a.dateKey} ${a.timeStr}`);
    });
  }, [incidents, severityFilter]);

  const handleEditPatrolTimeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editPatrol || !canEditTime || !/^\d{2}:\d{2}$/.test(editPatrolTime)) return;
    setSavingPatrolTime(true);
    try {
      await onUpdatePatrolTime(editPatrol, editPatrolTime);
      setEditPatrol(null);
    } finally {
      setSavingPatrolTime(false);
    }
  };

  const handleCreatePatrol = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkpoint.trim() || !inspectorName.trim()) return;
    setSavingPatrol(true);
    try {
      await onAddPatrol({
        checkpoint,
        zone,
        inspectorName,
        gate: operator.gate || settings.gates[0] || 'البوابة الرئيسية',
        result: patrolResult,
        notes: patrolNotes,
        timeStr: canEditTime && /^\d{2}:\d{2}$/.test(manualPatrolTime) ? manualPatrolTime : undefined,
      });
      setCheckpoint('');
      setPatrolNotes('');
      setManualPatrolTime('');
      setPatrolResult('normal');
    } finally {
      setSavingPatrol(false);
    }
  };

  const handleCreateIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incTitle.trim() || !incDesc.trim()) return;
    setSavingInc(true);
    try {
      await onAddIncident({
        title: incTitle,
        severity: incSeverity,
        zone: incZone,
        description: incDesc,
        actionTaken: incAction,
        photoFiles: incPhotos,
      });
      setIncTitle('');
      setIncDesc('');
      setIncAction('');
      setIncPhotos([]);
      setIncSeverity('high');
    } finally {
      setSavingInc(false);
    }
  };

  const openEscalateModal = (p: PatrolRound) => {
    setReportPatrol(p);
    setEscTitle(`بلاغ جولة: ${p.checkpoint}`);
    setEscSeverity(p.result === 'issue' ? 'critical' : 'high');
    setEscDesc(
      [
        `رُصد خلال جولة التفقد في ${p.zone} (${p.dateKey} · ${p.timeStr})`,
        `المفتش: ${p.inspectorName}`,
        p.notes ? `الملاحظات: ${p.notes}` : '',
      ]
        .filter(Boolean)
        .join('\n')
        .slice(0, 800),
    );
    setEscAction('');
    setEscPhotos([]);
  };

  const handleEscalateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportPatrol || !escTitle.trim() || !escDesc.trim()) return;
    setSavingEsc(true);
    try {
      await onAddIncident({
        title: escTitle,
        severity: escSeverity,
        zone: reportPatrol.zone,
        description: escDesc,
        actionTaken: escAction,
        photoFiles: escPhotos,
      });
      setEscPhotos([]);
      setReportPatrol(null);
    } finally {
      setSavingEsc(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Compact Stats Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="glass-panel rounded-2xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400">إجمالي الجولات</div>
            <div className="text-2xl font-black font-mono tabular-nums text-emerald-400 mt-0.5">
              {patrols.length}
            </div>
          </div>
          <ClipboardCheck className="w-6 h-6 text-emerald-400" />
        </div>
        <div className="glass-panel rounded-2xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400">بلاغات مفتوحة</div>
            <div
              className={`text-2xl font-black font-mono tabular-nums mt-0.5 ${
                openIncidentsCount > 0 ? 'text-amber-300' : 'text-slate-200'
              }`}
            >
              {openIncidentsCount}
            </div>
          </div>
          <ShieldAlert
            className={`w-6 h-6 ${openIncidentsCount > 0 ? 'text-amber-300' : 'text-slate-500'}`}
          />
        </div>
        <div
          className={`glass-panel rounded-2xl p-4 flex items-center justify-between ${
            criticalOpenCount > 0 ? 'border-red-500/60 bg-red-950/25' : ''
          }`}
        >
          <div>
            <div className="text-xs text-slate-400">بلاغات أهمية قصوى (مفتوحة)</div>
            <div
              className={`text-2xl font-black font-mono tabular-nums mt-0.5 ${
                criticalOpenCount > 0 ? 'text-red-400' : 'text-slate-200'
              }`}
            >
              {criticalOpenCount}
            </div>
          </div>
          <ShieldAlert
            className={`w-6 h-6 ${criticalOpenCount > 0 ? 'text-red-400 animate-pulse' : 'text-slate-500'}`}
          />
        </div>
      </div>

      {/* Add Patrol Form */}
      <form onSubmit={handleCreatePatrol} className="glass-panel rounded-2xl p-5 space-y-4">
        <div>
          <h2 className="text-base font-extrabold text-white">تسجيل جولة تفقد أمني جديدة</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            يمكنك رفع بلاغ مباشرة من أي جولة باستخدام زر «بلاغ» أو تسجيل بلاغ جديد بالأسفل
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">نقطة التفقد *</label>
            <input
              type="text"
              required
              maxLength={120}
              value={checkpoint}
              onChange={(e) => setCheckpoint(e.target.value)}
              placeholder="مثال: السور الشمالي / غرفة الكهرباء"
              className="w-full bg-slate-950/90 border border-slate-700 focus:border-emerald-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">القطاع / المنطقة</label>
            <select
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              className="w-full bg-slate-950/90 border border-slate-700 focus:border-emerald-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
            >
              {settings.gates.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
              <option value="المحيط والسور الخارجي">المحيط والسور الخارجي</option>
              <option value="الملاعب والصالة الرياضية">الملاعب والصالة الرياضية</option>
              <option value="المباني والفصول الدراسية">المباني والفصول الدراسية</option>
              <option value="المخازن والمولدات">المخازن والمولدات</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">اسم المفتش / الضابط *</label>
            <input
              type="text"
              required
              maxLength={120}
              value={inspectorName}
              onChange={(e) => setInspectorName(e.target.value)}
              className="w-full bg-slate-950/90 border border-slate-700 focus:border-emerald-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">نتيجة الفحص</label>
            <select
              value={patrolResult}
              onChange={(e) => setPatrolResult(e.target.value as PatrolResult)}
              className="w-full bg-slate-950/90 border border-slate-700 focus:border-emerald-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
            >
              <option value="normal">آمن / سليم</option>
              <option value="issue">ملاحظة أمنية</option>
              <option value="resolved">تمت المعالجة</option>
            </select>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          {canEditTime && (
            <div className="flex items-center gap-2 bg-slate-950/90 border border-amber-500/50 rounded-xl px-3 py-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <input
                type="time"
                value={manualPatrolTime}
                onChange={(e) => setManualPatrolTime(e.target.value)}
                title="وقت الجولة اليدوي (اتركه فارغاً لاستخدام التوقيت الحالي)"
                className="bg-transparent text-xs font-mono text-white outline-none"
              />
            </div>
          )}
          <input
            type="text"
            maxLength={400}
            value={patrolNotes}
            onChange={(e) => setPatrolNotes(e.target.value)}
            placeholder="ملاحظات الإضاءة، الأبواب، الطفايات، الكاميرات..."
            className="flex-1 bg-slate-950/90 border border-slate-700 focus:border-emerald-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
          />
          <button
            type="submit"
            disabled={savingPatrol}
            className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>{savingPatrol ? 'جاري التسجيل...' : 'توثيق الجولة'}</span>
          </button>
        </div>
      </form>

      {/* Patrols Table */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        {patrols.length === 0 ? (
          <div className="p-10 text-center text-slate-400 text-xs">لم تُسجل جولات تفقد أمنية بعد.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800/80">
                <tr>
                  <th className="py-3 px-4 font-semibold">التاريخ والوقت</th>
                  <th className="py-3 px-3 font-semibold">النقطة والمنطقة</th>
                  <th className="py-3 px-3 font-semibold">المفتش</th>
                  <th className="py-3 px-3 font-semibold">النتيجة</th>
                  <th className="py-3 px-3 font-semibold">ملاحظات</th>
                  <th className="py-3 px-4 font-semibold text-left">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {patrols.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-800/35">
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-300 whitespace-nowrap">
                      {p.dateKey} · {p.timeStr}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-100">{p.checkpoint}</div>
                      <div className="text-[11px] text-slate-400">{p.zone}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-300 whitespace-nowrap">{p.inspectorName}</td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`font-bold ${
                          p.result === 'issue'
                            ? 'text-red-400'
                            : p.result === 'resolved'
                              ? 'text-teal-300'
                              : 'text-emerald-400'
                        }`}
                      >
                        {PATROL_RESULT_LABELS[p.result]}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-300 max-w-xs truncate">
                      {p.notes || '—'}
                    </td>
                    <td className="py-3 px-4 text-left whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {p.result === 'issue' && (
                          <button
                            type="button"
                            onClick={() => onUpdatePatrolResult(p, 'resolved')}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600/25 hover:bg-emerald-600 text-emerald-300 hover:text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>تمت المعالجة</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEscalateModal(p)}
                          className="px-2.5 py-1 rounded-lg bg-red-600/25 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/35 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition"
                          title="تحويل ملاحظة الجولة إلى بلاغ رسمي"
                        >
                          <ShieldAlert className="w-3.5 h-3.5" />
                          <span>بلاغ</span>
                        </button>
                        {canEditTime && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditPatrol(p);
                              setEditPatrolTime(p.timeStr);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-sky-300 hover:bg-sky-500/10 cursor-pointer"
                            title="تعديل وقت الجولة (المشرف وغرفة التحكم)"
                          >
                            <Clock className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => onDeletePatrol(p)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                            title="حذف الجولة"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Incidents / Reports Section inside Patrols */}
      <div className="glass-panel rounded-2xl p-5 space-y-4 border border-red-500/25">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-red-400 shrink-0" />
            <div>
              <h2 className="text-base font-extrabold text-white">بلاغات الجولات والملاحظات الأمنية</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                حدد درجة الأهمية (منخفضة · متوسطة · عاجلة · قصوى) لتظهر مباشرة في لوحة القيادة وجوجل شيت
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleCreateIncident} className="space-y-3 bg-slate-950/60 border border-slate-800/80 rounded-xl p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">عنوان البلاغ *</label>
              <input
                type="text"
                required
                maxLength={140}
                value={incTitle}
                onChange={(e) => setIncTitle(e.target.value)}
                placeholder="مثال: باب السور الخلفي غير مغلق / عطل كاميرا..."
                className="w-full bg-slate-950 border border-slate-700 focus:border-red-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">المنطقة / القطاع</label>
              <select
                value={incZone}
                onChange={(e) => setIncZone(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 focus:border-red-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
              >
                {settings.gates.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
                <option value="المحيط والسور الخارجي">المحيط والسور الخارجي</option>
                <option value="الملاعب والصالة الرياضية">الملاعب والصالة الرياضية</option>
                <option value="المباني والفصول الدراسية">المباني والفصول الدراسية</option>
                <option value="المخازن والمولدات">المخازن والمولدات</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold text-slate-400">درجة الأهمية *</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SEVERITY_OPTIONS.map((opt) => {
                const active = incSeverity === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setIncSeverity(opt.id)}
                    className={`py-2 px-3 rounded-xl border text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      active
                        ? opt.activeClass
                        : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {opt.id === 'critical' && <ShieldAlert className="w-3.5 h-3.5 shrink-0" />}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">تفاصيل البلاغ *</label>
              <textarea
                required
                rows={2}
                maxLength={800}
                value={incDesc}
                onChange={(e) => setIncDesc(e.target.value)}
                placeholder="اشرح تفاصيل الواقعة أو الخطر المرصود أثناء الجولة..."
                className="w-full bg-slate-950 border border-slate-700 focus:border-red-400 rounded-xl px-3 py-2 text-xs text-white outline-none resize-none"
              />
            </div>
            <div className="flex flex-col justify-between gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  الإجراء المتخذ (اختياري)
                </label>
                <input
                  type="text"
                  maxLength={500}
                  value={incAction}
                  onChange={(e) => setIncAction(e.target.value)}
                  placeholder="مثال: تم إبلاغ المشرف وغرفة التحكم فوراً..."
                  className="w-full bg-slate-950 border border-slate-700 focus:border-red-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingInc}
                  className={`px-5 py-2.5 rounded-xl font-extrabold text-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                    incSeverity === 'critical'
                      ? 'bg-red-600 hover:bg-red-500 text-white'
                      : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                  }`}
                >
                  <Plus className="w-4 h-4" />
                  <span>
                    {savingInc
                      ? 'جاري الحفظ...'
                      : incSeverity === 'critical'
                        ? 'تسجيل بلاغ أهمية قصوى'
                        : 'تسجيل البلاغ'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div className="pt-1 border-t border-slate-800/70">
            <IncidentPhotoPicker
              files={incPhotos}
              onChange={setIncPhotos}
              uploading={savingInc && incPhotos.length > 0}
              disabled={savingInc}
            />
          </div>
        </form>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="text-xs font-bold text-slate-300">
            سجل البلاغات ({filteredIncidents.length})
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'critical', label: 'قصوى' },
                { id: 'high', label: 'عاجلة' },
                { id: 'medium', label: 'متوسطة' },
                { id: 'low', label: 'منخفضة' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSeverityFilter(f.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  severityFilter === f.id
                    ? f.id === 'critical'
                      ? 'bg-red-600 text-white'
                      : 'bg-teal-500 text-slate-950'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Incidents List */}
        {filteredIncidents.length === 0 ? (
          <div className="rounded-xl bg-slate-950/50 border border-slate-800/80 p-8 text-center text-slate-400 text-xs">
            لا توجد بلاغات مطابقة حالياً.
          </div>
        ) : (
          <div className="divide-y divide-slate-800/70 rounded-xl overflow-hidden border border-slate-800/80 bg-slate-950/50">
            {filteredIncidents.map((inc) => (
              <div
                key={inc.id}
                className={`p-4 space-y-1.5 ${
                  inc.status === 'open' && inc.severity === 'critical'
                    ? 'bg-red-950/35 border-r-4 border-r-red-500'
                    : inc.status === 'open' && inc.severity === 'high'
                      ? 'bg-amber-950/15 border-r-2 border-r-amber-400/70'
                      : 'hover:bg-slate-800/25'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-xs font-extrabold text-white">{inc.title}</h3>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${SEVERITY_BADGE_MAP[inc.severity]}`}
                      >
                        أهمية: {SEVERITY_LABELS[inc.severity]}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      {inc.zone} · {inc.dateKey} {inc.timeStr} · مسجل بواسطة {inc.recordedByName}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <IncidentWhatsAppButton incident={inc} />
                    {inc.status === 'open' ? (
                      <button
                        type="button"
                        onClick={() => onResolveIncident(inc)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-300 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>تمت المعالجة</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-emerald-400 font-semibold whitespace-nowrap">
                        مغلق / تمت المعالجة
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                  {inc.description}
                </p>
                {inc.actionTaken && (
                  <p className="text-[11px] text-teal-300/90">الإجراء: {inc.actionTaken}</p>
                )}
                <IncidentPhotoGallery photoUrls={inc.photoUrls} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Escalate Patrol to Incident Modal */}
      {reportPatrol && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => !savingEsc && setReportPatrol(null)}
        >
          <form
            onSubmit={handleEscalateSubmit}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-2xl p-6 max-w-md w-full space-y-4 border border-red-500/40"
          >
            <div className="flex items-start justify-between gap-2 border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2 text-red-400">
                <ShieldAlert className="w-5 h-5 shrink-0" />
                <div>
                  <h3 className="text-sm font-extrabold text-white">رفع بلاغ من جولة التفقد</h3>
                  <p className="text-[11px] text-slate-400">
                    {reportPatrol.checkpoint} · {reportPatrol.zone}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={savingEsc}
                onClick={() => setReportPatrol(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">عنوان البلاغ *</label>
              <input
                type="text"
                required
                maxLength={140}
                value={escTitle}
                onChange={(e) => setEscTitle(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 focus:border-red-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">درجة الأهمية *</label>
              <div className="grid grid-cols-4 gap-1.5">
                {SEVERITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setEscSeverity(opt.id)}
                    className={`py-1.5 px-2 rounded-lg border text-[11px] font-extrabold transition cursor-pointer ${
                      escSeverity === opt.id
                        ? opt.activeClass
                        : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">تفاصيل البلاغ *</label>
              <textarea
                required
                rows={3}
                maxLength={800}
                value={escDesc}
                onChange={(e) => setEscDesc(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 focus:border-red-400 rounded-xl px-3 py-2 text-xs text-white outline-none resize-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                الإجراء المتخذ (اختياري)
              </label>
              <input
                type="text"
                maxLength={500}
                value={escAction}
                onChange={(e) => setEscAction(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 focus:border-red-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
            </div>

            <IncidentPhotoPicker
              files={escPhotos}
              onChange={setEscPhotos}
              uploading={savingEsc && escPhotos.length > 0}
              disabled={savingEsc}
            />

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={savingEsc}
                onClick={() => setReportPatrol(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={savingEsc}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-60 text-white text-xs font-extrabold cursor-pointer"
              >
                {savingEsc ? 'جاري الرفع...' : 'رفع البلاغ'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Patrol Time Modal (Supervisor & Control Room only) */}
      {editPatrol && canEditTime && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => !savingPatrolTime && setEditPatrol(null)}
        >
          <form
            onSubmit={handleEditPatrolTimeSubmit}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-2xl p-6 max-w-sm w-full space-y-4 border border-sky-400/35"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2 text-sky-300">
                <Clock className="w-4 h-4" />
                <div>
                  <h3 className="text-sm font-extrabold text-white">تعديل وقت الجولة</h3>
                  <p className="text-[11px] text-slate-400">
                    {editPatrol.checkpoint} · {editPatrol.dateKey}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={savingPatrolTime}
                onClick={() => setEditPatrol(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-sky-300 mb-1">
                وقت الجولة *
              </label>
              <input
                type="time"
                required
                value={editPatrolTime}
                onChange={(e) => setEditPatrolTime(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 focus:border-sky-400 rounded-xl px-3 py-2.5 text-xs font-mono text-white outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={savingPatrolTime}
                onClick={() => setEditPatrol(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={savingPatrolTime}
                className="px-5 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 disabled:opacity-60 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                {savingPatrolTime ? 'جاري الحفظ...' : 'حفظ الوقت'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
