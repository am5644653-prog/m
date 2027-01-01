import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  KeyRound,
  LogIn,
  LogOut,
  MapPin,
  Pencil,
  Plus,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type {
  ActiveOperator,
  CampusSettings,
  SecurityKey,
  SecurityServiceUnit,
  SecurityShift,
} from '../types';
import {
  SECURITY_SHIFT_STATUS_LABELS,
  SECURITY_UNIT_LABELS,
} from '../types';
import {
  ALL_SECURITY_PERSONNEL,
  COMPANY_SECURITY_LIST,
  POLICE_SERVICE_LIST,
  type SecurityMemberEntry,
} from '../lib/defaultSecurity';
import {
  computeDurationHours,
  downloadCsv,
  formatDurationAr,
} from '../lib/time';
import { normalizeArabicName } from '../lib/defaultWorkers';
import { findKeysHeldByPerson } from '../lib/smartLinks';

export interface SecurityShiftPayload {
  unit: SecurityServiceUnit;
  personName: string;
  postOrGate: string;
  shiftLabel: string;
  dateKey: string;
  startTime: string;
  endDateKey: string;
  endTime: string;
  durationMinutes: number;
  status: 'on_duty' | 'completed';
  notes: string;
}

interface SecurityServiceTabProps {
  todayKey: string;
  nowTimeStr: string;
  settings: CampusSettings;
  operator: ActiveOperator;
  isAdmin: boolean;
  canEdit: boolean;
  shifts: SecurityShift[];
  keys?: SecurityKey[];
  onAddShift: (payload: SecurityShiftPayload) => Promise<void>;
  onEndShift: (
    shift: SecurityShift,
    payload: {
      endDateKey: string;
      endTime: string;
      durationMinutes: number;
      notes: string;
    },
  ) => Promise<void>;
  onUpdateShift: (
    shift: SecurityShift,
    payload: {
      personName?: string;
      postOrGate: string;
      shiftLabel: string;
      startTime: string;
      endDateKey: string;
      endTime: string;
      durationMinutes: number;
      status: 'on_duty' | 'completed';
      notes: string;
    },
  ) => Promise<void>;
  onDeleteShift: (shift: SecurityShift) => void;
  companySecurityNames?: Record<string, string>;
  onRenameCompanyMember?: (username: string, newName: string) => Promise<void>;
  onSyncToSheets?: () => void;
  sheetsConnected?: boolean;
  sheetsSyncing?: boolean;
}

type SubTab = 'roster' | 'log';
type UnitFilter = 'all' | SecurityServiceUnit | 'on_duty';

const DEFAULT_POSTS = [
  'البوابة الرئيسية',
  'بوابة العمال',
  'بوابة 2',
  'داخل المدرسة',
  'نقطة الشرطة',
  'دورية / جولة',
];

function nextDayKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map((n) => parseInt(n, 10));
  if (!y || !m || !d) return dateKey;
  const dt = new Date(Date.UTC(y, m - 1, d + 1));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function calcShiftMinutes(
  dateKey: string,
  startTime: string,
  endDateKey: string,
  endTime: string,
): { minutes: number; resolvedEndDateKey: string; crossedMidnight: boolean } {
  if (!dateKey || startTime.length !== 5 || endTime.length !== 5) {
    return { minutes: 0, resolvedEndDateKey: endDateKey || '', crossedMidnight: false };
  }
  let resolvedEnd = endDateKey && endDateKey.length === 10 ? endDateKey : dateKey;
  let crossedMidnight = false;
  if (resolvedEnd === dateKey && endTime < startTime) {
    resolvedEnd = nextDayKey(dateKey);
    crossedMidnight = true;
  }
  const hours = computeDurationHours(
    dateKey,
    startTime,
    { dateKey: resolvedEnd, timeStr: endTime },
    endTime,
    resolvedEnd,
  );
  const mins = Math.max(0, Math.min(2880, Math.round(hours * 60)));
  return { minutes: mins, resolvedEndDateKey: resolvedEnd, crossedMidnight };
}

function matchesPerson(a: string, b: string): boolean {
  return normalizeArabicName(a.toLowerCase()) === normalizeArabicName(b.toLowerCase());
}

