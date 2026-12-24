import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Clock,
  Download,
  Lock,
  MessageSquarePlus,
  Plus,
  Search,
  ShieldAlert,
  SquareCheck,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ActiveOperator,
  CampusSettings,
  GateCondition,
  GateCustody,
  GateCustodyType,
  GateHandover,
  IncidentSeverity,
  KeyLog,
  SecurityKey,
  SecurityShift,
} from '../types';
import { GATE_CONDITION_LABELS } from '../types';
import { computeDurationHours, downloadCsv, formatDurationAr } from '../lib/time';
import { GateCustodiesSection } from './GateCustodiesSection';
import { GateKeysSection } from './GateKeysSection';
import { IncidentPhotoPicker } from './IncidentPhotoPicker';
import { ALL_SECURITY_PERSONNEL, COMPANY_SECURITY_LIST, POLICE_SERVICE_LIST } from '../lib/defaultSecurity';
import { findOnDutyShiftForPerson } from '../lib/smartLinks';

interface GateHandoverTabProps {
  todayKey: string;
  nowTimeStr: string;
  settings: CampusSettings;
  operator: ActiveOperator;
  isAdmin: boolean;
  canEditTime: boolean;
  handovers: GateHandover[];
  custodies: GateCustody[];
  keys: SecurityKey[];
  keyLogs: KeyLog[];
  securityShifts?: SecurityShift[];
  focusMode?: 'all' | 'keys_only' | 'handover_only';
  onAddKey: (payload: {
    keyCode: string;
    roomName: string;
    building: string;
    totalCopies: number;
    notes: string;
  }) => Promise<void>;
  onCheckoutKey: (
    key: SecurityKey,
    holderName: string,
    holderDept: string,
    holderPhone: string,
    gate: string,
    notes: string,
  ) => Promise<void>;
  onReturnKey: (key: SecurityKey, gate: string, notes: string) => Promise<void>;
  onDeleteKey: (key: SecurityKey) => void;
  onAddCustody: (payload: {
    custodyType: GateCustodyType;
    description: string;
    gate: string;
    fromPerson: string;
    notes: string;
    receivedTime?: string;
  }) => Promise<void>;
  onDeliverCustody: (
    custody: GateCustody,
    deliveredTo: string,
    deliveredNotes: string,
    deliveredTime?: string,
  ) => Promise<void>;
  onUpdateCustody: (
    custody: GateCustody,
    patch: {
      custodyType: GateCustodyType;
      description: string;
      fromPerson: string;
      receivedTime: string;
      deliveredTo: string;
      deliveredTime: string;
      notes: string;
      deliveredNotes: string;
    },
  ) => Promise<void>;
  onDeleteCustody: (custody: GateCustody) => void;
  onAddHandover: (payload: {
    gate: string;
    shift: string;
    gateCondition: GateCondition;
    statusDetails: string;
    handedOverBy: string;
    receivedBy: string;
    custodyItems: string;
    durationNote?: string;
    timeStr?: string;
  }) => Promise<void>;
  onEndHandover: (
    handover: GateHandover,
    durationNote: string,
    endTime?: string,
  ) => Promise<void>;
  onUpdateHandoverDurationNote: (
    handover: GateHandover,
    durationNote: string,
  ) => Promise<void>;
  onReportHandoverIncident: (
    handover: GateHandover,
    payload: {
      title: string;
      severity: IncidentSeverity;
      description: string;
      actionTaken: string;
      photoFiles?: File[];
    },
  ) => Promise<void>;
  onUpdateHandover: (
    handover: GateHandover,
    patch: {
      timeStr: string;
      gateCondition: GateCondition;
      statusDetails: string;
      handedOverBy: string;
      receivedBy: string;
      custodyItems: string;
      durationNote: string;
      endTime: string;
    },
  ) => Promise<void>;
  onDeleteHandover: (handover: GateHandover) => void;
}

const CONDITION_PRESETS = [
  'البوابة سليمة ومغلقة',
  'الإضاءة تعمل بشكل جيد',
  'الكاميرات تعمل بانتظام',
  'الأقفال سليمة',
  'لا توجد ملاحظات',
  'عطل في الإضاءة',
  'مشكلة في القفل / الباب',
  'زحام أو أعمال صيانة بالقرب من البوابة',
];

