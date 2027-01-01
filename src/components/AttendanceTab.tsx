import { useMemo, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  ClockAlert,
  DoorOpen,
  Download,
  HardHat,
  ListPlus,
  Lock,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Timer,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type {
  ActiveOperator,
  AttendanceGroup,
  AttendanceRecord,
  AttendanceRoleType,
  CampusSettings,
  GatePermit,
  RosterPerson,
} from '../types';
import {
  ATTENDANCE_GROUP_LABELS,
  GROUP_ROLE_TYPES,
  isWorkerRoleType,
  ROLE_TYPE_LABELS,
} from '../types';
import {
  computeEarlyMinutes,
  computeLateMinutes,
  downloadCsv,
  extractShiftStartTime,
} from '../lib/time';
import { normalizeArabicName, PRESET_STAFF_LIST, PRESET_WORKERS_LIST } from '../lib/defaultWorkers';
import { COMPANY_SECURITY_LIST, POLICE_SERVICE_LIST } from '../lib/defaultSecurity';
import { findActiveVehicleMissionForPerson } from '../lib/smartLinks';

interface AttendanceTabProps {
  todayKey: string;
  nowTimeStr: string;
  settings: CampusSettings;
  operator: ActiveOperator;
  isAdmin: boolean;
  canEditTime: boolean;
  records: AttendanceRecord[];
  roster: RosterPerson[];
  vehiclePermits?: GatePermit[];
  onCheckIn: (payload: {
    personName: string;
    department: string;
    roleType: AttendanceRoleType;
    checkInTime: string;
    gate: string;
    notes: string;
    lateThreshold?: string;
  }) => Promise<void>;
  onCheckOut: (record: AttendanceRecord, customCheckOutTime?: string) => Promise<void>;
  onUpdateTimes: (
    record: AttendanceRecord,
    next: {
      checkInTime: string;
      checkOutTime: string;
      exitPermitTime?: string;
      exitReturnTime?: string;
      notes?: string;
      lateThreshold?: string;
    },
  ) => Promise<void>;
  onUpdateOvertime: (
    record: AttendanceRecord,
    overtimeMinutes: number,
    overtimeReason: string,
  ) => Promise<void>;
  onUpdateEarlyReason: (record: AttendanceRecord, earlyReason: string) => Promise<void>;
  onUpdateExitPermit: (
    record: AttendanceRecord,
    exitPermitTime: string,
    exitReturnTime: string,
    exitPermitReason: string,
  ) => Promise<void>;
  onDelete: (record: AttendanceRecord) => void;
  onAddRosterPerson: (payload: {
    fullName: string;
    department: string;
    group: AttendanceGroup;
    roleType: AttendanceRoleType;
    phone: string;
    shift?: string;
  }) => Promise<void>;
  onBulkAddRoster: (
    items: Array<{
      fullName: string;
      department: string;
      group: AttendanceGroup;
      roleType: AttendanceRoleType;
    }>,
    deterministicPrefix?: string,
  ) => Promise<void>;
  onUpdateRosterPerson: (
    person: RosterPerson,
    next: {
      fullName: string;
      department: string;
      group: AttendanceGroup;
      roleType: AttendanceRoleType;
      phone: string;
      shift: string;
    },
  ) => Promise<void>;
  onDeleteRosterPerson: (person: RosterPerson) => void;
}

type StatusFilter = 'all' | 'absent' | 'in' | 'early' | 'late' | 'out';

export function AttendanceTab({
  todayKey,
  nowTimeStr,
  settings,
  operator,
  isAdmin,
  canEditTime,
  records,
  roster,
  vehiclePermits = [],
  onCheckIn,
  onCheckOut,
  onUpdateTimes,
  onUpdateOvertime,
  onUpdateEarlyReason,
  onUpdateExitPermit,
  onDelete,
  onAddRosterPerson,
  onBulkAddRoster,
  onUpdateRosterPerson,
  onDeleteRosterPerson,
}: AttendanceTabProps) {
  const [group, setGroup] = useState<AttendanceGroup>('worker');
  const [showManageRoster, setShowManageRoster] = useState(false);
  const [showTempForm, setShowTempForm] = useState(false);

  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [customTime, setCustomTime] = useState('');
  const [activeShiftOverride, setActiveShiftOverride] = useState('');
  const [gate, setGate] = useState(operator.gate || settings.gates[0] || 'البوابة الرئيسية');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Temporary / one-off check-in form
  const [tempName, setTempName] = useState('');
  const [tempDept, setTempDept] = useState('');
  const [tempRoleType, setTempRoleType] = useState<AttendanceRoleType>('maintenance');
  const [tempShift, setTempShift] = useState(settings.shifts[0] || '');
  const [tempNotes, setTempNotes] = useState('');
  const [saveToRoster, setSaveToRoster] = useState(true);
  const [submittingTemp, setSubmittingTemp] = useState(false);

  // Manage Roster form (single + bulk paste)
  const [rName, setRName] = useState('');
  const [rDept, setRDept] = useState('');
  const [rGroup, setRGroup] = useState<AttendanceGroup>('staff');
  const [rRoleType, setRRoleType] = useState<AttendanceRoleType>('teacher');
  const [rShift, setRShift] = useState(settings.shifts[0] || '');
  const [rPhone, setRPhone] = useState('');
  const [savingSingle, setSavingSingle] = useState(false);

  const [bulkText, setBulkText] = useState('');
  const [bulkDept, setBulkDept] = useState('المدرسة');
  const [bulkGroup, setBulkGroup] = useState<AttendanceGroup>('staff');
  const [bulkRoleType, setBulkRoleType] = useState<AttendanceRoleType>('teacher');
  const [savingBulk, setSavingBulk] = useState(false);
  const [importingPreset, setImportingPreset] = useState(false);
  const [importingPresetStaff, setImportingPresetStaff] = useState(false);
  const [importingCompanySec, setImportingCompanySec] = useState(false);
  const [importingPolice, setImportingPolice] = useState(false);

  // Edit roster person modal state
  const [editingPerson, setEditingPerson] = useState<RosterPerson | null>(null);
  const [editName, setEditName] = useState('');
  const [editDept, setEditDept] = useState('');
  const [editGroup, setEditGroup] = useState<AttendanceGroup>('worker');
  const [editRoleType, setEditRoleType] = useState<AttendanceRoleType>('maintenance');
  const [editPhone, setEditPhone] = useState('');
  const [editShift, setEditShift] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const openEditPerson = (person: RosterPerson) => {
    setEditingPerson(person);
    setEditName(person.fullName);
    setEditDept(person.department);
    setEditGroup(person.group);
    setEditRoleType(person.roleType);
    setEditPhone(person.phone || '');
    setEditShift(person.shift || '');
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPerson) return;
    const cleanedName = normalizeArabicName(editName);
    const cleanedDept = editDept.trim();
    if (cleanedName.length < 2 || !cleanedDept) return;
    setSavingEdit(true);
    try {
      await onUpdateRosterPerson(editingPerson, {
        fullName: cleanedName,
        department: cleanedDept,
        group: editGroup,
        roleType: editRoleType,
        phone: editPhone.trim(),
        shift: editShift.trim(),
      });
      setEditingPerson(null);
    } catch {
      // Error surfaced via toast & logging in parent handler
    } finally {
      setSavingEdit(false);
    }
  };

  // Overtime modal state (for workers)
  const [overtimeRec, setOvertimeRec] = useState<AttendanceRecord | null>(null);
  const [overtimeHoursInput, setOvertimeHoursInput] = useState('1');
  const [overtimeReasonInput, setOvertimeReasonInput] = useState('');
  const [savingOvertime, setSavingOvertime] = useState(false);

  const openOvertimeModal = (rec: AttendanceRecord) => {
    setOvertimeRec(rec);
    const existingMins = rec.overtimeMinutes || 0;
    setOvertimeHoursInput(existingMins > 0 ? String(Number((existingMins / 60).toFixed(2))) : '1');
    setOvertimeReasonInput(rec.overtimeReason || '');
  };

  const handleOvertimeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overtimeRec) return;
    const hrs = Number.parseFloat(overtimeHoursInput);
    const mins = Number.isFinite(hrs) && hrs > 0 ? Math.min(1440, Math.round(hrs * 60)) : 0;
    const reason = overtimeReasonInput.trim();
    if (mins > 0 && !reason) return;
    setSavingOvertime(true);
    try {
      await onUpdateOvertime(overtimeRec, mins, reason);
      setOvertimeRec(null);
    } catch {
      // Error surfaced via toast & logging in parent handler
    } finally {
      setSavingOvertime(false);
    }
  };

  const handleClearOvertime = async () => {
    if (!overtimeRec) return;
    setSavingOvertime(true);
    try {
      await onUpdateOvertime(overtimeRec, 0, '');
      setOvertimeRec(null);
    } catch {
      // Error surfaced via toast & logging in parent handler
    } finally {
      setSavingOvertime(false);
    }
  };

  const formatOvertime = (mins?: number) => {
    if (!mins || mins <= 0) return '';
    if (mins < 60) return `${mins} د`;
    const hrs = Number((mins / 60).toFixed(2));
    return `${hrs} س`;
  };

  // Early arrival reason modal state
  const [earlyReasonRec, setEarlyReasonRec] = useState<AttendanceRecord | null>(null);
  const [earlyReasonInput, setEarlyReasonInput] = useState('');
  const [earlyReasonMinutes, setEarlyReasonMinutes] = useState(0);
  const [savingEarlyReason, setSavingEarlyReason] = useState(false);

  const openEarlyReasonModal = (rec: AttendanceRecord, earlyMins: number) => {
    setEarlyReasonRec(rec);
    setEarlyReasonInput(rec.earlyReason || '');
    setEarlyReasonMinutes(earlyMins);
  };

  const handleEarlyReasonSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!earlyReasonRec) return;
    setSavingEarlyReason(true);
    try {
      await onUpdateEarlyReason(earlyReasonRec, earlyReasonInput.trim());
      setEarlyReasonRec(null);
    } catch {
      // Error surfaced via toast & logging in parent handler
    } finally {
      setSavingEarlyReason(false);
    }
  };

  const handleClearEarlyReason = async () => {
    if (!earlyReasonRec) return;
    setSavingEarlyReason(true);
    try {
      await onUpdateEarlyReason(earlyReasonRec, '');
      setEarlyReasonRec(null);
    } catch {
      // Error surfaced via toast & logging in parent handler
    } finally {
      setSavingEarlyReason(false);
    }
  };

  // Exit permit & return modal state (both Staff and Workers)
  const [exitPermitRec, setExitPermitRec] = useState<AttendanceRecord | null>(null);
  const [exitTimeInput, setExitTimeInput] = useState('');
  const [returnTimeInput, setReturnTimeInput] = useState('');
  const [exitReasonInput, setExitReasonInput] = useState('');
  const [savingExitPermit, setSavingExitPermit] = useState(false);

  const openExitPermitModal = (rec: AttendanceRecord) => {
    setExitPermitRec(rec);
    setExitTimeInput(rec.exitPermitTime || nowTimeStr);
    setReturnTimeInput(rec.exitReturnTime || '');
    setExitReasonInput(rec.exitPermitReason || '');
  };

  const handleExitPermitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exitPermitRec) return;
    setSavingExitPermit(true);
    try {
      await onUpdateExitPermit(
        exitPermitRec,
        exitTimeInput.trim(),
        returnTimeInput.trim(),
        exitReasonInput.trim(),
      );
      setExitPermitRec(null);
    } catch {
      // Error surfaced via toast & logging in parent handler
    } finally {
      setSavingExitPermit(false);
    }
  };

  const handleQuickExitReturn = async (rec: AttendanceRecord) => {
    if (!rec.exitPermitTime) return;
    setBusyId(rec.id);
    try {
      await onUpdateExitPermit(
        rec,
        rec.exitPermitTime,
        nowTimeStr,
        rec.exitPermitReason || '',
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleClearExitPermit = async () => {
    if (!exitPermitRec) return;
    setSavingExitPermit(true);
    try {
      await onUpdateExitPermit(exitPermitRec, '', '', '');
      setExitPermitRec(null);
    } catch {
      // Error surfaced via toast & logging in parent handler
    } finally {
      setSavingExitPermit(false);
    }
  };

  // Manual Time Edit modal state (Supervisor & Control Room only)
  const [editTimeRec, setEditTimeRec] = useState<AttendanceRecord | null>(null);
  const [editTimeShiftLabel, setEditTimeShiftLabel] = useState<string>('');
  const [editTimeThreshold, setEditTimeThreshold] = useState<string>('');
  const [editInTime, setEditInTime] = useState('');
  const [editOutTime, setEditOutTime] = useState('');
  const [editExitTime, setEditExitTime] = useState('');
  const [editReturnTime, setEditReturnTime] = useState('');
  const [editTimeNotes, setEditTimeNotes] = useState('');
  const [savingTime, setSavingTime] = useState(false);

  const openEditTimeModal = (rec: AttendanceRecord, person?: RosterPerson | null) => {
    if (!canEditTime) return;
    const resolvedShift = person?.shift || activeShiftOverride || '';
    setEditTimeRec(rec);
    setEditTimeShiftLabel(resolvedShift);
    setEditTimeThreshold(extractShiftStartTime(resolvedShift) || '');
    setEditInTime(rec.checkInTime);
    setEditOutTime(rec.checkOutTime || '');
    setEditExitTime(rec.exitPermitTime || '');
    setEditReturnTime(rec.exitReturnTime || '');
    setEditTimeNotes(rec.notes || '');
  };

  const handleEditTimeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTimeRec || !canEditTime || !/^\d{2}:\d{2}$/.test(editInTime)) return;
    setSavingTime(true);
    try {
      await onUpdateTimes(editTimeRec, {
        checkInTime: editInTime,
        checkOutTime: editOutTime.trim(),
        exitPermitTime: editTimeRec.exitPermitTime || editExitTime ? editExitTime.trim() : undefined,
        exitReturnTime: editTimeRec.exitPermitTime || editExitTime ? editReturnTime.trim() : undefined,
        notes: editTimeNotes,
        lateThreshold: editTimeThreshold,
      });
      setEditTimeRec(null);
    } catch {
      // Error surfaced via toast & logging in parent handler
    } finally {
      setSavingTime(false);
    }
  };

  const activeTime = canEditTime && /^\d{2}:\d{2}$/.test(customTime) ? customTime : nowTimeStr;

  const switchGroup = (next: AttendanceGroup) => {
    setGroup(next);
    setFilter('all');
    setTempRoleType(next === 'worker' ? 'maintenance' : 'teacher');
    setTempDept(next === 'worker' ? 'العمال والخدمات' : '');
  };

  // Counts across both groups for the selected date
  const summaryCounts = useMemo(() => {
    const dayRecords = records.filter((r) => r.dateKey === selectedDate);
    const staffRosterCount = roster.filter((p) => p.active && p.group === 'staff').length;
    const workerRosterCount = roster.filter((p) => p.active && p.group === 'worker').length;
    const staffPresent = dayRecords.filter((r) => !isWorkerRoleType(r.roleType)).length;
    const workerPresent = dayRecords.filter((r) => isWorkerRoleType(r.roleType)).length;
    return { staffRosterCount, workerRosterCount, staffPresent, workerPresent };
  }, [records, roster, selectedDate]);

  // Exact order lookup maps for preset workers (1..56) and preset staff (1..66)
  const workerOrderMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const w of PRESET_WORKERS_LIST) {
      map.set(normalizeArabicName(w.fullName), w.num);
    }
    return map;
  }, []);

  const staffOrderMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of PRESET_STAFF_LIST) {
      map.set(normalizeArabicName(s.fullName), s.num);
    }
    return map;
  }, []);

  const compareRosterOrder = useMemo(() => {
    return (a: RosterPerson, b: RosterPerson) => {
      const aMap = a.group === 'worker' ? workerOrderMap : staffOrderMap;
      const bMap = b.group === 'worker' ? workerOrderMap : staffOrderMap;
      const aNum = aMap.get(normalizeArabicName(a.fullName));
      const bNum = bMap.get(normalizeArabicName(b.fullName));
      if (aNum !== undefined && bNum !== undefined) return aNum - bNum;
      if (aNum !== undefined) return -1;
      if (bNum !== undefined) return 1;
      return a.id.localeCompare(b.id);
    };
  }, [workerOrderMap, staffOrderMap]);

  // Active group roster + lookup map to today's record
  const groupRoster = useMemo(
    () =>
      roster
        .filter((p) => p.active && p.group === group)
        .sort(compareRosterOrder),
    [roster, group, compareRosterOrder],
  );

  const groupDayRecords = useMemo(
    () =>
      records.filter((r) => {
        if (r.dateKey !== selectedDate) return false;
        return group === 'worker' ? isWorkerRoleType(r.roleType) : !isWorkerRoleType(r.roleType);
      }),
    [records, selectedDate, group],
  );

  const recordByName = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    for (const r of groupDayRecords) {
      const key = normalizeArabicName(r.personName);
      if (!map.has(key)) map.set(key, r);
    }
    return map;
  }, [groupDayRecords]);

  const personByName = useMemo(() => {
    const map = new Map<string, RosterPerson>();
    for (const p of groupRoster) {
      map.set(normalizeArabicName(p.fullName), p);
    }
    return map;
  }, [groupRoster]);

  const getEarlyMinutes = (rec: AttendanceRecord, person?: RosterPerson | null) => {
    if (rec.isLate) return 0;
    const threshold = extractShiftStartTime(person?.shift || activeShiftOverride);
    if (!threshold) return 0;
    return computeEarlyMinutes(rec.checkInTime, threshold);
  };

  const formatStatusCsvLabel = (rec: AttendanceRecord | null, person?: RosterPerson | null) => {
    if (!rec) return 'لم يحضر';
    const earlyMins = getEarlyMinutes(rec, person);
    const arrival = rec.isLate
      ? `تأخير ${rec.lateMinutes} د`
      : earlyMins > 0
        ? `حضور مبكر ${earlyMins} د`
        : 'في الموعد';
    return rec.status === 'out' ? `انصرف (${arrival})` : arrival;
  };

  // Build unified roster rows for the active group
  const rosterRows = useMemo(() => {
    const q = normalizeArabicName(search).toLowerCase();
    return groupRoster
      .map((person) => {
        const rec = recordByName.get(normalizeArabicName(person.fullName)) || null;
        return { person, rec };
      })
      .filter(({ person, rec }) => {
        if (filter === 'absent' && rec) return false;
        if (filter === 'in' && (!rec || rec.status !== 'in')) return false;
        if (filter === 'out' && (!rec || rec.status !== 'out')) return false;
        if (filter === 'late' && (!rec || !rec.isLate)) return false;
        if (filter === 'early' && (!rec || getEarlyMinutes(rec, person) <= 0)) return false;
        if (q) {
          return (
            normalizeArabicName(person.fullName).toLowerCase().includes(q) ||
            person.department.toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [groupRoster, recordByName, filter, search, activeShiftOverride]);

  // Records logged for names NOT currently in the fixed roster (e.g. substitutes/temporary)
  const extraDayRecords = useMemo(() => {
    const q = normalizeArabicName(search).toLowerCase();
    const rosterNames = new Set(groupRoster.map((p) => normalizeArabicName(p.fullName)));
    return groupDayRecords.filter((r) => {
      if (rosterNames.has(normalizeArabicName(r.personName))) return false;
      if (filter === 'absent') return false;
      if (filter === 'in' && r.status !== 'in') return false;
      if (filter === 'out' && r.status !== 'out') return false;
      if (filter === 'late' && !r.isLate) return false;
      if (filter === 'early' && getEarlyMinutes(r) <= 0) return false;
      if (q) {
        return (
          normalizeArabicName(r.personName).toLowerCase().includes(q) ||
          r.department.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [groupDayRecords, groupRoster, filter, search, activeShiftOverride]);

  const groupStats = useMemo(() => {
    const totalRoster = groupRoster.length;
    const present = groupDayRecords.length;
    const inside = groupDayRecords.filter((r) => r.status === 'in').length;
    const out = groupDayRecords.filter((r) => r.status === 'out').length;
    const late = groupDayRecords.filter((r) => r.isLate).length;
    const early = groupDayRecords.filter((r) => {
      const p = personByName.get(normalizeArabicName(r.personName));
      return getEarlyMinutes(r, p) > 0;
    }).length;
    const absent = groupRoster.filter((p) => !recordByName.has(normalizeArabicName(p.fullName))).length;
    const totalOvertimeMins = groupDayRecords.reduce((sum, r) => sum + (r.overtimeMinutes || 0), 0);
    const overtimeCount = groupDayRecords.filter((r) => (r.overtimeMinutes || 0) > 0).length;
    return { totalRoster, present, inside, out, early, late, absent, totalOvertimeMins, overtimeCount };
  }, [groupRoster, groupDayRecords, recordByName, personByName, activeShiftOverride]);

  const handleQuickCheckIn = async (person: RosterPerson) => {
    setBusyId(person.id);
    try {
      const chosenShift = activeShiftOverride || person.shift || '';
      const shiftStart = extractShiftStartTime(chosenShift) || '';
      await onCheckIn({
        personName: person.fullName,
        department: person.department,
        roleType: person.roleType,
        checkInTime: activeTime,
        gate,
        notes: activeShiftOverride ? `الوردية: ${activeShiftOverride}` : '',
        lateThreshold: shiftStart,
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleQuickCheckOut = async (rec: AttendanceRecord) => {
    setBusyId(rec.id);
    try {
      const manualOut = canEditTime && /^\d{2}:\d{2}$/.test(customTime) ? customTime : undefined;
      await onCheckOut(rec, manualOut);
    } finally {
      setBusyId(null);
    }
  };

  const handleTempSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeArabicName(tempName);
    if (cleaned.length < 2) return;
    setSubmittingTemp(true);
    try {
      const dept = tempDept.trim() || (group === 'worker' ? 'العمال والخدمات' : 'الهيئة الإدارية');
      const shiftStart = extractShiftStartTime(tempShift) || '';
      await onCheckIn({
        personName: cleaned,
        department: dept,
        roleType: tempRoleType,
        checkInTime: activeTime,
        gate,
        notes: tempNotes,
        lateThreshold: shiftStart,
      });
      if (saveToRoster) {
        const exists = roster.some(
          (p) => normalizeArabicName(p.fullName) === cleaned && p.group === group,
        );
        if (!exists) {
          await onAddRosterPerson({
            fullName: cleaned,
            department: dept,
            group,
            roleType: tempRoleType,
            phone: '',
            shift: tempShift || undefined,
          });
        }
      }
      setTempName('');
      setTempNotes('');
      setShowTempForm(false);
    } finally {
      setSubmittingTemp(false);
    }
  };

  const handleSingleRosterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeArabicName(rName);
    if (cleaned.length < 2) return;
    setSavingSingle(true);
    try {
      await onAddRosterPerson({
        fullName: cleaned,
        department: rDept.trim() || (rGroup === 'worker' ? 'العمال والخدمات' : 'المدرسة'),
        group: rGroup,
        roleType: rRoleType,
        phone: rPhone.trim(),
        shift: rShift || undefined,
      });
      setRName('');
      setRPhone('');
    } finally {
      setSavingSingle(false);
    }
  };

  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const names = bulkText
      .split('\n')
      .map(normalizeArabicName)
      .filter((n) => n.length >= 2);
    if (names.length === 0) return;

    const existingSet = new Set(
      roster.filter((p) => p.group === bulkGroup).map((p) => normalizeArabicName(p.fullName)),
    );
    const uniqueItems = Array.from(new Set(names))
      .filter((n) => !existingSet.has(n))
      .map((fullName) => ({
        fullName,
        department: bulkDept.trim() || (bulkGroup === 'worker' ? 'العمال والخدمات' : 'المدرسة'),
        group: bulkGroup,
        roleType: bulkRoleType,
      }));

    if (uniqueItems.length === 0) return;
    setSavingBulk(true);
    try {
      await onBulkAddRoster(uniqueItems);
      setBulkText('');
    } finally {
      setSavingBulk(false);
    }
  };

  const handleImportPresetWorkers = async () => {
    setImportingPreset(true);
    try {
      const existingNames = new Set(
        roster.filter((p) => p.group === 'worker').map((p) => normalizeArabicName(p.fullName)),
      );
      const items = PRESET_WORKERS_LIST.filter(
        (w) => !existingNames.has(normalizeArabicName(w.fullName)),
      ).map((w) => ({
        fullName: w.fullName,
        department: w.department || 'العمال والخدمات',
        group: 'worker' as AttendanceGroup,
        roleType: (w.roleType || 'maintenance') as AttendanceRoleType,
      }));
      if (items.length === 0) return;
      await onBulkAddRoster(items);
    } finally {
      setImportingPreset(false);
    }
  };

  const handleImportPresetStaff = async () => {
    setImportingPresetStaff(true);
    try {
      const existingNames = new Set(
        roster.filter((p) => p.group === 'staff').map((p) => normalizeArabicName(p.fullName)),
      );
      const items = PRESET_STAFF_LIST.filter(
        (s) => !existingNames.has(normalizeArabicName(s.fullName)),
      ).map((s) => ({
        fullName: s.fullName,
        department: s.department || 'الموظفون والمعلمون',
        group: 'staff' as AttendanceGroup,
        roleType: (s.roleType || 'staff') as AttendanceRoleType,
      }));
      if (items.length === 0) return;
      await onBulkAddRoster(items);
    } finally {
      setImportingPresetStaff(false);
    }
  };

  const handleImportCompanySecurity = async () => {
    setImportingCompanySec(true);
    try {
      const existingNames = new Set(
        roster.map((p) => normalizeArabicName(p.fullName)),
      );
      const items = COMPANY_SECURITY_LIST.filter(
        (s) => !existingNames.has(normalizeArabicName(s.fullName)),
      ).map((s) => ({
        fullName: s.fullName,
        department: 'أمن الشركة',
        group: 'staff' as AttendanceGroup,
        roleType: 'staff' as AttendanceRoleType,
      }));
      if (items.length === 0) return;
      await onBulkAddRoster(items);
    } finally {
      setImportingCompanySec(false);
    }
  };

  const handleImportPoliceService = async () => {
    setImportingPolice(true);
    try {
      const existingNames = new Set(
        roster.map((p) => normalizeArabicName(p.fullName)),
      );
      const items = POLICE_SERVICE_LIST.filter(
        (s) => !existingNames.has(normalizeArabicName(s.fullName)),
      ).map((s) => ({
        fullName: s.fullName,
        department: 'خدمة الشرطة',
        group: 'staff' as AttendanceGroup,
        roleType: 'staff' as AttendanceRoleType,
      }));
      if (items.length === 0) return;
      await onBulkAddRoster(items);
    } finally {
      setImportingPolice(false);
    }
  };

  const handleExportCsv = () => {
    const fileLabel = group === 'worker' ? 'workers' : 'staff';
    const exportRows: Array<Array<unknown>> = [];

    for (const { person, rec } of rosterRows) {
      const base = [
        selectedDate,
        ATTENDANCE_GROUP_LABELS[group],
        person.fullName,
        person.department,
        ROLE_TYPE_LABELS[person.roleType],
        rec ? rec.checkInTime : '—',
        rec?.checkOutTime || '—',
        rec ? rec.lateMinutes : 0,
        rec ? rec.gate : '—',
        formatStatusCsvLabel(rec, person),
        rec?.earlyReason || '',
        rec?.exitPermitTime || '—',
        rec?.exitReturnTime || '—',
        rec?.exitPermitReason || '',
      ];
      if (group === 'worker') {
        base.push(
          rec && (rec.overtimeMinutes || 0) > 0
            ? Number(((rec.overtimeMinutes || 0) / 60).toFixed(2))
            : 0,
          rec?.overtimeReason || '',
        );
      }
      exportRows.push(base);
    }
    for (const rec of extraDayRecords) {
      const base = [
        selectedDate,
        ATTENDANCE_GROUP_LABELS[group],
        rec.personName,
        rec.department,
        ROLE_TYPE_LABELS[rec.roleType],
        rec.checkInTime,
        rec.checkOutTime || '—',
        rec.lateMinutes,
        rec.gate,
        formatStatusCsvLabel(rec),
        rec.earlyReason || '',
        rec.exitPermitTime || '—',
        rec.exitReturnTime || '—',
        rec.exitPermitReason || '',
      ];
      if (group === 'worker') {
        base.push(
          (rec.overtimeMinutes || 0) > 0 ? Number(((rec.overtimeMinutes || 0) / 60).toFixed(2)) : 0,
          rec.overtimeReason || '',
        );
      }
      exportRows.push(base);
    }

    const headers = [
      'التاريخ',
      'القائمة',
      'الاسم',
      'القسم',
      'الفئة',
      'الحضور',
      'الانصراف',
      'تأخير (د)',
      'البوابة',
      'الحالة',
      'سبب الحضور المبكر',
      'تصريح خروج',
      'وقت العودة',
      'سبب تصريح الخروج',
    ];
    if (group === 'worker') {
      headers.push('أوفر تايم (س)', 'سبب الأوفر تايم');
    }

    downloadCsv(`schutz-attendance-${fileLabel}-${selectedDate}.csv`, headers, exportRows);
  };

  const tempShiftStart = extractShiftStartTime(tempShift) || '';
  const previewLate = tempShiftStart ? computeLateMinutes(activeTime, tempShiftStart) : 0;

  return (
    <div className="space-y-5">
      {/* Top Group Separation Switcher: Workers vs Staff vs Manage Roster */}
      <div className="glass-panel rounded-2xl p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-950/85 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => {
              setShowManageRoster(false);
              switchGroup('worker');
            }}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              !showManageRoster && group === 'worker'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <HardHat className="w-4 h-4" />
            <span>العمال ({summaryCounts.workerPresent}/{summaryCounts.workerRosterCount})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowManageRoster(false);
              switchGroup('staff');
            }}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              !showManageRoster && group === 'staff'
                ? 'bg-teal-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            <span>الموظفون والمعلمون ({summaryCounts.staffPresent}/{summaryCounts.staffRosterCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setShowManageRoster(true)}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              showManageRoster
                ? 'bg-amber-400 text-slate-950'
                : 'text-amber-300 hover:bg-slate-800'
            }`}
          >
            <ListPlus className="w-4 h-4" />
            <span>إدارة القائمة الثابتة</span>
          </button>
        </div>

        {!showManageRoster && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-slate-950/90 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-mono text-white outline-none"
            />
            <button
              type="button"
              onClick={() => setShowTempForm((v) => !v)}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-teal-400" />
              <span>تسجيل اسم جديد</span>
            </button>
          </div>
        )}
      </div>

      {/* ============================
          MANAGE FIXED ROSTER PANEL
         ============================ */}
      {showManageRoster ? (
        <div className="space-y-5">
          {/* Quick one-click import cards for preset workers (56) and staff (66) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="glass-panel rounded-2xl p-5 border border-sky-500/35 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <HardHat className="w-5 h-5 text-sky-400" />
                  <span>قائمة العمال المعتمدة ({PRESET_WORKERS_LIST.length} اسماً)</span>
                </h3>
                <p className="text-xs text-slate-300">
                  من رامي فوزي شحاته حتى جورج زكريا ابراهيم وهبه بنفس الترتيب دون تكرار.
                </p>
              </div>
              <button
                type="button"
                disabled={importingPreset}
                onClick={handleImportPresetWorkers}
                className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-slate-950 font-extrabold text-xs flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>
                  {importingPreset
                    ? 'جاري الاستيراد...'
                    : summaryCounts.workerRosterCount >= PRESET_WORKERS_LIST.length
                      ? `تحديث قائمة العمال (${PRESET_WORKERS_LIST.length})`
                      : `استيراد / تحديث العمال (${PRESET_WORKERS_LIST.length})`}
                </span>
              </button>
            </div>

            <div className="glass-panel rounded-2xl p-5 border border-teal-500/35 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-teal-400" />
                  <span>قائمة الموظفين والمعلمين المعتمدة ({PRESET_STAFF_LIST.length} اسماً)</span>
                </h3>
                <p className="text-xs text-slate-300">
                  من أ /عبد الوهاب حتى ليلي سعيد (KAS) بنفس الترتيب دون تكرار.
                </p>
              </div>
              <button
                type="button"
                disabled={importingPresetStaff}
                onClick={handleImportPresetStaff}
                className="px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-60 text-slate-950 font-extrabold text-xs flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>
                  {importingPresetStaff
                    ? 'جاري الاستيراد...'
                    : summaryCounts.staffRosterCount >= PRESET_STAFF_LIST.length
                      ? `تحديث قائمة الموظفين (${PRESET_STAFF_LIST.length})`
                      : `استيراد / تحديث الموظفين (${PRESET_STAFF_LIST.length})`}
                </span>
              </button>
            </div>

            <div className="glass-panel rounded-2xl p-5 border border-amber-500/35 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-amber-300" />
                  <span>قائمة أمن الشركة ({COMPANY_SECURITY_LIST.length} أسماء)</span>
                </h3>
                <p className="text-xs text-slate-300">
                  عبدالكريم جابر · بهاءالدين ابراهيم · ياسر حلمي · مصطفي محمد · محمد عبدالجواد · أحمد محمد حمزاوي · أيسر عطانه
                </p>
              </div>
              <button
                type="button"
                disabled={importingCompanySec}
                onClick={handleImportCompanySecurity}
                className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-extrabold text-xs flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>
                  {importingCompanySec
                    ? 'جاري الاستيراد...'
                    : `استيراد أمن الشركة (${COMPANY_SECURITY_LIST.length})`}
                </span>
              </button>
            </div>

            <div className="glass-panel rounded-2xl p-5 border border-indigo-500/35 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-indigo-300" />
                  <span>قائمة خدمة الشرطة ({POLICE_SERVICE_LIST.length} أسماء)</span>
                </h3>
                <p className="text-xs text-slate-300">
                  حبشي محمود · محمد حمدي · احمد سعيد · السيد عبدالعليم · عمر أشرف · خالد عجمى · اكرم شعبان محمد
                </p>
              </div>
              <button
                type="button"
                disabled={importingPolice}
                onClick={handleImportPoliceService}
                className="px-4 py-2.5 rounded-xl bg-indigo-400 hover:bg-indigo-300 disabled:opacity-60 text-slate-950 font-extrabold text-xs flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>
                  {importingPolice
                    ? 'جاري الاستيراد...'
                    : `استيراد خدمة الشرطة (${POLICE_SERVICE_LIST.length})`}
                </span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Add single permanent person */}
            <form onSubmit={handleSingleRosterSubmit} className="glass-panel rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-teal-400" />
                <span>إضافة اسم واحد للقائمة الثابتة</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={rName}
                  onChange={(e) => setRName(e.target.value)}
                  placeholder="الاسم الكامل *"
                  className="sm:col-span-2 bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
                />
                <select
                  value={rGroup}
                  onChange={(e) => {
                    const g = e.target.value as AttendanceGroup;
                    setRGroup(g);
                    setRRoleType(g === 'worker' ? 'maintenance' : 'teacher');
                  }}
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
                >
                  <option value="staff">موظفون ومعلمون</option>
                  <option value="worker">عمال وصيانة وسائقون</option>
                </select>
                <select
                  value={rRoleType}
                  onChange={(e) => setRRoleType(e.target.value as AttendanceRoleType)}
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
                >
                  {GROUP_ROLE_TYPES[rGroup].map((rt) => (
                    <option key={rt} value={rt}>
                      {ROLE_TYPE_LABELS[rt]}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  maxLength={80}
                  value={rDept}
                  onChange={(e) => setRDept(e.target.value)}
                  placeholder="القسم (مثال: الثانوي / النظافة)"
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
                />
                <input
                  type="tel"
                  maxLength={32}
                  value={rPhone}
                  onChange={(e) => setRPhone(e.target.value)}
                  placeholder="الهاتف (اختياري)"
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs font-mono text-white outline-none"
                />
                <select
                  value={rShift}
                  onChange={(e) => setRShift(e.target.value)}
                  className="sm:col-span-2 bg-slate-950 border border-sky-500/40 focus:border-sky-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
                >
                  <option value="">بدون وردية محددة (لا يُحتسب تأخير)</option>
                  {settings.shifts.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={savingSingle}
                className="w-full py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-60 text-slate-950 font-extrabold text-xs cursor-pointer"
              >
                {savingSingle ? 'جاري الحفظ...' : 'إضافة للقائمة الثابتة'}
              </button>
            </form>

            {/* Bulk paste list */}
            <form onSubmit={handleBulkSubmit} className="glass-panel rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-300" />
                <span>لصق واستيراد قائمة أسماء دفعة واحدة</span>
              </h3>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={bulkGroup}
                  onChange={(e) => {
                    const g = e.target.value as AttendanceGroup;
                    setBulkGroup(g);
                    setBulkRoleType(g === 'worker' ? 'maintenance' : 'teacher');
                  }}
                  className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-xs text-white outline-none"
                >
                  <option value="staff">موظفون ومعلمون</option>
                  <option value="worker">عمال</option>
                </select>
                <select
                  value={bulkRoleType}
                  onChange={(e) => setBulkRoleType(e.target.value as AttendanceRoleType)}
                  className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-xs text-white outline-none"
                >
                  {GROUP_ROLE_TYPES[bulkGroup].map((rt) => (
                    <option key={rt} value={rt}>
                      {ROLE_TYPE_LABELS[rt]}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  maxLength={80}
                  value={bulkDept}
                  onChange={(e) => setBulkDept(e.target.value)}
                  placeholder="القسم"
                  className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-xs text-white outline-none"
                />
              </div>
              <textarea
                rows={4}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={'الصق الأسماء (اسم في كل سطر — يُحذف الترقيم والتطويل تلقائياً):\n1\tأحمد محمد علي\n2\tسارة محمود حسن'}
                className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl p-3 text-xs text-white outline-none resize-none"
              />
              <button
                type="submit"
                disabled={savingBulk}
                className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-extrabold text-xs cursor-pointer"
              >
                {savingBulk ? 'جاري الاستيراد...' : 'حفظ الأسماء في القائمة الثابتة'}
              </button>
            </form>
          </div>

          {/* Current roster summary lists */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {(['worker', 'staff'] as AttendanceGroup[]).map((g) => {
              const items = roster
                .filter((p) => p.group === g && p.active)
                .sort(compareRosterOrder);
              return (
                <div key={g} className="glass-panel rounded-2xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-800/80 flex items-center justify-between">
                    <h4 className="text-xs font-extrabold text-white">
                      {ATTENDANCE_GROUP_LABELS[g]} ({items.length})
                    </h4>
                  </div>
                  {items.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">
                      القائمة فارغة حالياً.
                    </div>
                  ) : (
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-800/60">
                      {items.map((p, idx) => (
                        <div
                          key={p.id}
                          className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs hover:bg-slate-800/30"
                        >
                          <div className="min-w-0">
                            <span className="font-mono text-slate-500 ml-2">{idx + 1}.</span>
                            <span className="font-bold text-slate-100">{p.fullName}</span>
                            <span className="text-[11px] text-slate-400 mr-2">
                              · {p.department}
                              {p.shift ? ` · ${p.shift}` : ''}
                            </span>
                          </div>
                          {isAdmin && (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => openEditPerson(p)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-amber-500/10 cursor-pointer"
                                title="تعديل البيانات والمسمى الوظيفي"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteRosterPerson(p)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                                title="حذف من القائمة"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* ============================
           DAILY FIXED ROSTER CHECK-IN
           ============================ */
        <div className="space-y-4">
          {/* Prompt to import preset workers if Workers list is empty */}
          {group === 'worker' && groupRoster.length === 0 && (
            <div className="glass-panel rounded-2xl p-5 border border-sky-500/40 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-extrabold text-white">
                  قائمة العمال الثابتة غير مستوردة بعد
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  اضغط لاستيراد أسماء العمال الـ {PRESET_WORKERS_LIST.length} كاملة بنفس الترتيب وتسجيل الحضور والانصراف بنقرة واحدة يومياً.
                </p>
              </div>
              <button
                type="button"
                disabled={importingPreset}
                onClick={handleImportPresetWorkers}
                className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-slate-950 font-extrabold text-xs flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>{importingPreset ? 'جاري الاستيراد...' : `استيراد قائمة العمال (${PRESET_WORKERS_LIST.length} اسم)`}</span>
              </button>
            </div>
          )}

          {/* Prompt to import preset 66 staff/teachers if Staff list is empty */}
          {group === 'staff' && groupRoster.length === 0 && (
            <div className="glass-panel rounded-2xl p-5 border border-teal-500/40 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-extrabold text-white">
                  قائمة الموظفين والمعلمين الثابتة غير مستوردة بعد
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  اضغط لاستيراد أسماء الموظفين والمعلمين الـ {PRESET_STAFF_LIST.length} كاملة بنفس الترتيب وتسجيل الحضور والانصراف بنقرة واحدة يومياً.
                </p>
              </div>
              <button
                type="button"
                disabled={importingPresetStaff}
                onClick={handleImportPresetStaff}
                className="px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-60 text-slate-950 font-extrabold text-xs flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>{importingPresetStaff ? 'جاري الاستيراد...' : `استيراد قائمة الموظفين والمعلمين (${PRESET_STAFF_LIST.length} اسم)`}</span>
              </button>
            </div>
          )}

          {/* Optional one-off / new name check-in drawer */}
          {showTempForm && (
            <form
              onSubmit={handleTempSubmit}
              className="glass-panel rounded-2xl p-5 border border-teal-500/35 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-white">
                  تسجيل حضور ({ATTENDANCE_GROUP_LABELS[group]}) — اسم غير مدرج بالقائمة
                </h3>
                {previewLate > 0 && tempShiftStart && (
                  <span className="text-xs font-bold text-amber-300 flex items-center gap-1 tabular-nums">
                    <ClockAlert className="w-4 h-4" />
                    تأخير {previewLate} د (عن {tempShiftStart})
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                  placeholder="الاسم الكامل *"
                  className="bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
                />
                <input
                  type="text"
                  maxLength={80}
                  value={tempDept}
                  onChange={(e) => setTempDept(e.target.value)}
                  placeholder={group === 'worker' ? 'العمال والخدمات' : 'القسم / المرحلة'}
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
                />
                <select
                  value={tempRoleType}
                  onChange={(e) => setTempRoleType(e.target.value as AttendanceRoleType)}
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
                >
                  {GROUP_ROLE_TYPES[group].map((rt) => (
                    <option key={rt} value={rt}>
                      {ROLE_TYPE_LABELS[rt]}
                    </option>
                  ))}
                </select>
                <select
                  value={tempShift}
                  onChange={(e) => setTempShift(e.target.value)}
                  className="bg-slate-950 border border-sky-500/40 focus:border-sky-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
                >
                  <option value="">بدون وردية (بدون تأخير)</option>
                  {settings.shifts.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  maxLength={400}
                  value={tempNotes}
                  onChange={(e) => setTempNotes(e.target.value)}
                  placeholder="ملاحظات (اختياري)"
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveToRoster}
                    onChange={(e) => setSaveToRoster(e.target.checked)}
                    className="rounded accent-teal-500"
                  />
                  <span>حفظ هذا الاسم ضمن القائمة الثابتة تلقائياً</span>
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowTempForm(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={submittingTemp}
                    className="px-5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-extrabold text-xs cursor-pointer"
                  >
                    {submittingTemp ? 'جاري الحفظ...' : 'تسجيل حضور'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Active Group KPIs */}
          <div className={`grid grid-cols-2 ${group === 'worker' ? 'sm:grid-cols-6' : 'sm:grid-cols-5'} gap-3`}>
            <div className="glass-panel rounded-2xl p-3.5">
              <div className="text-[11px] text-slate-400">إجمالي القائمة</div>
              <div className="text-xl font-black font-mono tabular-nums text-white mt-0.5">
                {groupStats.totalRoster}
              </div>
            </div>
            <div className="glass-panel rounded-2xl p-3.5">
              <div className="text-[11px] text-slate-400">حضور اليوم</div>
              <div className="text-xl font-black font-mono tabular-nums text-teal-400 mt-0.5">
                {groupStats.present}
              </div>
            </div>
            <div className="glass-panel rounded-2xl p-3.5">
              <div className="text-[11px] text-slate-400">متواجد بالداخل</div>
              <div className="text-xl font-black font-mono tabular-nums text-sky-400 mt-0.5">
                {groupStats.inside}
              </div>
            </div>
            <div className="glass-panel rounded-2xl p-3.5">
              <div className="text-[11px] text-slate-400">متأخرون (حسب الوردية)</div>
              <div className="text-xl font-black font-mono tabular-nums text-amber-400 mt-0.5">
                {groupStats.late}
              </div>
            </div>
            <div className="glass-panel rounded-2xl p-3.5">
              <div className="text-[11px] text-slate-400">لم يحضر بعد</div>
              <div className="text-xl font-black font-mono tabular-nums text-slate-300 mt-0.5">
                {groupStats.absent}
              </div>
            </div>
            {group === 'worker' && (
              <div className="glass-panel rounded-2xl p-3.5 border border-amber-400/25">
                <div className="text-[11px] text-amber-300/90">أوفر تايم ({groupStats.overtimeCount})</div>
                <div className="text-xl font-black font-mono tabular-nums text-amber-400 mt-0.5">
                  {groupStats.totalOvertimeMins > 0 ? formatOvertime(groupStats.totalOvertimeMins) : '0 س'}
                </div>
              </div>
            )}
          </div>

          {/* Fixed Roster Check-In Toolbar & Table */}
          <div className="glass-panel rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-slate-950/80 rounded-xl border border-slate-800 overflow-x-auto max-w-full">
                {(
                  [
                    { id: 'all', label: `الكل (${groupStats.totalRoster})` },
                    { id: 'absent', label: `لم يحضر (${groupStats.absent})` },
                    { id: 'in', label: `متواجد (${groupStats.inside})` },
                    { id: 'early', label: `حضور مبكر (${groupStats.early})` },
                    { id: 'late', label: `تأخير (${groupStats.late})` },
                    { id: 'out', label: `انصرف (${groupStats.out})` },
                  ] as Array<{ id: StatusFilter; label: string }>
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFilter(item.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                      filter === item.id ? 'bg-teal-500 text-slate-950' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Per-shift lateness mode selector */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="font-bold text-sky-300 shrink-0">احتساب التأخير حسب الوردية:</span>
                <button
                  type="button"
                  onClick={() => setActiveShiftOverride('')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                    !activeShiftOverride
                      ? 'bg-sky-400 text-slate-950'
                      : 'bg-slate-950 border border-slate-700 text-slate-300 hover:border-sky-400/60'
                  }`}
                >
                  وردية كل شخص
                </button>
                {settings.shifts.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setActiveShiftOverride(s)}
                    className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                      activeShiftOverride === s
                        ? 'bg-sky-400 text-slate-950'
                        : 'bg-slate-950 border border-slate-700 text-slate-300 hover:border-sky-400/60'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {canEditTime ? (
                  <div className="flex items-center gap-1.5 text-[11px] text-amber-300 font-semibold">
                    <Clock className="w-3.5 h-3.5" />
                    <span>وقت يدوي:</span>
                    <input
                      type="time"
                      value={customTime}
                      onChange={(e) => setCustomTime(e.target.value)}
                      title="اتركه فارغاً لاستخدام التوقيت الحالي تلقائياً (متاح للمشرف وغرفة التحكم فقط)"
                      className="bg-slate-950/90 border border-amber-500/50 focus:border-amber-400 rounded-xl px-2 py-1.5 text-xs font-mono text-white outline-none"
                    />
                    {customTime && (
                      <button
                        type="button"
                        onClick={() => setCustomTime('')}
                        className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                        title="العودة للوقت التلقائي الآن"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ) : (
                  <div
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-950/70 border border-slate-800 text-[11px] text-slate-400 font-mono tabular-nums"
                    title="إدخال أو تعديل الوقت يدوياً متاح للمشرف وغرفة التحكم فقط"
                  >
                    <Lock className="w-3 h-3 text-slate-500" />
                    <span>الوقت تلقائي: {nowTimeStr}</span>
                  </div>
                )}
                <select
                  value={gate}
                  onChange={(e) => setGate(e.target.value)}
                  className="bg-slate-950/90 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white outline-none"
                >
                  {settings.gates.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="ابحث بالاسم..."
                    className="bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl pr-8 pl-3 py-1.5 text-xs text-white outline-none w-44"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-teal-400" />
                  <span>CSV</span>
                </button>
              </div>
            </div>

            {rosterRows.length === 0 && extraDayRecords.length === 0 ? (
              <div className="p-10 text-center text-slate-400 text-xs space-y-2">
                <p>
                  {groupRoster.length === 0
                    ? group === 'staff'
                      ? 'لا توجد أسماء موظفين ومعلمين في القائمة الثابتة بعد.'
                      : 'لا توجد أسماء عمال في القائمة الثابتة بعد.'
                    : 'لا توجد نتائج مطابقة للبحث أو الفلتر المحدد.'}
                </p>
                {groupRoster.length === 0 && (
                  <button
                    type="button"
                    onClick={() => setShowManageRoster(true)}
                    className="text-amber-300 hover:text-amber-200 font-bold cursor-pointer"
                  >
                    إدارة القائمة الثابتة واستيراد الأسماء
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800/80">
                    <tr>
                      <th className="py-3 px-4 font-semibold w-10">#</th>
                      <th className="py-3 px-3 font-semibold">الاسم والمسمى الوظيفي</th>
                      <th className="py-3 px-3 font-semibold">الحضور</th>
                      <th className="py-3 px-3 font-semibold">الانصراف</th>
                      <th className="py-3 px-3 font-semibold">الحالة</th>
                      <th className="py-3 px-3 font-semibold">تصريح خروج وعودة والسبب</th>
                      {group === 'worker' && (
                        <th className="py-3 px-3 font-semibold">الأوفر تايم والسبب</th>
                      )}
                      <th className="py-3 px-4 font-semibold text-left">تسجيل سريع</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {rosterRows.map(({ person, rec }, idx) => {
                      const isBusy = busyId === person.id || (rec && busyId === rec.id);
                      return (
                        <tr
                          key={person.id}
                          className={
                            rec?.status === 'in'
                              ? 'bg-teal-950/15 hover:bg-teal-950/25'
                              : rec?.status === 'out'
                                ? 'bg-slate-900/40 hover:bg-slate-800/35'
                                : 'hover:bg-slate-800/35'
                          }
                        >
                          <td className="py-2.5 px-4 font-mono text-slate-500 tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-slate-100">{person.fullName}</div>
                            <div className="text-[11px] text-slate-400">
                              {person.department} · {ROLE_TYPE_LABELS[person.roleType]}
                              {person.shift ? (
                                <span className="text-sky-300/90 mr-1.5">· الوردية: {person.shift}</span>
                              ) : (
                                <span className="text-slate-500 mr-1.5">· بدون وردية</span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 font-mono tabular-nums text-teal-300 whitespace-nowrap">
                            {rec ? rec.checkInTime : '—'}
                          </td>
                          <td className="py-2.5 px-3 font-mono tabular-nums text-slate-300 whitespace-nowrap">
                            {rec?.checkOutTime || '—'}
                          </td>
                          <td className="py-2.5 px-3 max-w-[200px]">
                            {!rec ? (
                              <span className="text-slate-500">لم يحضر</span>
                            ) : (() => {
                              const earlyMins = getEarlyMinutes(rec, person);
                              if (rec.status === 'out') {
                                return (
                                  <div className="space-y-0.5">
                                    <div className="font-semibold tabular-nums whitespace-nowrap">
                                      <span className="text-emerald-400">انصرف</span>
                                      {rec.isLate ? (
                                        <span className="text-amber-400 mr-1.5">· تأخير {rec.lateMinutes} د</span>
                                      ) : earlyMins > 0 ? (
                                        <span className="text-sky-300 mr-1.5">· حضور مبكر {earlyMins} د</span>
                                      ) : (
                                        <span className="text-slate-400 mr-1.5">· في الموعد</span>
                                      )}
                                    </div>
                                    {earlyMins > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => openEarlyReasonModal(rec, earlyMins)}
                                        className="block text-right text-[11px] text-sky-300/85 hover:text-sky-200 truncate max-w-[185px] cursor-pointer"
                                        title={rec.earlyReason || 'إضافة سبب الحضور المبكر'}
                                      >
                                        {rec.earlyReason ? `السبب: ${rec.earlyReason}` : '+ سبب الحضور المبكر'}
                                      </button>
                                    )}
                                  </div>
                                );
                              }
                              if (rec.isLate) {
                                return (
                                  <span className="text-amber-400 font-bold tabular-nums whitespace-nowrap">
                                    تأخير {rec.lateMinutes} د
                                  </span>
                                );
                              }
                              if (earlyMins > 0) {
                                return (
                                  <div className="space-y-0.5">
                                    <div className="text-sky-300 font-bold tabular-nums whitespace-nowrap">
                                      حضور مبكر {earlyMins} د
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => openEarlyReasonModal(rec, earlyMins)}
                                      className="block text-right text-[11px] text-sky-300/85 hover:text-sky-200 truncate max-w-[185px] cursor-pointer"
                                      title={rec.earlyReason || 'إضافة سبب الحضور المبكر'}
                                    >
                                      {rec.earlyReason ? `السبب: ${rec.earlyReason}` : '+ سبب الحضور المبكر'}
                                    </button>
                                  </div>
                                );
                              }
                              return <span className="text-teal-300 font-bold whitespace-nowrap">في الموعد</span>;
                            })()}
                          </td>
                          <td className="py-2.5 px-3 max-w-[220px]">
                            {(() => {
                              const liveMission = rec
                                ? findActiveVehicleMissionForPerson(rec.personName, vehiclePermits)
                                : null;
                              const missionPill = liveMission ? (
                                <div className="mb-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-violet-500/20 border border-violet-400/40 text-violet-200 text-[10px] font-bold whitespace-nowrap">
                                  <span>
                                    مأمورية سيارة {liveMission.vehiclePlate || ''}
                                    {liveMission.companyOrRelation
                                      ? ` (${liveMission.companyOrRelation})`
                                      : ''}
                                  </span>
                                </div>
                              ) : null;

                              if (!rec) return <span className="text-slate-600">—</span>;
                              if (rec.exitPermitTime) {
                                return (
                                  <div className="space-y-1">
                                    {missionPill}
                                    <button
                                      type="button"
                                      onClick={() => openExitPermitModal(rec)}
                                      className="text-right block max-w-full cursor-pointer group"
                                      title={rec.exitPermitReason || 'تعديل تصريح الخروج والعودة'}
                                    >
                                      <div className="inline-flex items-center gap-1 font-mono tabular-nums font-bold text-[11px] whitespace-nowrap">
                                        <DoorOpen className={`w-3.5 h-3.5 shrink-0 ${rec.exitReturnTime ? 'text-emerald-400' : 'text-amber-300'}`} />
                                        {rec.exitReturnTime ? (
                                          <span className="text-emerald-300 group-hover:text-emerald-200">
                                            {rec.exitPermitTime} ← {rec.exitReturnTime}
                                          </span>
                                        ) : (
                                          <span className="text-amber-300 group-hover:text-amber-200">
                                            خروج {rec.exitPermitTime}
                                          </span>
                                        )}
                                      </div>
                                      {rec.exitPermitReason && (
                                        <div className="text-[11px] text-slate-300 truncate max-w-[195px]">
                                          {rec.exitPermitReason}
                                        </div>
                                      )}
                                    </button>
                                    {!rec.exitReturnTime && (
                                      <button
                                        type="button"
                                        disabled={Boolean(isBusy)}
                                        onClick={() => handleQuickExitReturn(rec)}
                                        className="px-2 py-0.5 rounded-md bg-emerald-600/20 hover:bg-emerald-600 border border-emerald-500/40 text-emerald-300 hover:text-white text-[10px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition disabled:opacity-50"
                                      >
                                        <RotateCcw className="w-3 h-3" />
                                        <span>تسجيل عودة</span>
                                      </button>
                                    )}
                                  </div>
                                );
                              }
                              return (
                                <div className="space-y-1">
                                  {missionPill}
                                  <button
                                    type="button"
                                    onClick={() => openExitPermitModal(rec)}
                                    className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-violet-500/20 text-slate-300 hover:text-violet-200 text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition"
                                  >
                                    <DoorOpen className="w-3 h-3" />
                                    <span>+ تصريح خروج</span>
                                  </button>
                                </div>
                              );
                            })()}
                          </td>
                          {group === 'worker' && (
                            <td className="py-2.5 px-3 max-w-[200px]">
                              {!rec ? (
                                <span className="text-slate-600">—</span>
                              ) : (rec.overtimeMinutes || 0) > 0 ? (
                                <button
                                  type="button"
                                  onClick={() => openOvertimeModal(rec)}
                                  className="text-right group cursor-pointer max-w-full"
                                  title={rec.overtimeReason || 'تعديل الأوفر تايم'}
                                >
                                  <div className="inline-flex items-center gap-1 text-amber-300 group-hover:text-amber-200 font-extrabold font-mono tabular-nums">
                                    <Timer className="w-3.5 h-3.5 shrink-0" />
                                    <span>{formatOvertime(rec.overtimeMinutes)}</span>
                                  </div>
                                  {rec.overtimeReason && (
                                    <div className="text-[11px] text-slate-300 truncate max-w-[180px]">
                                      {rec.overtimeReason}
                                    </div>
                                  )}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => openOvertimeModal(rec)}
                                  className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-amber-500/20 text-slate-300 hover:text-amber-300 text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition"
                                >
                                  <Timer className="w-3 h-3" />
                                  <span>+ أوفر تايم</span>
                                </button>
                              )}
                            </td>
                          )}
                          <td className="py-2.5 px-4 text-left whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              {!rec ? (
                                <button
                                  type="button"
                                  disabled={Boolean(isBusy)}
                                  onClick={() => handleQuickCheckIn(person)}
                                  className="px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-950 text-[11px] font-extrabold transition flex items-center gap-1 cursor-pointer"
                                >
                                  <UserCheck className="w-3.5 h-3.5" />
                                  <span>{isBusy ? '...' : 'حضور'}</span>
                                </button>
                              ) : rec.status === 'in' ? (
                                <button
                                  type="button"
                                  disabled={Boolean(isBusy)}
                                  onClick={() => handleQuickCheckOut(rec)}
                                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-emerald-600 text-emerald-300 hover:text-white disabled:opacity-50 text-[11px] font-bold transition flex items-center gap-1 cursor-pointer"
                                >
                                  <LogOut className="w-3.5 h-3.5" />
                                  <span>{isBusy ? '...' : 'انصراف'}</span>
                                </button>
                              ) : (
                                <span className="text-[11px] text-emerald-400/80 flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>مكتمل</span>
                                </span>
                              )}
                              {rec && canEditTime && (
                                <button
                                  type="button"
                                  onClick={() => openEditTimeModal(rec, person)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-sky-300 hover:bg-sky-500/10 cursor-pointer"
                                  title="تعديل الوقت يدوياً (المشرف وغرفة التحكم)"
                                >
                                  <Clock className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => openEditPerson(person)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-amber-500/10 cursor-pointer"
                                  title="تعديل البيانات والمسمى الوظيفي"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {rec && isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => onDelete(rec)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                                  title="حذف سجل اليوم"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}

                    {/* Extra non-roster check-ins for the same day/group */}
                    {extraDayRecords.map((rec, idx) => (
                      <tr key={rec.id} className="bg-amber-950/10 hover:bg-amber-950/20">
                        <td className="py-2.5 px-4 font-mono text-amber-400/80 tabular-nums">
                          +{idx + 1}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-slate-100">{rec.personName}</div>
                          <div className="text-[11px] text-amber-200/80">
                            {rec.department} · خارج القائمة الثابتة
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums text-teal-300 whitespace-nowrap">
                          {rec.checkInTime}
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums text-slate-300 whitespace-nowrap">
                          {rec.checkOutTime || '—'}
                        </td>
                        <td className="py-2.5 px-3 max-w-[200px]">
                          {(() => {
                            const earlyMins = getEarlyMinutes(rec);
                            if (rec.status === 'out') {
                              return (
                                <div className="space-y-0.5">
                                  <div className="font-semibold tabular-nums whitespace-nowrap">
                                    <span className="text-emerald-400">انصرف</span>
                                    {rec.isLate ? (
                                      <span className="text-amber-400 mr-1.5">· تأخير {rec.lateMinutes} د</span>
                                    ) : earlyMins > 0 ? (
                                      <span className="text-sky-300 mr-1.5">· حضور مبكر {earlyMins} د</span>
                                    ) : (
                                      <span className="text-slate-400 mr-1.5">· في الموعد</span>
                                    )}
                                  </div>
                                  {earlyMins > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => openEarlyReasonModal(rec, earlyMins)}
                                      className="block text-right text-[11px] text-sky-300/85 hover:text-sky-200 truncate max-w-[185px] cursor-pointer"
                                      title={rec.earlyReason || 'إضافة سبب الحضور المبكر'}
                                    >
                                      {rec.earlyReason ? `السبب: ${rec.earlyReason}` : '+ سبب الحضور المبكر'}
                                    </button>
                                  )}
                                </div>
                              );
                            }
                            if (rec.isLate) {
                              return (
                                <span className="text-amber-400 font-bold tabular-nums whitespace-nowrap">
                                  تأخير {rec.lateMinutes} د
                                </span>
                              );
                            }
                            if (earlyMins > 0) {
                              return (
                                <div className="space-y-0.5">
                                  <div className="text-sky-300 font-bold tabular-nums whitespace-nowrap">
                                    حضور مبكر {earlyMins} د
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => openEarlyReasonModal(rec, earlyMins)}
                                    className="block text-right text-[11px] text-sky-300/85 hover:text-sky-200 truncate max-w-[185px] cursor-pointer"
                                    title={rec.earlyReason || 'إضافة سبب الحضور المبكر'}
                                  >
                                    {rec.earlyReason ? `السبب: ${rec.earlyReason}` : '+ سبب الحضور المبكر'}
                                  </button>
                                </div>
                              );
                            }
                            return <span className="text-emerald-400 font-semibold whitespace-nowrap">في الموعد</span>;
                          })()}
                        </td>
                        <td className="py-2.5 px-3 max-w-[220px]">
                          {(() => {
                            const liveMission = findActiveVehicleMissionForPerson(
                              rec.personName,
                              vehiclePermits,
                            );
                            const missionPill = liveMission ? (
                              <div className="mb-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-violet-500/20 border border-violet-400/40 text-violet-200 text-[10px] font-bold whitespace-nowrap">
                                <span>
                                  مأمورية سيارة {liveMission.vehiclePlate || ''}
                                  {liveMission.companyOrRelation
                                    ? ` (${liveMission.companyOrRelation})`
                                    : ''}
                                </span>
                              </div>
                            ) : null;

                            if (rec.exitPermitTime) {
                              return (
                                <div className="space-y-1">
                                  {missionPill}
                                  <button
                                    type="button"
                                    onClick={() => openExitPermitModal(rec)}
                                    className="text-right block max-w-full cursor-pointer group"
                                    title={rec.exitPermitReason || 'تعديل تصريح الخروج والعودة'}
                                  >
                                    <div className="inline-flex items-center gap-1 font-mono tabular-nums font-bold text-[11px] whitespace-nowrap">
                                      <DoorOpen className={`w-3.5 h-3.5 shrink-0 ${rec.exitReturnTime ? 'text-emerald-400' : 'text-amber-300'}`} />
                                      {rec.exitReturnTime ? (
                                        <span className="text-emerald-300 group-hover:text-emerald-200">
                                          {rec.exitPermitTime} ← {rec.exitReturnTime}
                                        </span>
                                      ) : (
                                        <span className="text-amber-300 group-hover:text-amber-200">
                                          خروج {rec.exitPermitTime}
                                        </span>
                                      )}
                                    </div>
                                    {rec.exitPermitReason && (
                                      <div className="text-[11px] text-slate-300 truncate max-w-[195px]">
                                        {rec.exitPermitReason}
                                      </div>
                                    )}
                                  </button>
                                  {!rec.exitReturnTime && (
                                    <button
                                      type="button"
                                      disabled={busyId === rec.id}
                                      onClick={() => handleQuickExitReturn(rec)}
                                      className="px-2 py-0.5 rounded-md bg-emerald-600/20 hover:bg-emerald-600 border border-emerald-500/40 text-emerald-300 hover:text-white text-[10px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition disabled:opacity-50"
                                    >
                                      <RotateCcw className="w-3 h-3" />
                                      <span>تسجيل عودة</span>
                                    </button>
                                  )}
                                </div>
                              );
                            }
                            return (
                              <div className="space-y-1">
                                {missionPill}
                                <button
                                  type="button"
                                  onClick={() => openExitPermitModal(rec)}
                                  className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-violet-500/20 text-slate-300 hover:text-violet-200 text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition"
                                >
                                  <DoorOpen className="w-3 h-3" />
                                  <span>+ تصريح خروج</span>
                                </button>
                              </div>
                            );
                          })()}
                        </td>
                        {group === 'worker' && (
                          <td className="py-2.5 px-3 max-w-[200px]">
                            {(rec.overtimeMinutes || 0) > 0 ? (
                              <button
                                type="button"
                                onClick={() => openOvertimeModal(rec)}
                                className="text-right group cursor-pointer max-w-full"
                                title={rec.overtimeReason || 'تعديل الأوفر تايم'}
                              >
                                <div className="inline-flex items-center gap-1 text-amber-300 group-hover:text-amber-200 font-extrabold font-mono tabular-nums">
                                  <Timer className="w-3.5 h-3.5 shrink-0" />
                                  <span>{formatOvertime(rec.overtimeMinutes)}</span>
                                </div>
                                {rec.overtimeReason && (
                                  <div className="text-[11px] text-slate-300 truncate max-w-[180px]">
                                    {rec.overtimeReason}
                                  </div>
                                )}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openOvertimeModal(rec)}
                                className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-amber-500/20 text-slate-300 hover:text-amber-300 text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition"
                              >
                                <Timer className="w-3 h-3" />
                                <span>+ أوفر تايم</span>
                              </button>
                            )}
                          </td>
                        )}
                        <td className="py-2.5 px-4 text-left whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            {rec.status === 'in' ? (
                              <button
                                type="button"
                                onClick={() => handleQuickCheckOut(rec)}
                                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-emerald-600 text-emerald-300 hover:text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <LogOut className="w-3.5 h-3.5" />
                                <span>انصراف</span>
                              </button>
                            ) : (
                              <span className="text-[11px] text-slate-500">مكتمل</span>
                            )}
                            {canEditTime && (
                              <button
                                type="button"
                                onClick={() => openEditTimeModal(rec, null)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-sky-300 hover:bg-sky-500/10 cursor-pointer"
                                title="تعديل الوقت يدوياً (المشرف وغرفة التحكم)"
                              >
                                <Clock className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => onDelete(rec)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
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
        </div>
      )}

      {/* Edit Roster Person / Job Title Modal */}
      {editingPerson && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => !savingEdit && setEditingPerson(null)}
        >
          <form
            onSubmit={handleEditSubmit}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-2xl p-6 max-w-md w-full space-y-4 border border-amber-400/35"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2 text-amber-300">
                <Pencil className="w-4 h-4" />
                <h3 className="text-sm font-extrabold text-white">تعديل البيانات والمسمى الوظيفي</h3>
              </div>
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => setEditingPerson(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">الاسم الكامل *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-amber-300 mb-1">
                  المسمى الوظيفي / القسم *
                </label>
                <input
                  type="text"
                  required
                  minLength={1}
                  maxLength={80}
                  autoFocus
                  value={editDept}
                  onChange={(e) => setEditDept(e.target.value)}
                  placeholder="مثال: فني كهرباء، عامل نظافة، سائق باص، معلم رياضيات"
                  className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">الفئة</label>
                  <select
                    value={editGroup}
                    onChange={(e) => {
                      const g = e.target.value as AttendanceGroup;
                      setEditGroup(g);
                      if (!GROUP_ROLE_TYPES[g].includes(editRoleType)) {
                        setEditRoleType(g === 'worker' ? 'maintenance' : 'teacher');
                      }
                    }}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
                  >
                    <option value="worker">عمال وصيانة وسائقون</option>
                    <option value="staff">موظفون ومعلمون</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">النوع</label>
                  <select
                    value={editRoleType}
                    onChange={(e) => setEditRoleType(e.target.value as AttendanceRoleType)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
                  >
                    {GROUP_ROLE_TYPES[editGroup].map((rt) => (
                      <option key={rt} value={rt}>
                        {ROLE_TYPE_LABELS[rt]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-sky-300 mb-1">
                  وقت الوردية (لاحتساب التأخير)
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {settings.shifts.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setEditShift(s)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                        editShift === s
                          ? 'bg-sky-400 text-slate-950 font-bold'
                          : 'bg-slate-900 border border-slate-700 text-slate-300 hover:border-sky-400/60'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                  {editShift && (
                    <button
                      type="button"
                      onClick={() => setEditShift('')}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] cursor-pointer"
                    >
                      بدون وردية (بدون تأخير)
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  maxLength={100}
                  value={editShift}
                  onChange={(e) => setEditShift(e.target.value)}
                  placeholder="مثال: 07:00 - 15:00 (فارغ = بدون احتساب تأخير)"
                  className="w-full bg-slate-950 border border-slate-700 focus:border-sky-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
                />
                <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                  {extractShiftStartTime(editShift)
                    ? `يُحتسب التأخير تلقائياً بعد الساعة ${extractShiftStartTime(editShift)}`
                    : 'بدون وردية محددة — لن يُحتسب تأخير حتى تختار وردية'}
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">رقم الهاتف (اختياري)</label>
                <input
                  type="tel"
                  maxLength={32}
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2.5 text-xs font-mono text-white outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => setEditingPerson(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                {savingEdit ? 'جاري الحفظ...' : 'حفظ التعديلات'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Worker Overtime & Reason Modal */}
      {overtimeRec && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => !savingOvertime && setOvertimeRec(null)}
        >
          <form
            onSubmit={handleOvertimeSubmit}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-2xl p-6 max-w-md w-full space-y-4 border border-amber-400/35"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2 text-amber-300">
                <Timer className="w-4 h-4" />
                <div>
                  <h3 className="text-sm font-extrabold text-white">تسجيل الأوفر تايم</h3>
                  <p className="text-[11px] text-slate-400">
                    {overtimeRec.personName} · دخول {overtimeRec.checkInTime}
                    {overtimeRec.checkOutTime ? ` · انصراف ${overtimeRec.checkOutTime}` : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={savingOvertime}
                onClick={() => setOvertimeRec(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-amber-300 mb-1.5">
                  عدد ساعات الأوفر تايم *
                </label>
                <div className="grid grid-cols-6 gap-1.5 mb-2">
                  {['0.5', '1', '1.5', '2', '3', '4'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setOvertimeHoursInput(preset)}
                      className={`py-1.5 rounded-lg text-xs font-mono font-bold transition cursor-pointer ${
                        overtimeHoursInput === preset
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-900 border border-slate-700 text-slate-300 hover:border-amber-400/50'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  required
                  min={0}
                  max={12}
                  step="0.25"
                  value={overtimeHoursInput}
                  onChange={(e) => setOvertimeHoursInput(e.target.value)}
                  placeholder="مثال: 1.5"
                  className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2.5 text-xs font-mono text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-amber-300 mb-1">
                  سبب الأوفر تايم *
                </label>
                <textarea
                  rows={3}
                  maxLength={300}
                  required={Number.parseFloat(overtimeHoursInput) > 0}
                  autoFocus
                  value={overtimeReasonInput}
                  onChange={(e) => setOvertimeReasonInput(e.target.value)}
                  placeholder="مثال: صيانة طارئة، تجهيز فعالية، نظافة إضافية بعد انتهاء اليوم الدراسي..."
                  className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none resize-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              {(overtimeRec.overtimeMinutes || 0) > 0 ? (
                <button
                  type="button"
                  disabled={savingOvertime}
                  onClick={() => void handleClearOvertime()}
                  className="px-3 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-300 text-xs font-bold cursor-pointer"
                >
                  حذف الأوفر تايم
                </button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={savingOvertime}
                  onClick={() => setOvertimeRec(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={savingOvertime}
                  className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  {savingOvertime ? 'جاري الحفظ...' : 'حفظ الأوفر تايم'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Early Arrival Reason Modal */}
      {earlyReasonRec && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => !savingEarlyReason && setEarlyReasonRec(null)}
        >
          <form
            onSubmit={handleEarlyReasonSubmit}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-2xl p-6 max-w-md w-full space-y-4 border border-sky-400/35"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2 text-sky-300">
                <ClockAlert className="w-4 h-4" />
                <div>
                  <h3 className="text-sm font-extrabold text-white">سبب الحضور المبكر</h3>
                  <p className="text-[11px] text-slate-400 tabular-nums">
                    {earlyReasonRec.personName} · دخول {earlyReasonRec.checkInTime} · مبكر {earlyReasonMinutes} د
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={savingEarlyReason}
                onClick={() => setEarlyReasonRec(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {[
                  'استعداد مبكر للعمل',
                  'صيانة قبل دخول الطلاب',
                  'تجهيز فعالية',
                  'تعليمات الإدارة',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setEarlyReasonInput(preset)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                      earlyReasonInput === preset
                        ? 'bg-sky-400 text-slate-950 font-bold'
                        : 'bg-slate-900 border border-slate-700 text-slate-300 hover:border-sky-400/60'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-sky-300 mb-1">
                  تفاصيل سبب الحضور المبكر
                </label>
                <textarea
                  rows={3}
                  maxLength={300}
                  autoFocus
                  value={earlyReasonInput}
                  onChange={(e) => setEarlyReasonInput(e.target.value)}
                  placeholder="اكتب سبب الحضور المبكر..."
                  className="w-full bg-slate-950 border border-slate-700 focus:border-sky-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none resize-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              {earlyReasonRec.earlyReason ? (
                <button
                  type="button"
                  disabled={savingEarlyReason}
                  onClick={() => void handleClearEarlyReason()}
                  className="px-3 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-300 text-xs font-bold cursor-pointer"
                >
                  حذف السبب
                </button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={savingEarlyReason}
                  onClick={() => setEarlyReasonRec(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={savingEarlyReason}
                  className="px-5 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 disabled:opacity-60 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  {savingEarlyReason ? 'جاري الحفظ...' : 'حفظ السبب'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Exit Permit & Return Modal (Staff & Workers) */}
      {exitPermitRec && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => !savingExitPermit && setExitPermitRec(null)}
        >
          <form
            onSubmit={handleExitPermitSubmit}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-2xl p-6 max-w-md w-full space-y-4 border border-violet-400/35"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2 text-violet-300">
                <DoorOpen className="w-4 h-4" />
                <div>
                  <h3 className="text-sm font-extrabold text-white">تصريح خروج وعودة</h3>
                  <p className="text-[11px] text-slate-400 tabular-nums">
                    {exitPermitRec.personName} · دخول {exitPermitRec.checkInTime}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={savingExitPermit}
                onClick={() => setExitPermitRec(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-violet-300 mb-1">
                    وقت الخروج *
                  </label>
                  {canEditTime ? (
                    <input
                      type="time"
                      required
                      value={exitTimeInput}
                      onChange={(e) => setExitTimeInput(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 focus:border-violet-400 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
                    />
                  ) : (
                    <div className="w-full bg-slate-950/60 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-slate-300 flex items-center justify-between">
                      <span>{exitPermitRec.exitPermitTime || nowTimeStr}</span>
                      <Lock className="w-3 h-3 text-slate-500" />
                    </div>
                  )}
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-semibold text-emerald-300">
                      وقت العودة
                    </label>
                    {!exitPermitRec.exitReturnTime && (
                      <button
                        type="button"
                        onClick={() => setReturnTimeInput(nowTimeStr)}
                        className="text-[10px] font-mono text-emerald-400 hover:text-emerald-300 cursor-pointer"
                      >
                        الآن ({nowTimeStr})
                      </button>
                    )}
                  </div>
                  {canEditTime ? (
                    <input
                      type="time"
                      value={returnTimeInput}
                      onChange={(e) => setReturnTimeInput(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-400 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
                    />
                  ) : (
                    <div className="w-full bg-slate-950/60 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-slate-300 flex items-center justify-between">
                      <span>{exitPermitRec.exitReturnTime || returnTimeInput || 'لم يعد بعد'}</span>
                      <Lock className="w-3 h-3 text-slate-500" />
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  'مأمورية عمل',
                  'إذن شخصي',
                  'ظرف صحي / طبيب',
                  'توصيل / حركة',
                  'مراجعة بنكية / حكومية',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setExitReasonInput(preset)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                      exitReasonInput === preset
                        ? 'bg-violet-400 text-slate-950 font-bold'
                        : 'bg-slate-900 border border-slate-700 text-slate-300 hover:border-violet-400/60'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-violet-300 mb-1">
                  سبب تصريح الخروج *
                </label>
                <textarea
                  rows={3}
                  maxLength={300}
                  required
                  autoFocus
                  value={exitReasonInput}
                  onChange={(e) => setExitReasonInput(e.target.value)}
                  placeholder="اكتب سبب تصريح الخروج..."
                  className="w-full bg-slate-950 border border-slate-700 focus:border-violet-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none resize-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              {exitPermitRec.exitPermitTime && canEditTime ? (
                <button
                  type="button"
                  disabled={savingExitPermit}
                  onClick={() => void handleClearExitPermit()}
                  className="px-3 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-300 text-xs font-bold cursor-pointer"
                >
                  حذف التصريح
                </button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={savingExitPermit}
                  onClick={() => setExitPermitRec(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={savingExitPermit}
                  className="px-5 py-2 rounded-xl bg-violet-400 hover:bg-violet-300 disabled:opacity-60 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  {savingExitPermit ? 'جاري الحفظ...' : 'حفظ التصريح'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Manual Attendance Time Edit Modal (Supervisor & Control Room only) */}
      {editTimeRec && canEditTime && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => !savingTime && setEditTimeRec(null)}
        >
          <form
            onSubmit={handleEditTimeSubmit}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-2xl p-6 max-w-md w-full space-y-4 border border-sky-400/35"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2 text-sky-300">
                <Clock className="w-4 h-4" />
                <div>
                  <h3 className="text-sm font-extrabold text-white">تعديل التوقيت يدوياً</h3>
                  <p className="text-[11px] text-slate-400 tabular-nums">
                    {editTimeRec.personName} · {editTimeRec.dateKey}{' '}
                    {editTimeThreshold ? `(بداية الوردية: ${editTimeThreshold})` : '(بدون احتساب تأخير)'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={savingTime}
                onClick={() => setEditTimeRec(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              {/* Per-shift selector for lateness recalculation */}
              <div className="rounded-xl bg-sky-500/5 border border-sky-500/25 p-3 space-y-2">
                <label className="block text-[11px] font-bold text-sky-300">
                  الوردية لاحتساب التأخير
                </label>
                <select
                  value={editTimeShiftLabel}
                  onChange={(e) => {
                    const val = e.target.value;
                    setEditTimeShiftLabel(val);
                    setEditTimeThreshold(extractShiftStartTime(val) || '');
                  }}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-sky-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                >
                  <option value="">بدون وردية (بدون احتساب تأخير)</option>
                  {settings.shifts.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-slate-400">أو وقت بداية مخصص:</span>
                  <input
                    type="time"
                    value={editTimeThreshold}
                    onChange={(e) => {
                      setEditTimeThreshold(e.target.value);
                      setEditTimeShiftLabel('');
                    }}
                    className="bg-slate-950 border border-slate-700 focus:border-sky-400 rounded-lg px-2 py-1 text-xs font-mono text-white outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-teal-300 mb-1">
                    وقت الحضور *
                  </label>
                  <input
                    type="time"
                    required
                    value={editInTime}
                    onChange={(e) => setEditInTime(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-semibold text-emerald-300">
                      وقت الانصراف
                    </label>
                    {editOutTime && (
                      <button
                        type="button"
                        onClick={() => setEditOutTime('')}
                        className="text-[10px] text-red-300 hover:text-red-200 cursor-pointer"
                      >
                        مسح
                      </button>
                    )}
                  </div>
                  <input
                    type="time"
                    value={editOutTime}
                    onChange={(e) => setEditOutTime(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-400 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
                  />
                </div>
              </div>

              {/^\d{2}:\d{2}$/.test(editInTime) && (
                <div className="rounded-xl bg-slate-950/70 border border-slate-800 px-3 py-2 text-[11px] tabular-nums">
                  {(() => {
                    if (!editTimeThreshold) {
                      return <span className="text-slate-300 font-bold">بدون وردية محددة — لن يُحتسب تأخير</span>;
                    }
                    const late = computeLateMinutes(editInTime, editTimeThreshold);
                    if (late > 0) {
                      return <span className="text-amber-300 font-bold">سيُحتسب: تأخير {late} دقيقة (عن {editTimeThreshold})</span>;
                    }
                    const early = computeEarlyMinutes(editInTime, editTimeThreshold);
                    if (early > 0) {
                      return <span className="text-sky-300 font-bold">سيُحتسب: حضور مبكر {early} دقيقة (عن {editTimeThreshold})</span>;
                    }
                    return <span className="text-emerald-300 font-bold">سيُحتسب: في الموعد تماماً ({editTimeThreshold})</span>;
                  })()}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-1 border-t border-slate-800/60">
                <div>
                  <label className="block text-[11px] font-semibold text-violet-300 mb-1">
                    تصريح خروج (اختياري)
                  </label>
                  <input
                    type="time"
                    value={editExitTime}
                    onChange={(e) => setEditExitTime(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 focus:border-violet-400 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-violet-300 mb-1">
                    وقت العودة (اختياري)
                  </label>
                  <input
                    type="time"
                    value={editReturnTime}
                    onChange={(e) => setEditReturnTime(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 focus:border-violet-400 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  ملاحظة / سبب التعديل
                </label>
                <input
                  type="text"
                  maxLength={400}
                  value={editTimeNotes}
                  onChange={(e) => setEditTimeNotes(e.target.value)}
                  placeholder="مثال: تصحيح توقيت الدخول بمعرفة المشرف..."
                  className="w-full bg-slate-950 border border-slate-700 focus:border-sky-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={savingTime}
                onClick={() => setEditTimeRec(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={savingTime}
                className="px-5 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 disabled:opacity-60 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                {savingTime ? 'جاري الحفظ...' : 'حفظ التوقيت'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