export function SecurityServiceTab({
  todayKey,
  nowTimeStr,
  settings,
  operator,
  isAdmin,
  canEdit,
  shifts,
  keys = [],
  onAddShift,
  onEndShift,
  onUpdateShift,
  onDeleteShift,
  companySecurityNames,
  onRenameCompanyMember,
  onSyncToSheets,
  sheetsConnected = false,
  sheetsSyncing = false,
}: SecurityServiceTabProps) {
  const [subTab, setSubTab] = useState<SubTab>('roster');
  const [unitFilter, setUnitFilter] = useState<UnitFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [logDateFilter, setLogDateFilter] = useState('');
  const [logUnitFilter, setLogUnitFilter] = useState<'all' | SecurityServiceUnit | 'on_duty'>('all');

  // Entry form state (used both in inline log tab & quick-start modal)
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [mode, setMode] = useState<'on_duty' | 'completed'>('on_duty');
  const [unit, setUnit] = useState<SecurityServiceUnit>('company_security');
  const [personName, setPersonName] = useState('');
  const [postOrGate, setPostOrGate] = useState(settings.gates[0] || 'البوابة الرئيسية');
  const [shiftLabel, setShiftLabel] = useState(settings.shifts[0] || '');
  const [dateKey, setDateKey] = useState(todayKey);
  const [startTime, setStartTime] = useState(nowTimeStr);
  const [endDateKey, setEndDateKey] = useState(todayKey);
  const [endTime, setEndTime] = useState('');
  const [notes, setNotes] = useState('');

  // End shift modal
  const [endingShift, setEndingShift] = useState<SecurityShift | null>(null);
  const [endModalDate, setEndModalDate] = useState(todayKey);
  const [endModalTime, setEndModalTime] = useState(nowTimeStr);
  const [endModalNotes, setEndModalNotes] = useState('');
  const [endingBusy, setEndingBusy] = useState(false);

  // Edit shift modal
  const [editingShift, setEditingShift] = useState<SecurityShift | null>(null);
  const [editPersonName, setEditPersonName] = useState('');
  const [editPost, setEditPost] = useState('');
  const [editShiftLabel, setEditShiftLabel] = useState('');
  const [editStartTime, setEditStartTime] = useState('');
  const [editEndDate, setEditEndDate] = useState('');
  const [editEndTime, setEditEndTime] = useState('');
  const [editStatus, setEditStatus] = useState<'on_duty' | 'completed'>('on_duty');
  const [editNotes, setEditNotes] = useState('');
  const [editBusy, setEditBusy] = useState(false);

  // Quick Police registration (name + start time + start shift button)
  const [quickPoliceName, setQuickPoliceName] = useState('');
  const [quickPoliceTime, setQuickPoliceTime] = useState(nowTimeStr);
  const [quickPoliceBusy, setQuickPoliceBusy] = useState(false);

  // Edit Company Security member name modal
  const [renamingMember, setRenamingMember] = useState<SecurityMemberEntry | null>(null);
  const [renameInput, setRenameInput] = useState('');
  const [renameBusy, setRenameBusy] = useState(false);

  const companyMembers = useMemo(
    () =>
      COMPANY_SECURITY_LIST.map((m) => {
        const custom = companySecurityNames?.[m.username]?.trim();
        return custom ? { ...m, fullName: custom } : m;
      }),
    [companySecurityNames],
  );

  const postSuggestions = useMemo(() => {
    const set = new Set<string>([...settings.gates, ...DEFAULT_POSTS]);
    return Array.from(set).filter(Boolean);
  }, [settings.gates]);

  const activeShifts = useMemo(
    () => shifts.filter((s) => s.status === 'on_duty'),
    [shifts],
  );

  const stats = useMemo(() => {
    const companyOnDuty = activeShifts.filter((s) => s.unit === 'company_security').length;
    const policeOnDuty = activeShifts.filter((s) => s.unit === 'police_service').length;
    const todayShifts = shifts.filter((s) => s.dateKey === todayKey);
    const todayTotalMins = todayShifts.reduce((acc, s) => {
      if (s.status === 'completed') return acc + (s.durationMinutes || 0);
      const hrs = computeDurationHours(s.dateKey, s.startTime, {
        dateKey: todayKey,
        timeStr: nowTimeStr,
      });
      return acc + Math.max(0, Math.round(hrs * 60));
    }, 0);
    return {
      totalOnDuty: activeShifts.length,
      companyOnDuty,
      policeOnDuty,
      todayCount: todayShifts.length,
      todayHoursLabel: formatDurationAr(todayTotalMins / 60),
    };
  }, [activeShifts, shifts, todayKey, nowTimeStr]);

  const getMemberStatus = (member: SecurityMemberEntry) => {
    const active = activeShifts.find(
      (s) => s.unit === member.unit && matchesPerson(s.personName, member.fullName),
    ) || null;
    const last =
      active ||
      shifts.find(
        (s) => s.unit === member.unit && matchesPerson(s.personName, member.fullName),
      ) ||
      null;
    const todayCount = shifts.filter(
      (s) =>
        s.dateKey === todayKey &&
        s.unit === member.unit &&
        matchesPerson(s.personName, member.fullName),
    ).length;
    const todayMins = shifts
      .filter(
        (s) =>
          s.dateKey === todayKey &&
          s.unit === member.unit &&
          matchesPerson(s.personName, member.fullName),
      )
      .reduce((acc, s) => {
        if (s.status === 'completed') return acc + (s.durationMinutes || 0);
        const hrs = computeDurationHours(s.dateKey, s.startTime, {
          dateKey: todayKey,
          timeStr: nowTimeStr,
        });
        return acc + Math.max(0, Math.round(hrs * 60));
      }, 0);
    return { member, active, last, todayCount, todayMins };
  };

  const qNorm = normalizeArabicName(searchQuery.trim().toLowerCase());

  const companyStates = useMemo(() => {
    if (unitFilter === 'police_service') return [];
    return companyMembers.map(getMemberStatus).filter((item) => {
      if (unitFilter === 'on_duty' && !item.active) return false;
      if (!qNorm) return true;
      return normalizeArabicName(
        `${item.member.fullName} ${item.active?.postOrGate || ''} ${item.last?.notes || ''}`.toLowerCase(),
      ).includes(qNorm);
    });
  }, [companyMembers, shifts, activeShifts, todayKey, nowTimeStr, unitFilter, qNorm]);

  const activePoliceShifts = useMemo(() => {
    if (unitFilter === 'company_security') return [];
    return activeShifts.filter((s) => {
      if (s.unit !== 'police_service') return false;
      if (!qNorm) return true;
      return normalizeArabicName(
        `${s.personName} ${s.postOrGate} ${s.notes}`.toLowerCase(),
      ).includes(qNorm);
    });
  }, [activeShifts, unitFilter, qNorm]);

  const filteredLogs = useMemo(() => {
    return shifts.filter((s) => {
      if (logUnitFilter === 'on_duty' && s.status !== 'on_duty') return false;
      if (
        (logUnitFilter === 'company_security' || logUnitFilter === 'police_service') &&
        s.unit !== logUnitFilter
      ) {
        return false;
      }
      if (logDateFilter && s.dateKey !== logDateFilter) return false;
      if (!qNorm) return true;
      return normalizeArabicName(
        `${s.personName} ${s.postOrGate} ${s.shiftLabel} ${s.notes} ${SECURITY_UNIT_LABELS[s.unit]}`.toLowerCase(),
      ).includes(qNorm);
    });
  }, [shifts, logUnitFilter, logDateFilter, qNorm]);

  const previewDuration = useMemo(() => {
    if (mode !== 'completed' || !endTime) return null;
    return calcShiftMinutes(dateKey, startTime, endDateKey, endTime);
  }, [mode, dateKey, startTime, endDateKey, endTime]);

  const openQuickModal = (
    member?: SecurityMemberEntry,
    defaultMode: 'on_duty' | 'completed' = 'on_duty',
  ) => {
    setMode(defaultMode);
    setUnit(member?.unit || 'company_security');
    setPersonName(member?.fullName || '');
    setPostOrGate(
      member?.unit === 'police_service'
        ? 'نقطة الشرطة'
        : operator.gate || settings.gates[0] || 'البوابة الرئيسية',
    );
    setShiftLabel(operator.shift || settings.shifts[0] || '');
    setDateKey(todayKey);
    setStartTime(nowTimeStr);
    setEndDateKey(todayKey);
    setEndTime(defaultMode === 'completed' ? nowTimeStr : '');
    setNotes('');
    setModalOpen(true);
  };

  const handleSubmitShift = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = personName.trim();
    const cleanPost =
      postOrGate.trim() ||
      (unit === 'police_service' ? 'نقطة الشرطة' : settings.gates[0] || 'البوابة الرئيسية');
    if (!cleanName || startTime.length !== 5) return;

    const isCompleted = mode === 'completed' && endTime.length === 5;
    let resolvedEndDate = '';
    let resolvedEndTime = '';
    let durationMinutes = 0;

    if (isCompleted) {
      const calc = calcShiftMinutes(dateKey, startTime, endDateKey, endTime);
      resolvedEndDate = calc.resolvedEndDateKey;
      resolvedEndTime = endTime;
      durationMinutes = calc.minutes;
    }

    setSaving(true);
    try {
      await onAddShift({
        unit,
        personName: cleanName,
        postOrGate: cleanPost,
        shiftLabel: shiftLabel.trim(),
        dateKey,
        startTime,
        endDateKey: resolvedEndDate,
        endTime: resolvedEndTime,
        durationMinutes,
        status: isCompleted ? 'completed' : 'on_duty',
        notes: notes.trim(),
      });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleQuickPoliceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = quickPoliceName.trim();
    if (cleanName.length < 2) return;
    const startTimeVal = /^\d{2}:\d{2}$/.test(quickPoliceTime) ? quickPoliceTime : nowTimeStr;
    setQuickPoliceBusy(true);
    try {
      await onAddShift({
        unit: 'police_service',
        personName: cleanName,
        postOrGate: 'نقطة الشرطة',
        shiftLabel: '',
        dateKey: todayKey,
        startTime: startTimeVal,
        endDateKey: '',
        endTime: '',
        durationMinutes: 0,
        status: 'on_duty',
        notes: '',
      });
      setQuickPoliceName('');
      setQuickPoliceTime(nowTimeStr);
    } finally {
      setQuickPoliceBusy(false);
    }
  };

  const openRenameMemberModal = (member: SecurityMemberEntry) => {
    setRenamingMember(member);
    setRenameInput(member.fullName);
  };

  const handleConfirmRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renamingMember || !onRenameCompanyMember) return;
    const clean = renameInput.trim();
    if (clean.length < 2) return;
    setRenameBusy(true);
    try {
      await onRenameCompanyMember(renamingMember.username, clean);
      setRenamingMember(null);
    } finally {
      setRenameBusy(false);
    }
  };

  const openEndShiftModal = (shift: SecurityShift) => {
    setEndingShift(shift);
    setEndModalDate(todayKey);
    setEndModalTime(nowTimeStr);
    setEndModalNotes(shift.notes || '');
  };

  const handleConfirmEndShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!endingShift || endModalTime.length !== 5) return;
    const calc = calcShiftMinutes(
      endingShift.dateKey,
      endingShift.startTime,
      endModalDate,
      endModalTime,
    );
    setEndingBusy(true);
    try {
      await onEndShift(endingShift, {
        endDateKey: calc.resolvedEndDateKey,
        endTime: endModalTime,
        durationMinutes: calc.minutes,
        notes: endModalNotes.trim(),
      });
      setEndingShift(null);
    } finally {
      setEndingBusy(false);
    }
  };

  const openEditModal = (shift: SecurityShift) => {
    setEditingShift(shift);
    setEditPersonName(shift.personName);
    setEditPost(shift.postOrGate);
    setEditShiftLabel(shift.shiftLabel);
    setEditStartTime(shift.startTime);
    setEditEndDate(shift.endDateKey || shift.dateKey);
    setEditEndTime(shift.endTime || '');
    setEditStatus(shift.status);
    setEditNotes(shift.notes || '');
  };

  const handleConfirmEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingShift) return;
    const isCompleted = editStatus === 'completed' && editEndTime.length === 5;
    let resolvedEndDate = '';
    let resolvedEndTime = '';
    let durationMinutes = 0;
    if (isCompleted) {
      const calc = calcShiftMinutes(
        editingShift.dateKey,
        editStartTime,
        editEndDate,
        editEndTime,
      );
      resolvedEndDate = calc.resolvedEndDateKey;
      resolvedEndTime = editEndTime;
      durationMinutes = calc.minutes;
    }
    setEditBusy(true);
    try {
      await onUpdateShift(editingShift, {
        personName: editPersonName.trim() || editingShift.personName,
        postOrGate: editPost.trim() || editingShift.postOrGate,
        shiftLabel: editShiftLabel.trim(),
        startTime: editStartTime,
        endDateKey: resolvedEndDate,
        endTime: resolvedEndTime,
        durationMinutes,
        status: isCompleted ? 'completed' : 'on_duty',
        notes: editNotes.trim(),
      });
      setEditingShift(null);
    } finally {
      setEditBusy(false);
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      `security-police-shifts-${logDateFilter || todayKey}.csv`,
      [
        'التاريخ',
        'الجهة',
        'الاسم',
        'نقطة الخدمة',
        'الوردية',
        'وقت البدء',
        'تاريخ الانتهاء',
        'وقت الانتهاء',
        'المدة',
        'الحالة',
        'ملاحظات',
        'مسجل بواسطة',
      ],
      filteredLogs.map((s) => {
        const mins =
          s.status === 'completed'
            ? s.durationMinutes
            : Math.max(
                0,
                Math.round(
                  computeDurationHours(s.dateKey, s.startTime, {
                    dateKey: todayKey,
                    timeStr: nowTimeStr,
                  }) * 60,
                ),
              );
        return [
          s.dateKey,
          SECURITY_UNIT_LABELS[s.unit],
          s.personName,
          s.postOrGate,
          s.shiftLabel,
          s.startTime,
          s.endDateKey || '',
          s.endTime || '',
          formatDurationAr(mins / 60),
          SECURITY_SHIFT_STATUS_LABELS[s.status],
          s.notes,
          s.recordedByName,
        ];
      }),
    );
  };

  const renderMemberCard = (item: ReturnType<typeof getMemberStatus>) => {
    const isCompany = item.member.unit === 'company_security';
    const isOnDuty = Boolean(item.active);
    const liveHours = item.active
      ? computeDurationHours(item.active.dateKey, item.active.startTime, {
          dateKey: todayKey,
          timeStr: nowTimeStr,
        })
      : 0;

    return (
      <div
        key={`${item.member.unit}_${item.member.username}`}
        className={`rounded-2xl p-4 border transition flex flex-col justify-between gap-3 ${
          isOnDuty
            ? isCompany
              ? 'bg-emerald-950/30 border-emerald-500/45 shadow-lg shadow-emerald-950/30'
              : 'bg-sky-950/30 border-sky-500/45 shadow-lg shadow-sky-950/30'
            : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700'
        }`}
      >
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black font-mono shrink-0 border ${
                  isCompany
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                }`}
              >
                {item.member.num}
              </span>
              <div className="min-w-0">
                <h4 className="text-sm font-extrabold text-white truncate">
                  {item.member.fullName}
                </h4>
                <p className="text-[11px] text-slate-400">
                  {item.member.unitLabel}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {isCompany && onRenameCompanyMember && (
                <button
                  type="button"
                  onClick={() => openRenameMemberModal(item.member)}
                  className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-amber-500/20 text-slate-300 hover:text-amber-300 border border-slate-700/80 hover:border-amber-500/40 transition cursor-pointer"
                  title="تعديل الاسم"
                  aria-label={`تعديل اسم ${item.member.fullName}`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              )}
              <span
                className={`shrink-0 px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
                  isOnDuty
                    ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                    : 'bg-slate-800/90 text-slate-400 border-slate-700'
                }`}
              >
                {isOnDuty ? 'في الخدمة' : 'غير مسجل'}
              </span>
            </div>
          </div>

          {item.active ? (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800/80 p-2.5 space-y-1 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-teal-400" />
                  {item.active.postOrGate}
                </span>
                <span className="font-mono font-bold text-amber-300 tabular-nums">
                  من {item.active.startTime}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">المدة المنقضية</span>
                <span className="font-bold text-emerald-300 tabular-nums">
                  {formatDurationAr(liveHours)}
                </span>
              </div>
              {item.active.notes && (
                <p className="text-slate-300 truncate pt-1 border-t border-slate-800/60">
                  {item.active.notes}
                </p>
              )}
            </div>
          ) : (
            <div className="rounded-xl bg-slate-950/40 border border-slate-800/50 p-2.5 text-[11px] text-slate-400 flex items-center justify-between gap-2">
              <span>
                {item.last
                  ? `آخر خدمة: ${item.last.dateKey} (${item.last.startTime}${item.last.endTime ? ` - ${item.last.endTime}` : ''})`
                  : 'لا توجد خدمات مسجلة بعد'}
              </span>
              {item.todayMins > 0 && (
                <span className="font-bold text-teal-300 whitespace-nowrap tabular-nums">
                  اليوم: {formatDurationAr(item.todayMins / 60)}
                </span>
              )}
            </div>
          )}
          {(() => {
            const heldKeys = findKeysHeldByPerson(item.member.fullName, keys);
            if (heldKeys.length === 0) return null;
            return (
              <div className="rounded-xl bg-amber-950/30 border border-amber-500/35 px-2.5 py-1.5 text-[10px] text-amber-200 flex items-center gap-1.5">
                <KeyRound className="w-3 h-3 text-amber-300 shrink-0" />
                <span className="truncate font-bold">
                  عهدة مفتاح: {heldKeys.map((k) => `${k.keyCode} (${k.roomName})`).join('، ')}
                </span>
              </div>
            );
          })()}
        </div>

        <div className="flex items-center gap-2 pt-1">
          {item.active ? (
            <button
              type="button"
              onClick={() => openEndShiftModal(item.active!)}
              className="flex-1 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>إنهاء الخدمة</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => openQuickModal(item.member, 'on_duty')}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  isCompany
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>بدء خدمة</span>
              </button>
              <button
                type="button"
                onClick={() => openQuickModal(item.member, 'completed')}
                title="تسجيل وقت خدمة مكتمل (من - إلى)"
                className="py-2 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1 transition cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header & KPIs */}
      <div className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-sky-500/20 border border-emerald-500/30 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <h1 className="text-lg font-black text-white">
                أمن الشركة وخدمة الشرطة
              </h1>
              <p className="text-xs text-slate-400">
                متابعة أفراد أمن الشركة (7) وخدمة الشرطة (7) وتسجيل وحفظ أوقات الخدمة
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openQuickModal(undefined, 'on_duty')}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>تسجيل بدء خدمة</span>
            </button>
            <button
              type="button"
              onClick={() => openQuickModal(undefined, 'completed')}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Clock className="w-4 h-4 text-amber-300" />
              <span>تسجيل وقت خدمة (من - إلى)</span>
            </button>
            {onSyncToSheets && (
              <button
                type="button"
                onClick={onSyncToSheets}
                disabled={sheetsSyncing}
                className="px-4 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-60 text-emerald-200 border border-emerald-500/40 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                title="مزامنة سجلات الأمن والشرطة مع Google Sheets"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                <span>
                  {sheetsSyncing
                    ? 'جاري الحفظ...'
                    : sheetsConnected
                      ? 'متصل بـ Google Sheets'
                      : 'حفظ في Google Sheets'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl bg-slate-950/70 border border-slate-800/80 p-3.5">
            <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-teal-400" />
              <span>في الخدمة الآن</span>
            </div>
            <div className="text-2xl font-black text-white tabular-nums mt-1">
              {stats.totalOnDuty}
              <span className="text-xs font-semibold text-slate-500 mr-1.5">
                / {ALL_SECURITY_PERSONNEL.length}
              </span>
            </div>
          </div>
          <div className="rounded-xl bg-emerald-950/25 border border-emerald-500/25 p-3.5">
            <div className="text-[11px] text-emerald-300/90 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>أمن الشركة بالخدمة</span>
            </div>
            <div className="text-2xl font-black text-emerald-300 tabular-nums mt-1">
              {stats.companyOnDuty}
              <span className="text-xs font-semibold text-emerald-500/80 mr-1.5">
                / {COMPANY_SECURITY_LIST.length}
              </span>
            </div>
          </div>
          <div className="rounded-xl bg-sky-950/25 border border-sky-500/25 p-3.5">
            <div className="text-[11px] text-sky-300/90 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              <span>خدمة الشرطة بالخدمة</span>
            </div>
            <div className="text-2xl font-black text-sky-300 tabular-nums mt-1">
              {stats.policeOnDuty}
              <span className="text-xs font-semibold text-sky-500/80 mr-1.5">
                / {POLICE_SERVICE_LIST.length}
              </span>
            </div>
          </div>
          <div className="rounded-xl bg-amber-950/20 border border-amber-500/25 p-3.5">
            <div className="text-[11px] text-amber-300/90 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>ساعات الخدمة اليوم ({stats.todayCount} خدمة)</span>
            </div>
            <div className="text-2xl font-black text-amber-300 tabular-nums mt-1">
              {stats.todayHoursLabel}
            </div>
          </div>
        </div>

        {/* Sub-tab toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/70">
          <div className="flex items-center gap-1.5 bg-slate-950/80 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setSubTab('roster')}
              className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                subTab === 'roster'
                  ? 'bg-teal-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>الأفراد وحالة الخدمة ({ALL_SECURITY_PERSONNEL.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('log')}
              className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                subTab === 'log'
                  ? 'bg-teal-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>سجل أوقات الخدمة المحفوظة ({shifts.length})</span>
            </button>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث بالاسم أو نقطة الخدمة..."
              className="w-full bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl pr-8 pl-8 py-2 text-xs text-white outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                aria-label="مسح البحث"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Sub-tab 1: Roster Directory */}
      {subTab === 'roster' && (
        <div className="space-y-5">
          {/* Filter pills */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: `الكل (${ALL_SECURITY_PERSONNEL.length})` },
                { id: 'company_security', label: `أمن الشركة (${COMPANY_SECURITY_LIST.length})` },
                { id: 'police_service', label: 'خدمة الشرطة' },
                { id: 'on_duty', label: `في الخدمة الآن (${stats.totalOnDuty})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setUnitFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  unitFilter === f.id
                    ? 'bg-teal-500/20 text-teal-200 border-teal-400/50'
                    : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {companyStates.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-emerald-300 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4" />
                  <span>أمن الشركة ({companyStates.length})</span>
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {companyStates.map(renderMemberCard)}
              </div>
            </section>
          )}

          {(activePoliceShifts.length > 0 || unitFilter === 'all' || unitFilter === 'police_service') && (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-sky-300 flex items-center gap-2">
                  <Shield className="w-4 h-4" />
                  <span>خدمة الشرطة</span>
                  {activePoliceShifts.length > 0 && (
                    <span className="text-[11px] font-bold text-sky-200 bg-sky-500/15 border border-sky-500/30 rounded-lg px-2 py-0.5 tabular-nums">
                      {activePoliceShifts.length} في الخدمة
                    </span>
                  )}
                </h2>
              </div>

              <form
                onSubmit={handleQuickPoliceSubmit}
                className="rounded-2xl bg-sky-950/25 border border-sky-500/30 p-4 grid grid-cols-1 sm:grid-cols-[1fr_160px_auto] gap-3 items-end"
              >
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-sky-200 block">
                    الاسم
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    list="quick-police-names-list"
                    value={quickPoliceName}
                    onChange={(e) => setQuickPoliceName(e.target.value)}
                    placeholder="اكتب اسم فرد الشرطة..."
                    className="w-full bg-slate-950/90 border border-sky-500/35 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
                  />
                  <datalist id="quick-police-names-list">
                    {POLICE_SERVICE_LIST.map((m) => (
                      <option key={m.username} value={m.fullName} />
                    ))}
                  </datalist>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-sky-200 block">
                    الوقت
                  </label>
                  <input
                    type="time"
                    required
                    value={quickPoliceTime}
                    onChange={(e) => setQuickPoliceTime(e.target.value)}
                    className="w-full bg-slate-950/90 border border-sky-500/35 focus:border-sky-400 rounded-xl px-3.5 py-2.5 text-sm text-white font-mono outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={quickPoliceBusy || quickPoliceName.trim().length < 2}
                  className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 text-sm font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{quickPoliceBusy ? 'جاري البدء...' : 'بدء الخدمة'}</span>
                </button>
              </form>

              {activePoliceShifts.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {activePoliceShifts.map((shift) => {
                    const liveHours = computeDurationHours(shift.dateKey, shift.startTime, {
                      dateKey: todayKey,
                      timeStr: nowTimeStr,
                    });
                    return (
                      <div
                        key={shift.id}
                        className="rounded-2xl p-4 border bg-sky-950/30 border-sky-500/45 shadow-lg shadow-sky-950/30 flex flex-col justify-between gap-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h4 className="text-sm font-extrabold text-white truncate">
                              {shift.personName}
                            </h4>
                            <p className="text-[11px] text-sky-200/80 font-mono tabular-nums mt-0.5">
                              من {shift.startTime} · {formatDurationAr(liveHours)}
                            </p>
                          </div>
                          <span className="shrink-0 px-2 py-0.5 rounded-lg text-[10px] font-bold border bg-emerald-500/20 text-emerald-200 border-emerald-400/40">
                            في الخدمة
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEndShiftModal(shift)}
                            className="flex-1 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            <span>إنهاء الخدمة</span>
                          </button>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => openEditModal(shift)}
                              className="p-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
                              title="تعديل"
                              aria-label={`تعديل خدمة ${shift.personName}`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => onDeleteShift(shift)}
                              className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 transition cursor-pointer"
                              title="حذف"
                              aria-label={`حذف خدمة ${shift.personName}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {companyStates.length === 0 &&
            activePoliceShifts.length === 0 &&
            unitFilter !== 'all' &&
            unitFilter !== 'police_service' && (
              <div className="glass-panel rounded-2xl p-8 text-center text-slate-400 text-xs">
                لا توجد نتائج مطابقة للبحث أو التصفية المختارة.
              </div>
            )}
        </div>
      )}

      {/* Sub-tab 2: Saved Shift Logs */}
      {subTab === 'log' && (
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: 'الكل' },
                  { id: 'on_duty', label: `في الخدمة (${stats.totalOnDuty})` },
                  { id: 'company_security', label: 'أمن الشركة' },
                  { id: 'police_service', label: 'خدمة الشرطة' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setLogUnitFilter(f.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    logUnitFilter === f.id
                      ? 'bg-teal-500/20 text-teal-200 border-teal-400/50'
                      : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}

              <input
                type="date"
                value={logDateFilter}
                onChange={(e) => setLogDateFilter(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-200 outline-none"
                aria-label="تصفية بالتاريخ"
              />
              {logDateFilter && (
                <button
                  type="button"
                  onClick={() => setLogDateFilter('')}
                  className="text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  كل الأيام
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredLogs.length === 0}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تصدير CSV ({filteredLogs.length})</span>
            </button>
          </div>

          {filteredLogs.length === 0 ? (
            <div className="rounded-xl bg-slate-950/50 border border-slate-800 p-8 text-center text-slate-400 text-xs space-y-1.5">
              <Clock className="w-6 h-6 text-slate-600 mx-auto" />
              <p>لا توجد أوقات خدمة محفوظة مطابقة للتصفية الحالية.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-800/80">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-950 text-slate-400 border-b border-slate-800/80">
                  <tr>
                    <th className="py-3 px-3 font-semibold">التاريخ</th>
                    <th className="py-3 px-3 font-semibold">الجهة</th>
                    <th className="py-3 px-3 font-semibold">الاسم</th>
                    <th className="py-3 px-3 font-semibold">نقطة الخدمة</th>
                    <th className="py-3 px-3 font-semibold">من – إلى</th>
                    <th className="py-3 px-3 font-semibold">المدة</th>
                    <th className="py-3 px-3 font-semibold">الحالة</th>
                    <th className="py-3 px-3 font-semibold">ملاحظات</th>
                    <th className="py-3 px-3 font-semibold">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 bg-slate-950/40">
                  {filteredLogs.map((s) => {
                    const isOnDuty = s.status === 'on_duty';
                    const isCompany = s.unit === 'company_security';
                    const displayHours = isOnDuty
                      ? computeDurationHours(s.dateKey, s.startTime, {
                          dateKey: todayKey,
                          timeStr: nowTimeStr,
                        })
                      : (s.durationMinutes || 0) / 60;

                    return (
                      <tr key={s.id} className="hover:bg-slate-800/35">
                        <td className="py-3 px-3 font-mono tabular-nums text-slate-300 whitespace-nowrap">
                          {s.dateKey}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${
                              isCompany
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                : 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                            }`}
                          >
                            {SECURITY_UNIT_LABELS[s.unit]}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-extrabold text-white whitespace-nowrap">
                          {s.personName}
                        </td>
                        <td className="py-3 px-3 text-slate-200 whitespace-nowrap">
                          {s.postOrGate}
                          {s.shiftLabel && (
                            <span className="block text-[10px] text-slate-400">
                              {s.shiftLabel}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums text-slate-200 whitespace-nowrap">
                          <span className="text-emerald-300">{s.startTime}</span>
                          {' – '}
                          <span className={s.endTime ? 'text-amber-300' : 'text-slate-500'}>
                            {s.endTime || 'جارية'}
                          </span>
                          {s.endDateKey && s.endDateKey !== s.dateKey && (
                            <span className="block text-[10px] text-slate-400">
                              انتهى {s.endDateKey}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 font-bold text-teal-300 tabular-nums whitespace-nowrap">
                          {formatDurationAr(displayHours)}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              isOnDuty
                                ? 'bg-amber-500/20 text-amber-200'
                                : 'bg-emerald-500/15 text-emerald-300'
                            }`}
                          >
                            {!isOnDuty && <CheckCircle2 className="w-3 h-3" />}
                            {SECURITY_SHIFT_STATUS_LABELS[s.status]}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-300 max-w-[200px] truncate">
                          {s.notes || '—'}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            {isOnDuty && (
                              <button
                                type="button"
                                onClick={() => openEndShiftModal(s)}
                                className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-extrabold cursor-pointer"
                              >
                                إنهاء
                              </button>
                            )}
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => openEditModal(s)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-teal-300 hover:bg-teal-500/10 cursor-pointer"
                                title="تعديل"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => onDeleteShift(s)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                                title="حذف"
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
      )}

      {/* Modal: Start or Save Completed Service Time */}
      {modalOpen && (
        <div
          className="no-print fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => !saving && setModalOpen(false)}
        >
          <form
            onSubmit={handleSubmitShift}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-2xl max-w-lg w-full p-6 border border-emerald-500/35 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-white">
                  {mode === 'on_duty' ? 'تسجيل بدء خدمة' : 'تسجيل وحفظ وقت خدمة مكتمل'}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  أمن الشركة وخدمة الشرطة — حفظ فوري في السجل
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mode Switch */}
            <div className="grid grid-cols-2 gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setMode('on_duty')}
                className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                  mode === 'on_duty'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                بدء خدمة الآن (مفتوحة)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('completed');
                  if (!endTime) setEndTime(nowTimeStr);
                }}
                className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                  mode === 'completed'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                خدمة مكتملة (من – إلى)
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  الجهة *
                </label>
                <select
                  value={unit}
                  onChange={(e) => {
                    const nextUnit = e.target.value as SecurityServiceUnit;
                    setUnit(nextUnit);
                    setPersonName('');
                  }}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                >
                  <option value="company_security">أمن الشركة</option>
                  <option value="police_service">خدمة الشرطة</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  الاسم *
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  list="security-tab-names-list"
                  value={personName}
                  onChange={(e) => setPersonName(e.target.value)}
                  placeholder="اختر أو اكتب الاسم..."
                  className="w-full bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
                <datalist id="security-tab-names-list">
                  {(unit === 'company_security'
                    ? companyMembers
                    : POLICE_SERVICE_LIST
                  ).map((m) => (
                    <option key={m.username} value={m.fullName} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  {unit === 'police_service' ? 'نقطة الخدمة (اختياري)' : 'نقطة الخدمة / البوابة *'}
                </label>
                <input
                  type="text"
                  required={unit !== 'police_service'}
                  maxLength={100}
                  list="security-posts-list"
                  value={postOrGate}
                  onChange={(e) => setPostOrGate(e.target.value)}
                  placeholder="البوابة الرئيسية، نقطة الشرطة..."
                  className="w-full bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
                <datalist id="security-posts-list">
                  {postSuggestions.map((p) => (
                    <option key={p} value={p} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  الوردية
                </label>
                <input
                  type="text"
                  maxLength={100}
                  list="security-shifts-list"
                  value={shiftLabel}
                  onChange={(e) => setShiftLabel(e.target.value)}
                  placeholder="الصباحية / المسائية / الليلية"
                  className="w-full bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
                <datalist id="security-shifts-list">
                  {settings.shifts.map((sh) => (
                    <option key={sh} value={sh} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  تاريخ البدء *
                </label>
                <input
                  type="date"
                  required
                  value={dateKey}
                  onChange={(e) => setDateKey(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  وقت البدء (من) *
                </label>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none font-mono"
                />
              </div>

              {mode === 'completed' && (
                <>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      تاريخ الانتهاء *
                    </label>
                    <input
                      type="date"
                      required
                      value={endDateKey}
                      onChange={(e) => setEndDateKey(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      وقت الانتهاء (إلى) *
                    </label>
                    <input
                      type="time"
                      required
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white outline-none font-mono"
                    />
                  </div>
                </>
              )}
            </div>

            {previewDuration && (
              <div className="rounded-xl bg-amber-950/30 border border-amber-500/30 px-3.5 py-2 text-xs flex items-center justify-between">
                <span className="text-amber-200">
                  إجمالي مدة الخدمة
                  {previewDuration.crossedMidnight && ' (يعبر منتصف الليل)'}
                </span>
                <strong className="text-amber-300 font-black tabular-nums">
                  {formatDurationAr(previewDuration.minutes / 60)}
                </strong>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                ملاحظات (جهاز لاسلكي / سلاح / تسليم)
              </label>
              <textarea
                rows={2}
                maxLength={400}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="ملاحظات اختيارية..."
                className="w-full bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={saving}
                className={`px-5 py-2 rounded-xl disabled:opacity-60 text-slate-950 text-xs font-extrabold cursor-pointer ${
                  mode === 'on_duty'
                    ? 'bg-emerald-500 hover:bg-emerald-400'
                    : 'bg-amber-400 hover:bg-amber-300'
                }`}
              >
                {saving
                  ? 'جاري الحفظ...'
                  : mode === 'on_duty'
                    ? 'حفظ وبدء الخدمة'
                    : 'حفظ وقت الخدمة'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: End Active Shift */}
      {endingShift && (
        <div
          className="no-print fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => !endingBusy && setEndingShift(null)}
        >
          <form
            onSubmit={handleConfirmEndShift}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-2xl max-w-sm w-full p-6 border border-amber-500/35 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-white">
                  إنهاء خدمة: {endingShift.personName}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                  {SECURITY_UNIT_LABELS[endingShift.unit]} · بدء {endingShift.dateKey} ({endingShift.startTime})
                </p>
              </div>
              <button
                type="button"
                disabled={endingBusy}
                onClick={() => setEndingShift(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  تاريخ الانتهاء *
                </label>
                <input
                  type="date"
                  required
                  value={endModalDate}
                  onChange={(e) => setEndModalDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  وقت الانتهاء *
                </label>
                <input
                  type="time"
                  required
                  value={endModalTime}
                  onChange={(e) => setEndModalTime(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white outline-none font-mono"
                />
              </div>
            </div>

            {endModalTime.length === 5 && (
              <div className="rounded-xl bg-amber-950/30 border border-amber-500/30 px-3.5 py-2 text-xs flex items-center justify-between">
                <span className="text-amber-200">مدة الخدمة المحسوبة</span>
                <strong className="text-amber-300 font-black tabular-nums">
                  {formatDurationAr(
                    calcShiftMinutes(
                      endingShift.dateKey,
                      endingShift.startTime,
                      endModalDate,
                      endModalTime,
                    ).minutes / 60,
                  )}
                </strong>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                ملاحظات التسليم
              </label>
              <textarea
                rows={2}
                maxLength={400}
                value={endModalNotes}
                onChange={(e) => setEndModalNotes(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white outline-none resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={endingBusy}
                onClick={() => setEndingShift(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={endingBusy}
                className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                {endingBusy ? 'جاري الحفظ...' : 'تأكيد إنهاء وحفظ'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Edit Shift (Admin / Supervisor) */}
      {editingShift && (
        <div
          className="no-print fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => !editBusy && setEditingShift(null)}
        >
          <form
            onSubmit={handleConfirmEdit}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-2xl max-w-md w-full p-6 border border-teal-500/35 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-white">
                  تعديل سجل خدمة: {editingShift.personName}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                  {editingShift.dateKey} · {SECURITY_UNIT_LABELS[editingShift.unit]}
                </p>
              </div>
              <button
                type="button"
                disabled={editBusy}
                onClick={() => setEditingShift(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  الاسم *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={editPersonName}
                  onChange={(e) => setEditPersonName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              <div className="col-span-2">
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  نقطة الخدمة
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={editPost}
                  onChange={(e) => setEditPost(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  الوردية
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={editShiftLabel}
                  onChange={(e) => setEditShiftLabel(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  الحالة
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as 'on_duty' | 'completed')}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                >
                  <option value="on_duty">في الخدمة الآن</option>
                  <option value="completed">منتهي</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  وقت البدء
                </label>
                <input
                  type="time"
                  required
                  value={editStartTime}
                  onChange={(e) => setEditStartTime(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  وقت الانتهاء
                </label>
                <input
                  type="time"
                  disabled={editStatus === 'on_duty'}
                  required={editStatus === 'completed'}
                  value={editEndTime}
                  onChange={(e) => setEditEndTime(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-teal-400 disabled:opacity-50 rounded-xl px-3 py-2 text-xs text-white outline-none font-mono"
                />
              </div>

              {editStatus === 'completed' && (
                <div className="col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    تاريخ الانتهاء
                  </label>
                  <input
                    type="date"
                    required
                    value={editEndDate}
                    onChange={(e) => setEditEndDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                  />
                </div>
              )}

              <div className="col-span-2">
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  ملاحظات
                </label>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={editBusy}
                onClick={() => setEditingShift(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={editBusy}
                className="px-5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-60 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                {editBusy ? 'جاري الحفظ...' : 'حفظ التعديل'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Rename Company Security Member */}
      {renamingMember && (
        <div
          className="no-print fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => !renameBusy && setRenamingMember(null)}
        >
          <form
            onSubmit={handleConfirmRename}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-2xl max-w-sm w-full p-6 border border-amber-500/35 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-white">
                  تعديل اسم فرد أمن الشركة
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  رقم #{renamingMember.num} — {renamingMember.fullName}
                </p>
              </div>
              <button
                type="button"
                disabled={renameBusy}
                onClick={() => setRenamingMember(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                الاسم الجديد *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                autoFocus
                value={renameInput}
                onChange={(e) => setRenameInput(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={renameBusy}
                onClick={() => setRenamingMember(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={renameBusy || renameInput.trim().length < 2}
                className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                {renameBusy ? 'جاري الحفظ...' : 'حفظ الاسم'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