export function GateHandoverTab({
  todayKey,
  nowTimeStr,
  settings,
  operator,
  isAdmin,
  canEditTime,
  handovers,
  custodies,
  keys,
  keyLogs,
  securityShifts = [],
  focusMode = 'all',
  onAddKey,
  onCheckoutKey,
  onReturnKey,
  onDeleteKey,
  onAddCustody,
  onDeliverCustody,
  onUpdateCustody,
  onDeleteCustody,
  onAddHandover,
  onEndHandover,
  onUpdateHandoverDurationNote,
  onReportHandoverIncident,
  onUpdateHandover,
  onDeleteHandover,
}: GateHandoverTabProps) {
  // Create form state
  const [gate, setGate] = useState(operator.gate || settings.gates[0] || 'البوابة الرئيسية');
  const [shift, setShift] = useState(operator.shift || settings.shifts[0] || 'الوردية الصباحية');
  const [gateCondition, setGateCondition] = useState<GateCondition>('normal');
  const [statusDetails, setStatusDetails] = useState('');
  const [handedOverBy, setHandedOverBy] = useState(operator.name);
  const [receivedBy, setReceivedBy] = useState('');
  const [custodyItems, setCustodyItems] = useState('');
  const [durationNote, setDurationNote] = useState('');
  const [manualTime, setManualTime] = useState('');
  const [saving, setSaving] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [gateFilter, setGateFilter] = useState('all');
  const [conditionFilter, setConditionFilter] = useState<'all' | GateCondition>('all');

  // End Modal (available to all authorized members)
  const [endingTarget, setEndingTarget] = useState<GateHandover | null>(null);
  const [endNote, setEndNote] = useState('');
  const [endTimeInput, setEndTimeInput] = useState('');
  const [savingEnd, setSavingEnd] = useState(false);

  // Duration Update Note Modal (available while active)
  const [noteTarget, setNoteTarget] = useState<GateHandover | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  // Incident Report Escalation Modal (زرار بلاغ)
  const [reportTarget, setReportTarget] = useState<GateHandover | null>(null);
  const [reportTitle, setReportTitle] = useState('');
  const [reportSeverity, setReportSeverity] = useState<IncidentSeverity>('high');
  const [reportDesc, setReportDesc] = useState('');
  const [reportAction, setReportAction] = useState('');
  const [reportPhotos, setReportPhotos] = useState<File[]>([]);
  const [savingReport, setSavingReport] = useState(false);

  // Edit modal (Supervisor & Control Room only)
  const [editing, setEditing] = useState<GateHandover | null>(null);
  const [editTime, setEditTime] = useState('');
  const [editEndTime, setEditEndTime] = useState('');
  const [editCondition, setEditCondition] = useState<GateCondition>('normal');
  const [editDetails, setEditDetails] = useState('');
  const [editDurationNote, setEditDurationNote] = useState('');
  const [editHandedOverBy, setEditHandedOverBy] = useState('');
  const [editReceivedBy, setEditReceivedBy] = useState('');
  const [editCustody, setEditCustody] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const appendPreset = (phrase: string) => {
    setStatusDetails((prev) => {
      const current = prev.trim();
      if (!current) return phrase;
      if (current.includes(phrase)) return current;
      const next = `${current} — ${phrase}`;
      return next.slice(0, 800);
    });
  };

  const getHandoverDurationHours = (h: GateHandover) =>
    computeDurationHours(
      h.dateKey,
      h.timeStr,
      { dateKey: todayKey, timeStr: nowTimeStr },
      h.status === 'ended' ? h.endTime : undefined,
      h.status === 'ended' ? h.endDateKey || h.dateKey : undefined,
    );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusDetails.trim() || !handedOverBy.trim() || !receivedBy.trim()) return;
    setSaving(true);
    try {
      await onAddHandover({
        gate,
        shift,
        gateCondition,
        statusDetails,
        handedOverBy,
        receivedBy,
        custodyItems,
        durationNote,
        timeStr: canEditTime && /^\d{2}:\d{2}$/.test(manualTime) ? manualTime : undefined,
      });
      setStatusDetails('');
      setReceivedBy('');
      setCustodyItems('');
      setDurationNote('');
      setManualTime('');
      setGateCondition('normal');
    } finally {
      setSaving(false);
    }
  };

  const openEndModal = (h: GateHandover) => {
    setEndingTarget(h);
    setEndNote(h.durationNote || '');
    setEndTimeInput(nowTimeStr);
  };

  const handleEndSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!endingTarget) return;
    setSavingEnd(true);
    try {
      await onEndHandover(
        endingTarget,
        endNote,
        canEditTime && /^\d{2}:\d{2}$/.test(endTimeInput) ? endTimeInput : undefined,
      );
      setEndingTarget(null);
    } finally {
      setSavingEnd(false);
    }
  };

  const openDurationNoteModal = (h: GateHandover) => {
    setNoteTarget(h);
    setNoteDraft(h.durationNote || '');
  };

  const handleNoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTarget) return;
    setSavingNote(true);
    try {
      await onUpdateHandoverDurationNote(noteTarget, noteDraft);
      setNoteTarget(null);
    } finally {
      setSavingNote(false);
    }
  };

  const openReportModal = (h: GateHandover) => {
    const durStr = formatDurationAr(getHandoverDurationHours(h));
    const descParts = [
      h.statusDetails,
      h.status === 'ended'
        ? `(انتهت الحالة الساعة ${h.endTime || '—'} — المدة: ${durStr})`
        : `(مستمرة منذ ${h.timeStr} — المدة حتى الآن: ${durStr})`,
      h.durationNote ? `ملاحظات طول المدة: ${h.durationNote}` : '',
    ].filter(Boolean);
    setReportTarget(h);
    setReportTitle(`بلاغ بوابة: ${h.gate} (${GATE_CONDITION_LABELS[h.gateCondition]})`);
    setReportSeverity(h.gateCondition === 'issue' ? 'high' : h.gateCondition === 'warning' ? 'medium' : 'low');
    setReportDesc(descParts.join('\n').slice(0, 800));
    setReportAction('');
    setReportPhotos([]);
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget || !reportTitle.trim() || !reportDesc.trim()) return;
    setSavingReport(true);
    try {
      await onReportHandoverIncident(reportTarget, {
        title: reportTitle,
        severity: reportSeverity,
        description: reportDesc,
        actionTaken: reportAction,
        photoFiles: reportPhotos,
      });
      setReportPhotos([]);
      setReportTarget(null);
    } finally {
      setSavingReport(false);
    }
  };

  const openEditModal = (h: GateHandover) => {
    setEditing(h);
    setEditTime(h.timeStr);
    setEditEndTime(h.endTime || '');
    setEditCondition(h.gateCondition);
    setEditDetails(h.statusDetails);
    setEditDurationNote(h.durationNote || '');
    setEditHandedOverBy(h.handedOverBy);
    setEditReceivedBy(h.receivedBy);
    setEditCustody(h.custodyItems || '');
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !canEditTime || !/^\d{2}:\d{2}$/.test(editTime) || !editDetails.trim()) return;
    setSavingEdit(true);
    try {
      await onUpdateHandover(editing, {
        timeStr: editTime,
        endTime: editEndTime,
        gateCondition: editCondition,
        statusDetails: editDetails,
        durationNote: editDurationNote,
        handedOverBy: editHandedOverBy,
        receivedBy: editReceivedBy,
        custodyItems: editCustody,
      });
      setEditing(null);
    } finally {
      setSavingEdit(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return handovers.filter((h) => {
      if (gateFilter !== 'all' && h.gate !== gateFilter) return false;
      if (conditionFilter !== 'all' && h.gateCondition !== conditionFilter) return false;
      if (!q) return true;
      return (
        h.statusDetails.toLowerCase().includes(q) ||
        (h.durationNote || '').toLowerCase().includes(q) ||
        h.handedOverBy.toLowerCase().includes(q) ||
        h.receivedBy.toLowerCase().includes(q) ||
        h.gate.toLowerCase().includes(q) ||
        h.custodyItems.toLowerCase().includes(q)
      );
    });
  }, [handovers, search, gateFilter, conditionFilter]);

  const stats = useMemo(() => {
    const today = handovers.filter((h) => h.dateKey === todayKey);
    return {
      todayCount: today.length,
      activeCount: handovers.filter((h) => h.status !== 'ended').length,
      normalCount: handovers.filter((h) => h.gateCondition === 'normal').length,
      attentionCount: handovers.filter((h) => h.gateCondition !== 'normal').length,
    };
  }, [handovers, todayKey]);

  const handleExportCsv = () => {
    downloadCsv(
      `gate-handovers-${todayKey}.csv`,
      [
        'التاريخ',
        'الوقت',
        'البوابة',
        'الوردية',
        'حالة البوابة',
        'أحوال البوابة والملاحظات',
        'أحوال طول المدة',
        'حالة السجل',
        'وقت الانتهاء',
        'المدة',
        'المسلِّم',
        'المستلِم',
        'العهدة المسلمة',
        'تم رفع بلاغ',
        'مسجل بواسطة',
      ],
      filtered.map((h) => [
        h.dateKey,
        h.timeStr,
        h.gate,
        h.shift,
        GATE_CONDITION_LABELS[h.gateCondition],
        h.statusDetails,
        h.durationNote || '',
        h.status === 'ended' ? 'منتهي' : 'مستمر',
        h.endTime ? `${h.endDateKey || h.dateKey} ${h.endTime}` : '',
        formatDurationAr(getHandoverDurationHours(h)),
        h.handedOverBy,
        h.receivedBy,
        h.custodyItems || '',
        h.reportedIncidentId ? 'نعم' : 'لا',
        h.recordedByName,
      ]),
    );
  };

  return (
    <div className="space-y-5">
      {/* Compact Stats Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="glass-panel rounded-2xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400">تسليم واستلام اليوم</div>
            <div className="text-2xl font-black font-mono tabular-nums text-white mt-0.5">
              {stats.todayCount}
            </div>
          </div>
          <ArrowLeftRight className="w-6 h-6 text-teal-400" />
        </div>
        <div className="glass-panel rounded-2xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400">حالات مستمرة (لم تنتهِ)</div>
            <div className="text-2xl font-black font-mono tabular-nums text-sky-400 mt-0.5">
              {stats.activeCount}
            </div>
          </div>
          <Clock className="w-6 h-6 text-sky-400" />
        </div>
        <div className="glass-panel rounded-2xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400">حالات سليمة وهادئة</div>
            <div className="text-2xl font-black font-mono tabular-nums text-emerald-400 mt-0.5">
              {stats.normalCount}
            </div>
          </div>
          <CheckCircle2 className="w-6 h-6 text-emerald-400" />
        </div>
        <div className="glass-panel rounded-2xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400">ملاحظات أو أعطال</div>
            <div
              className={`text-2xl font-black font-mono tabular-nums mt-0.5 ${
                stats.attentionCount > 0 ? 'text-amber-300' : 'text-slate-300'
              }`}
            >
              {stats.attentionCount}
            </div>
          </div>
          <ShieldAlert
            className={`w-6 h-6 ${stats.attentionCount > 0 ? 'text-amber-300' : 'text-slate-500'}`}
          />
        </div>
      </div>

      {/* Shift Custody & Cash/Items Received During Gate Duty */}
      {focusMode !== 'keys_only' && (
        <GateCustodiesSection
          todayKey={todayKey}
          nowTimeStr={nowTimeStr}
          settings={settings}
          operator={operator}
          isAdmin={isAdmin}
          canEditTime={canEditTime}
          custodies={custodies}
          onAddCustody={onAddCustody}
          onDeliverCustody={onDeliverCustody}
          onUpdateCustody={onUpdateCustody}
          onDeleteCustody={onDeleteCustody}
        />
      )}

      {/* Key Custody merged into Gate Status (الأحوال) */}
      {focusMode !== 'handover_only' && (
        <GateKeysSection
          nowTimeStr={nowTimeStr}
          settings={settings}
          operator={operator}
          isAdmin={isAdmin}
          keys={keys}
          keyLogs={keyLogs}
          onAddKey={onAddKey}
          onCheckoutKey={onCheckoutKey}
          onReturnKey={onReturnKey}
          onDeleteKey={onDeleteKey}
        />
      )}

      {/* Add Gate Status & Shift Handover Form */}
      {focusMode !== 'keys_only' && (
      <>
      <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-white">
              تسجيل أحوال البوابة وتسليم واستلام الوردية
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              يوثق حالة البوابة وطول المدة والملاحظات والعهدة بين المسلِّم والمستلِم
            </p>
          </div>
          {!canEditTime && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-300 bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-1.5 font-mono tabular-nums">
              <Lock className="w-3.5 h-3.5 text-teal-400" />
              <span>التوقيت التلقائي: {nowTimeStr}</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">البوابة *</label>
            <select
              value={gate}
              onChange={(e) => setGate(e.target.value)}
              className="w-full bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
            >
              {settings.gates.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">الوردية *</label>
            <select
              value={shift}
              onChange={(e) => setShift(e.target.value)}
              className="w-full bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
            >
              {settings.shifts.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">اسم المسلِّم *</label>
            <input
              type="text"
              required
              list="security-personnel-list"
              maxLength={120}
              value={handedOverBy}
              onChange={(e) => setHandedOverBy(e.target.value)}
              placeholder="الضابط المسلِّم للوردية"
              className="w-full bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">اسم المستلِم *</label>
            <input
              type="text"
              required
              list="security-personnel-list"
              maxLength={120}
              value={receivedBy}
              onChange={(e) => setReceivedBy(e.target.value)}
              placeholder="الضابط المستلِم للوردية"
              className="w-full bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
            />
          </div>
          <datalist id="security-personnel-list">
            {ALL_SECURITY_PERSONNEL.map((p) => (
              <option key={p.username} value={p.fullName}>
                {p.unitLabel}
              </option>
            ))}
          </datalist>
        </div>

        {/* Quick pick chips for Company Security & Police Service (live on-duty indicator) */}
        <div className="space-y-1.5 bg-slate-950/45 border border-slate-800/80 rounded-xl p-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold text-amber-300 ml-1">أمن الشركة:</span>
            {COMPANY_SECURITY_LIST.map((p) => {
              const onDuty = findOnDutyShiftForPerson(p.fullName, securityShifts);
              return (
                <button
                  key={p.username}
                  type="button"
                  onClick={() => setReceivedBy(p.fullName)}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition cursor-pointer inline-flex items-center gap-1 ${
                    receivedBy === p.fullName
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : onDuty
                        ? 'bg-emerald-950/50 text-emerald-200 border-emerald-500/45 hover:border-emerald-400'
                        : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-amber-400/60'
                  }`}
                  title={
                    onDuty
                      ? `في الخدمة الآن · ${onDuty.postOrGate} (من ${onDuty.startTime})`
                      : 'تعيين كاسم المستلِم'
                  }
                >
                  {onDuty && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  )}
                  <span>{p.fullName}</span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold text-indigo-300 ml-1">خدمة الشرطة:</span>
            {POLICE_SERVICE_LIST.map((p) => {
              const onDuty = findOnDutyShiftForPerson(p.fullName, securityShifts);
              return (
                <button
                  key={p.username}
                  type="button"
                  onClick={() => setReceivedBy(p.fullName)}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition cursor-pointer inline-flex items-center gap-1 ${
                    receivedBy === p.fullName
                      ? 'bg-indigo-400 text-slate-950 border-indigo-300'
                      : onDuty
                        ? 'bg-emerald-950/50 text-emerald-200 border-emerald-500/45 hover:border-emerald-400'
                        : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-indigo-400/60'
                  }`}
                  title={
                    onDuty
                      ? `في الخدمة الآن · ${onDuty.postOrGate} (من ${onDuty.startTime})`
                      : 'تعيين كاسم المستلِم'
                  }
                >
                  {onDuty && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  )}
                  <span>{p.fullName}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Gate condition radio buttons */}
        <div className="space-y-1.5">
          <label className="block text-[11px] font-semibold text-slate-400">حالة البوابة الآن *</label>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                {
                  id: 'normal',
                  label: 'سليمة وهادئة',
                  icon: CheckCircle2,
                  activeClass: 'bg-emerald-500/20 border-emerald-400 text-emerald-300',
                },
                {
                  id: 'warning',
                  label: 'تحتاج متابعة',
                  icon: AlertTriangle,
                  activeClass: 'bg-amber-500/20 border-amber-400 text-amber-300',
                },
                {
                  id: 'issue',
                  label: 'عطل / مشكلة',
                  icon: ShieldAlert,
                  activeClass: 'bg-red-500/20 border-red-400 text-red-300',
                },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = gateCondition === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setGateCondition(opt.id)}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    active
                      ? opt.activeClass
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick condition chips */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold text-slate-400">
            إضافة سريعة لأحوال البوابة (اضغط للإدراج):
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CONDITION_PRESETS.map((phrase) => (
              <button
                key={phrase}
                type="button"
                onClick={() => appendPreset(phrase)}
                className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-300 hover:text-teal-300 text-[11px] font-semibold transition cursor-pointer"
              >
                + {phrase}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">
              أحوال البوابة والملاحظات *
            </label>
            <textarea
              required
              rows={2}
              maxLength={800}
              value={statusDetails}
              onChange={(e) => setStatusDetails(e.target.value)}
              placeholder="مثال: البوابة سليمة ومغلقة، الإضاءة والكاميرات تعمل، لا توجد ملاحظات خلال الوردية..."
              className="w-full bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none resize-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">
              أحوال طول المدة / ملاحظة متابعة (اختياري)
            </label>
            <textarea
              rows={2}
              maxLength={400}
              value={durationNote}
              onChange={(e) => setDurationNote(e.target.value)}
              placeholder="مثال: استمر الهدوء، أو أعمال صيانة متوقعة لمدة ساعتين..."
              className="w-full bg-slate-950/90 border border-slate-700 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none resize-none"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <input
            type="text"
            maxLength={300}
            value={custodyItems}
            onChange={(e) => setCustodyItems(e.target.value)}
            placeholder="العهدة المسلمة (اختياري: جهاز لاسلكي، مفاتيح، كشاف، سجل الزوار...)"
            className="flex-1 bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
          />
          {canEditTime && (
            <div className="flex items-center gap-2 bg-slate-950/90 border border-amber-500/50 rounded-xl px-3 py-2">
              <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <input
                type="time"
                value={manualTime}
                onChange={(e) => setManualTime(e.target.value)}
                title="وقت التسليم اليدوي (للمشرف وغرفة التحكم فقط — اتركه فارغاً للتوقيت الحالي)"
                className="bg-transparent text-xs font-mono text-white outline-none"
              />
            </div>
          )}
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-60 text-slate-950 font-extrabold text-xs transition flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? 'جاري التسجيل...' : 'حفظ في سجل التسليم والتسلم'}</span>
          </button>
        </div>
      </form>

      {/* Handover Log Table */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-white">سجل التسليم والتسلم وأحوال البوابات</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              إجمالي السجلات المعروضة: {filtered.length}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث بالاسم أو البوابة..."
                className="bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl pr-8 pl-3 py-1.5 text-xs text-white outline-none w-44"
              />
            </div>
            <select
              value={gateFilter}
              onChange={(e) => setGateFilter(e.target.value)}
              className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white outline-none"
            >
              <option value="all">كل البوابات</option>
              {settings.gates.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            <select
              value={conditionFilter}
              onChange={(e) => setConditionFilter(e.target.value as 'all' | GateCondition)}
              className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white outline-none"
            >
              <option value="all">كل الحالات</option>
              <option value="normal">سليمة وهادئة</option>
              <option value="warning">تحتاج متابعة</option>
              <option value="issue">عطل / مشكلة</option>
            </select>
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-teal-300 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-slate-400 text-xs space-y-2">
            <ArrowLeftRight className="w-8 h-8 text-slate-600 mx-auto" />
            <p>لا توجد سجلات تسليم واستلام مطابقة حتى الآن.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800/80">
                <tr>
                  <th className="py-3 px-4 font-semibold">البداية والمدة</th>
                  <th className="py-3 px-3 font-semibold">البوابة والوردية</th>
                  <th className="py-3 px-3 font-semibold">الحالة</th>
                  <th className="py-3 px-3 font-semibold">أحوال البوابة وطول المدة</th>
                  <th className="py-3 px-3 font-semibold">المسلِّم / المستلِم</th>
                  <th className="py-3 px-3 font-semibold">العهدة</th>
                  <th className="py-3 px-4 font-semibold text-left">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filtered.map((h) => {
                  const isEnded = h.status === 'ended';
                  const durStr = formatDurationAr(getHandoverDurationHours(h));
                  return (
                    <tr
                      key={h.id}
                      className={
                        h.gateCondition === 'issue'
                          ? 'bg-red-950/15 hover:bg-red-950/25'
                          : h.gateCondition === 'warning'
                            ? 'bg-amber-950/10 hover:bg-amber-950/20'
                            : 'hover:bg-slate-800/35'
                      }
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono tabular-nums text-slate-200">
                          {h.dateKey} · {h.timeStr}
                        </div>
                        {isEnded ? (
                          <div className="text-[11px] font-bold text-emerald-400 mt-0.5 tabular-nums">
                            منتهي ({h.endTime || '—'}) · المدة: {durStr}
                          </div>
                        ) : (
                          <div className="text-[11px] font-bold text-sky-300 mt-0.5 tabular-nums">
                            مستمر منذ {durStr}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-bold text-slate-100">{h.gate}</div>
                        <div className="text-[11px] text-slate-400">{h.shift}</div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`font-bold ${
                            h.gateCondition === 'issue'
                              ? 'text-red-400'
                              : h.gateCondition === 'warning'
                                ? 'text-amber-300'
                                : 'text-emerald-400'
                          }`}
                        >
                          {GATE_CONDITION_LABELS[h.gateCondition]}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-200 max-w-xs leading-relaxed space-y-1">
                        <div>{h.statusDetails}</div>
                        {h.durationNote && (
                          <div className="text-[11px] text-sky-300/95 bg-sky-500/10 border border-sky-500/20 rounded-lg px-2 py-1">
                            أحوال طول المدة: {h.durationNote}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="text-slate-300">
                          <span className="text-slate-500">سلّم: </span>
                          <strong className="text-white">{h.handedOverBy}</strong>
                        </div>
                        <div className="text-slate-300 mt-0.5">
                          <span className="text-slate-500">استلم: </span>
                          <strong className="text-teal-300">{h.receivedBy}</strong>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-400 max-w-[160px]">
                        {h.custodyItems || '—'}
                      </td>
                      <td className="py-3 px-4 text-left whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {!isEnded && (
                            <>
                              <button
                                type="button"
                                onClick={() => openDurationNoteModal(h)}
                                className="p-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/30 text-sky-300 cursor-pointer"
                                title="إضافة أو تحديث أحوال طول المدة"
                              >
                                <MessageSquarePlus className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEndModal(h)}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                                title="تسجيل انتهاء الحالة / الوردية"
                              >
                                <SquareCheck className="w-3.5 h-3.5" />
                                <span>انتهاء</span>
                              </button>
                            </>
                          )}

                          {h.reportedIncidentId ? (
                            <span className="text-[11px] font-bold text-amber-300/90 px-2 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25">
                              تم رفع بلاغ
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openReportModal(h)}
                              className="px-2.5 py-1.5 rounded-lg bg-red-600/25 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/35 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition"
                              title="تحويل إلى بلاغ رسمي في سجل البلاغات"
                            >
                              <ShieldAlert className="w-3.5 h-3.5" />
                              <span>بلاغ</span>
                            </button>
                          )}

                          {canEditTime && (
                            <button
                              type="button"
                              onClick={() => openEditModal(h)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-sky-300 hover:bg-sky-500/10 cursor-pointer"
                              title="تعديل الوقت وأحوال البوابة (المشرف وغرفة التحكم)"
                            >
                              <Clock className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => onDeleteHandover(h)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                              title="حذف السجل"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      </>
      )}

      {/* End Handover Modal */}
      {endingTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => !savingEnd && setEndingTarget(null)}
        >
          <form
            onSubmit={handleEndSubmit}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-2xl p-6 max-w-md w-full space-y-4 border border-emerald-400/35"
          >
            <div className="flex items-start justify-between gap-2 border-b border-slate-800/80 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-white">تسجيل انتهاء أحوال البوابة</h3>
                <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                  {endingTarget.gate} · بدأ: {endingTarget.timeStr} · المدة حتى الآن:{' '}
                  <strong className="text-emerald-300">
                    {formatDurationAr(getHandoverDurationHours(endingTarget))}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                disabled={savingEnd}
                onClick={() => setEndingTarget(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {canEditTime ? (
              <div>
                <label className="block text-[11px] font-semibold text-sky-300 mb-1">
                  وقت الانتهاء (للمشرف وغرفة التحكم)
                </label>
                <input
                  type="time"
                  required
                  value={endTimeInput}
                  onChange={(e) => setEndTimeInput(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-400 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
                />
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-slate-300 bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2 font-mono tabular-nums">
                <Lock className="w-3.5 h-3.5 text-emerald-400" />
                <span>وقت الانتهاء التلقائي: {nowTimeStr}</span>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                أحوال طول المدة / ملاحظة عند الانتهاء (اختياري)
              </label>
              <textarea
                rows={3}
                maxLength={400}
                value={endNote}
                onChange={(e) => setEndNote(e.target.value)}
                placeholder="مثال: استمرت الحالة بهدوء وتم الإغلاق بنجاح..."
                className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-400 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={savingEnd}
                onClick={() => setEndingTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={savingEnd}
                className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                {savingEnd ? 'جاري الحفظ...' : 'تأكيد الانتهاء'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Duration Note Update Modal */}
      {noteTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => !savingNote && setNoteTarget(null)}
        >
          <form
            onSubmit={handleNoteSubmit}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-2xl p-6 max-w-md w-full space-y-4 border border-sky-400/35"
          >
            <div className="flex items-start justify-between gap-2 border-b border-slate-800/80 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-white">تحديث أحوال طول المدة</h3>
                <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                  {noteTarget.gate} · مستمر منذ {formatDurationAr(getHandoverDurationHours(noteTarget))}
                </p>
              </div>
              <button
                type="button"
                disabled={savingNote}
                onClick={() => setNoteTarget(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                أحوال البوابة أثناء طول المدة
              </label>
              <textarea
                autoFocus
                rows={3}
                maxLength={400}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="اكتب أي مستجدات أو متابعة خلال الفترة الحالية..."
                className="w-full bg-slate-950 border border-slate-700 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={savingNote}
                onClick={() => setNoteTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={savingNote}
                className="px-5 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 disabled:opacity-60 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                {savingNote ? 'جاري الحفظ...' : 'حفظ المتابعة'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Escalate to Incident Report Modal (زرار بلاغ) */}
      {reportTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => !savingReport && setReportTarget(null)}
        >
          <form
            onSubmit={handleReportSubmit}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-2xl p-6 max-w-md w-full space-y-4 border border-red-500/40"
          >
            <div className="flex items-start justify-between gap-2 border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2 text-red-400">
                <ShieldAlert className="w-5 h-5 shrink-0" />
                <div>
                  <h3 className="text-sm font-extrabold text-white">رفع بلاغ من أحوال البوابة</h3>
                  <p className="text-[11px] text-slate-400">
                    سيُحفظ تلقائياً في سجل البلاغات والحوادث ويظهر في لوحة القيادة
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={savingReport}
                onClick={() => setReportTarget(null)}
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
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 focus:border-red-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">درجة الأهمية</label>
              <select
                value={reportSeverity}
                onChange={(e) => setReportSeverity(e.target.value as IncidentSeverity)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
              >
                <option value="low">منخفضة</option>
                <option value="medium">متوسطة</option>
                <option value="high">عاجلة</option>
                <option value="critical">قصوى</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">تفاصيل البلاغ *</label>
              <textarea
                required
                rows={3}
                maxLength={800}
                value={reportDesc}
                onChange={(e) => setReportDesc(e.target.value)}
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
                value={reportAction}
                onChange={(e) => setReportAction(e.target.value)}
                placeholder="مثال: تم إبلاغ غرفة التحكم والصيانة..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
            </div>

            <IncidentPhotoPicker
              files={reportPhotos}
              onChange={setReportPhotos}
              uploading={savingReport && reportPhotos.length > 0}
              disabled={savingReport}
            />

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={savingReport}
                onClick={() => setReportTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={savingReport}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-60 text-white text-xs font-extrabold cursor-pointer"
              >
                {savingReport ? 'جاري الرفع...' : 'تأكيد وإرسال البلاغ'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Modal (Supervisor & Control Room only) */}
      {editing && canEditTime && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => !savingEdit && setEditing(null)}
        >
          <form
            onSubmit={handleEditSubmit}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-2xl p-6 max-w-md w-full space-y-4 border border-sky-400/35"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-white">تعديل سجل التسليم والتسلم</h3>
                <p className="text-[11px] text-slate-400">
                  {editing.gate} · {editing.dateKey}
                </p>
              </div>
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => setEditing(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-sky-300 mb-1">
                  وقت البداية *
                </label>
                <input
                  type="time"
                  required
                  value={editTime}
                  onChange={(e) => setEditTime(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-sky-400 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-sky-300 mb-1">
                  وقت الانتهاء (إن وُجد)
                </label>
                <input
                  type="time"
                  value={editEndTime}
                  onChange={(e) => setEditEndTime(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-sky-400 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                حالة البوابة
              </label>
              <select
                value={editCondition}
                onChange={(e) => setEditCondition(e.target.value as GateCondition)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
              >
                <option value="normal">سليمة وهادئة</option>
                <option value="warning">تحتاج متابعة</option>
                <option value="issue">عطل / مشكلة</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">المسلِّم *</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={editHandedOverBy}
                  onChange={(e) => setEditHandedOverBy(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">المستلِم *</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={editReceivedBy}
                  onChange={(e) => setEditReceivedBy(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                أحوال البوابة والملاحظات *
              </label>
              <textarea
                required
                rows={2}
                maxLength={800}
                value={editDetails}
                onChange={(e) => setEditDetails(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 focus:border-sky-400 rounded-xl px-3 py-2 text-xs text-white outline-none resize-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                أحوال طول المدة
              </label>
              <textarea
                rows={2}
                maxLength={400}
                value={editDurationNote}
                onChange={(e) => setEditDurationNote(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 focus:border-sky-400 rounded-xl px-3 py-2 text-xs text-white outline-none resize-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                العهدة المسلمة
              </label>
              <input
                type="text"
                maxLength={300}
                value={editCustody}
                onChange={(e) => setEditCustody(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-5 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 disabled:opacity-60 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                {savingEdit ? 'جاري الحفظ...' : 'حفظ التعديلات'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
