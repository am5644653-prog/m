import { useMemo, useState } from 'react';
import {
  Bus,
  ChevronDown,
  ChevronLeft,
  Clock,
  Download,
  ExternalLink,
  GraduationCap,
  Home,
  Loader2,
  LogIn,
  LogOut,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  User,
  UserPlus,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  DEFAULT_STUDENTS,
  STUDENT_GRADES,
  getDriveThumbnailUrl,
  type StudentDriverEntry,
  type StudentEntry,
  type StudentGateTag,
} from '../lib/defaultStudents';
import type {
  ActiveOperator,
  CampusSettings,
  GatePermit,
  PermitCategory,
  StudentOverrideDoc,
} from '../types';

export interface SaveStudentPayload {
  id: string;
  name: string;
  grade: string;
  photoUrl: string;
  gate: string;
  gateTags: StudentGateTag[];
  drivers: StudentDriverEntry[];
  notes: string[];
  isCustom: boolean;
}

export interface StudentsTabProps {
  todayKey: string;
  nowTimeStr: string;
  settings: Omit<CampusSettings, 'updatedByUid' | 'updatedAt'>;
  operator: ActiveOperator;
  isAdmin: boolean;
  canEditStudents: boolean;
  canEditTime: boolean;
  permits: GatePermit[];
  studentOverrides: StudentOverrideDoc[];
  onCreatePermit: (payload: {
    category: PermitCategory;
    fullName: string;
    companyOrRelation: string;
    idNumber: string;
    phone: string;
    vehiclePlate: string;
    purpose: string;
    hostOrDepartment: string;
    gate: string;
    entryTime: string;
    exitTime?: string;
    expectedHours: number;
    badgeNumber: string;
    notes: string;
  }) => Promise<void>;
  onMarkExited: (
    permit: GatePermit,
    options?: {
      exitTime?: string;
      notes?: string;
      hostOrDepartment?: string;
      companyOrRelation?: string;
    },
  ) => Promise<void> | void;
  onUpdatePermitTimes: (
    permit: GatePermit,
    next: {
      entryTime: string;
      exitTime: string;
      status: GatePermit['status'];
      notes: string;
      hostOrDepartment?: string;
      companyOrRelation?: string;
    },
  ) => Promise<void> | void;
  onDeletePermit?: (permit: GatePermit) => Promise<void> | void;
  onSaveStudent: (payload: SaveStudentPayload) => Promise<void>;
  onDeleteStudentOverride: (studentId: string, studentName: string, isCustom: boolean) => void;
}

type StageId = 'early' | 'elementary' | 'middle' | 'high';
type GateFilter = 'all' | StudentGateTag | 'has_driver' | 'inside_today' | 'exited_today' | 'edited';
type SubView = 'directory' | 'log';

interface StageDef {
  id: StageId;
  label: string;
  subtitle: string;
  grades: string[];
  accent: string;
}

const STAGES: StageDef[] = [
  {
    id: 'early',
    label: 'رياض الأطفال',
    subtitle: 'Pre-K4 · KG',
    grades: ['Pre-K4', 'KG'],
    accent: 'text-pink-300 bg-pink-500/15 border-pink-500/30',
  },
  {
    id: 'elementary',
    label: 'الابتدائي',
    subtitle: 'Gr1 – Gr5',
    grades: ['Gr1', 'Gr2', 'Gr3', 'Gr4', 'Gr5'],
    accent: 'text-sky-300 bg-sky-500/15 border-sky-500/30',
  },
  {
    id: 'middle',
    label: 'الإعدادي',
    subtitle: 'Gr6 – Gr8',
    grades: ['Gr6', 'Gr7', 'Gr8'],
    accent: 'text-amber-300 bg-amber-500/15 border-amber-500/30',
  },
  {
    id: 'high',
    label: 'الثانوي',
    subtitle: 'Gr9 – Gr12',
    grades: ['Gr9', 'Gr10', 'Gr11', 'Gr12'],
    accent: 'text-teal-300 bg-teal-500/15 border-teal-500/30',
  },
];

function getStageForGrade(grade: string): StageId {
  for (const st of STAGES) {
    if (st.grades.includes(grade)) return st.id;
  }
  return 'high';
}

interface MergedStudent extends StudentEntry {
  isOverridden: boolean;
  isCustom: boolean;
}

interface PhotoPreviewState {
  url: string;
  title: string;
  subtitle?: string;
  phone?: string;
}

const GATE_TAG_OPTIONS: Array<{ id: StudentGateTag; label: string }> = [
  { id: 'main', label: 'الرئيسية' },
  { id: 'gate2', label: 'بوابة 2' },
  { id: 'bus', label: 'باص' },
  { id: 'resident', label: 'Resident' },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function isStudentExitPermit(p: GatePermit): boolean {
  return (
    p.category === 'exit_permit' &&
    (p.badgeNumber.startsWith('STU-') || p.idNumber.startsWith('stu_'))
  );
}

function csvCell(val: string | number | undefined): string {
  const raw = String(val ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function getDefaultPickup(student: MergedStudent): { name: string; phone: string } {
  if (student.drivers.length > 0) {
    const first = student.drivers[0];
    return {
      name: first.name.trim() || 'سائق معتمد',
      phone: first.phone.trim(),
    };
  }
  if (student.gateTags.includes('resident')) return { name: 'سكن داخلي (Resident)', phone: '' };
  if (student.gateTags.includes('bus')) return { name: 'الباص المدرسي', phone: '' };
  return { name: 'ولي الأمر', phone: '' };
}

function DrivePhoto({
  url,
  name,
  size = 240,
  className = 'w-14 h-14',
  iconClassName = 'w-6 h-6',
  variant = 'student',
}: {
  url: string;
  name: string;
  size?: number;
  className?: string;
  iconClassName?: string;
  variant?: 'student' | 'driver';
}) {
  const [failedUrl, setFailedUrl] = useState<string>('');
  const thumb = getDriveThumbnailUrl(url, size);
  const showFallback = !thumb || failedUrl === thumb;

  if (showFallback) {
    return (
      <div
        className={`${className} rounded-xl flex items-center justify-center shrink-0 border font-bold text-xs select-none ${
          variant === 'student'
            ? 'bg-gradient-to-br from-sky-500/20 to-teal-500/20 border-sky-400/30 text-sky-200'
            : 'bg-slate-800/90 border-slate-600/70 text-slate-300'
        }`}
      >
        {name.trim() ? (
          variant === 'student' ? (
            <span className="font-mono tracking-tight">{getInitials(name)}</span>
          ) : (
            <User className={iconClassName} />
          )
        ) : (
          <GraduationCap className={iconClassName} />
        )}
      </div>
    );
  }

  return (
    <img
      src={thumb}
      alt={name}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailedUrl(thumb)}
      className={`${className} rounded-xl object-cover shrink-0 border border-slate-700/80 bg-slate-900`}
    />
  );
}

function GateTagBadge({ tag }: { tag: StudentGateTag }) {
  switch (tag) {
    case 'main':
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-teal-500/15 text-teal-300 border border-teal-500/30">
          الرئيسية
        </span>
      );
    case 'gate2':
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-500/15 text-sky-300 border border-sky-500/30">
          بوابة 2
        </span>
      );
    case 'bus':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
          <Bus className="w-3 h-3" />
          باص
        </span>
      );
    case 'resident':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-500/15 text-purple-300 border border-purple-500/30">
          <Home className="w-3 h-3" />
          Resident
        </span>
      );
  }
}

export function StudentsTab({
  todayKey,
  nowTimeStr,
  settings,
  isAdmin,
  canEditStudents,
  permits,
  studentOverrides,
  onCreatePermit,
  onMarkExited,
  onDeletePermit,
  onSaveStudent,
  onDeleteStudentOverride,
}: StudentsTabProps) {
  const [subView, setSubView] = useState<SubView>('directory');
  const [searchQuery, setSearchQuery] = useState('');
  const [gradeOrStageFilter, setGradeOrStageFilter] = useState<string>('all');
  const [gateFilter, setGateFilter] = useState<GateFilter>('all');
  const [collapsedStages, setCollapsedStages] = useState<Record<StageId, boolean>>({
    early: false,
    elementary: false,
    middle: false,
    high: false,
  });

  // One-click busy state per student/action: e.g. "stu_001:in" or "stu_001:out"
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // Log view filters
  const [logOnlyToday, setLogOnlyToday] = useState(true);
  const [logSearch, setLogSearch] = useState('');

  // Photo preview modal
  const [photoPreview, setPhotoPreview] = useState<PhotoPreviewState | null>(null);

  // Edit / Create Student modal
  const [editTarget, setEditTarget] = useState<MergedStudent | null>(null);
  const [isNewStudent, setIsNewStudent] = useState(false);
  const [editName, setEditName] = useState('');
  const [editGrade, setEditGrade] = useState<string>('KG');
  const [editPhotoUrl, setEditPhotoUrl] = useState('');
  const [editGate, setEditGate] = useState('');
  const [editGateTags, setEditGateTags] = useState<StudentGateTag[]>([]);
  const [editDrivers, setEditDrivers] = useState<StudentDriverEntry[]>([]);
  const [editNotesText, setEditNotesText] = useState('');
  const [editSubmitting, setEditSubmitting] = useState(false);

  // Merge bundled directory + Firestore overrides + custom students
  const allStudents = useMemo<MergedStudent[]>(() => {
    const overrideMap = new Map<string, StudentOverrideDoc>();
    for (const o of studentOverrides) {
      overrideMap.set(o.id, o);
    }
    const baseIds = new Set<string>();
    const merged: MergedStudent[] = DEFAULT_STUDENTS.map((s) => {
      baseIds.add(s.id);
      const ov = overrideMap.get(s.id);
      if (ov) {
        return {
          id: s.id,
          name: ov.name,
          grade: ov.grade,
          photoUrl: ov.photoUrl,
          gate: ov.gate,
          gateTags: ov.gateTags,
          drivers: ov.drivers,
          notes: ov.notes,
          isOverridden: true,
          isCustom: false,
        };
      }
      return { ...s, isOverridden: false, isCustom: false };
    });
    for (const ov of studentOverrides) {
      if (!baseIds.has(ov.id)) {
        merged.unshift({
          id: ov.id,
          name: ov.name,
          grade: ov.grade,
          photoUrl: ov.photoUrl,
          gate: ov.gate,
          gateTags: ov.gateTags,
          drivers: ov.drivers,
          notes: ov.notes,
          isOverridden: false,
          isCustom: true,
        });
      }
    }
    return merged;
  }, [studentOverrides]);

  const studentExitPermits = useMemo(
    () => permits.filter(isStudentExitPermit),
    [permits],
  );

  const todayPermitByStudentId = useMemo(() => {
    const map = new Map<string, GatePermit>();
    for (const p of studentExitPermits) {
      if (p.dateKey === todayKey && p.idNumber) {
        const prev = map.get(p.idNumber);
        if (!prev || p.entryTime >= prev.entryTime) {
          map.set(p.idNumber, p);
        }
      }
    }
    return map;
  }, [studentExitPermits, todayKey]);

  const stats = useMemo(() => {
    const todayRows = studentExitPermits.filter((p) => p.dateKey === todayKey);
    const insideToday = todayRows.filter((p) => p.status === 'inside' && !p.exitTime).length;
    const exitedToday = todayRows.filter((p) => Boolean(p.exitTime)).length;
    return {
      total: allStudents.length,
      insideToday,
      exitedToday,
      totalToday: todayRows.length,
      editedCount: studentOverrides.length,
    };
  }, [allStudents, studentExitPermits, studentOverrides, todayKey]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allStudents.filter((s) => {
      if (gradeOrStageFilter !== 'all') {
        if (gradeOrStageFilter.startsWith('stage:')) {
          const stId = gradeOrStageFilter.replace('stage:', '') as StageId;
          if (getStageForGrade(s.grade) !== stId) return false;
        } else if (s.grade !== gradeOrStageFilter) {
          return false;
        }
      }
      const todayP = todayPermitByStudentId.get(s.id);
      if (gateFilter === 'has_driver' && s.drivers.length === 0) return false;
      if (gateFilter === 'inside_today' && (!todayP || Boolean(todayP.exitTime))) return false;
      if (gateFilter === 'exited_today' && (!todayP || !todayP.exitTime)) return false;
      if (gateFilter === 'edited' && !s.isOverridden && !s.isCustom) return false;
      if (
        (gateFilter === 'main' ||
          gateFilter === 'gate2' ||
          gateFilter === 'bus' ||
          gateFilter === 'resident') &&
        !s.gateTags.includes(gateFilter)
      ) {
        return false;
      }
      if (!q) return true;
      const inStudent =
        s.name.toLowerCase().includes(q) ||
        s.grade.toLowerCase().includes(q) ||
        s.gate.toLowerCase().includes(q) ||
        s.notes.some((n) => n.toLowerCase().includes(q));
      if (inStudent) return true;
      return s.drivers.some(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.phone.replace(/\s+/g, '').includes(q.replace(/\s+/g, '')),
      );
    });
  }, [allStudents, searchQuery, gradeOrStageFilter, gateFilter, todayPermitByStudentId]);

  // Group filtered students into 4 intuitive stages
  const groupedStages = useMemo(() => {
    const buckets: Record<StageId, MergedStudent[]> = {
      early: [],
      elementary: [],
      middle: [],
      high: [],
    };
    for (const s of filteredStudents) {
      buckets[getStageForGrade(s.grade)].push(s);
    }
    return STAGES.map((stage) => ({
      stage,
      students: buckets[stage.id],
      insideCount: buckets[stage.id].filter((s) => {
        const p = todayPermitByStudentId.get(s.id);
        return p && !p.exitTime;
      }).length,
    })).filter((g) => g.students.length > 0);
  }, [filteredStudents, todayPermitByStudentId]);

  const filteredLog = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return studentExitPermits
      .filter((p) => {
        if (logOnlyToday && p.dateKey !== todayKey) return false;
        if (!q) return true;
        return (
          p.fullName.toLowerCase().includes(q) ||
          p.companyOrRelation.toLowerCase().includes(q) ||
          p.hostOrDepartment.toLowerCase().includes(q) ||
          p.gate.toLowerCase().includes(q) ||
          p.phone.includes(q)
        );
      })
      .sort((a, b) => `${b.dateKey} ${b.entryTime}`.localeCompare(`${a.dateKey} ${a.entryTime}`));
  }, [studentExitPermits, logOnlyToday, logSearch, todayKey]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) || gradeOrStageFilter !== 'all' || gateFilter !== 'all';

  // Instant One-Click Check-In (تسجيل دخول) — ZERO modal, ZERO extra fields!
  const handleQuickCheckIn = async (student: MergedStudent) => {
    const key = `${student.id}:in`;
    if (busyKey) return;
    setBusyKey(key);
    try {
      const pickup = getDefaultPickup(student);
      const chosenGate = (student.gate.trim() || settings.gates[0] || 'البوابة الرئيسية').slice(0, 80);
      await onCreatePermit({
        category: 'exit_permit',
        fullName: student.name.slice(0, 120),
        companyOrRelation: pickup.name.slice(0, 120),
        idNumber: student.id.slice(0, 40),
        phone: pickup.phone.slice(0, 32),
        vehiclePlate: '',
        purpose: `دخول طالب (${student.grade})`.slice(0, 200),
        hostOrDepartment: student.grade.slice(0, 120),
        gate: chosenGate,
        entryTime: nowTimeStr,
        exitTime: '',
        expectedHours: 1,
        badgeNumber: `STU-${student.grade}`.slice(0, 30),
        notes: student.notes.join(' · ').slice(0, 400),
      });
    } finally {
      setBusyKey(null);
    }
  };

  // Instant One-Click Check-Out (تسجيل خروج) — ZERO modal, ZERO extra fields!
  const handleQuickCheckOut = async (student: MergedStudent) => {
    const key = `${student.id}:out`;
    if (busyKey) return;
    setBusyKey(key);
    try {
      const existing = todayPermitByStudentId.get(student.id);
      if (existing && existing.status === 'inside' && !existing.exitTime) {
        await onMarkExited(existing, {
          exitTime: nowTimeStr,
        });
      } else {
        const pickup = getDefaultPickup(student);
        const chosenGate = (student.gate.trim() || settings.gates[0] || 'البوابة الرئيسية').slice(0, 80);
        await onCreatePermit({
          category: 'exit_permit',
          fullName: student.name.slice(0, 120),
          companyOrRelation: pickup.name.slice(0, 120),
          idNumber: student.id.slice(0, 40),
          phone: pickup.phone.slice(0, 32),
          vehiclePlate: '',
          purpose: `خروج طالب (${student.grade})`.slice(0, 200),
          hostOrDepartment: student.grade.slice(0, 120),
          gate: chosenGate,
          entryTime: nowTimeStr,
          exitTime: nowTimeStr,
          expectedHours: 1,
          badgeNumber: `STU-${student.grade}`.slice(0, 30),
          notes: student.notes.join(' · ').slice(0, 400),
        });
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleQuickExitFromLog = async (permit: GatePermit) => {
    if (busyKey) return;
    setBusyKey(`log:${permit.id}`);
    try {
      await onMarkExited(permit, { exitTime: nowTimeStr });
    } finally {
      setBusyKey(null);
    }
  };

  // Edit / Create Student handlers
  const openEditStudentModal = (student: MergedStudent) => {
    setIsNewStudent(false);
    setEditTarget(student);
    setEditName(student.name);
    setEditGrade(student.grade || 'KG');
    setEditPhotoUrl(student.photoUrl || '');
    setEditGate(student.gate || '');
    setEditGateTags([...student.gateTags]);
    setEditDrivers(student.drivers.map((d) => ({ ...d })));
    setEditNotesText(student.notes.join('\n'));
  };

  const openNewStudentModal = () => {
    const newId = `stu_c_${Date.now().toString(36)}`;
    setIsNewStudent(true);
    setEditTarget({
      id: newId,
      name: '',
      grade: 'KG',
      photoUrl: '',
      gate: 'بوابه 2',
      gateTags: ['gate2'],
      drivers: [],
      notes: [],
      isOverridden: false,
      isCustom: true,
    });
    setEditName('');
    setEditGrade('KG');
    setEditPhotoUrl('');
    setEditGate('بوابه 2');
    setEditGateTags(['gate2']);
    setEditDrivers([{ name: '', phone: '', photoUrl: '' }]);
    setEditNotesText('');
  };

  const toggleEditGateTag = (tag: StudentGateTag) => {
    setEditGateTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag].slice(0, 4),
    );
  };

  const updateEditDriver = (index: number, patch: Partial<StudentDriverEntry>) => {
    setEditDrivers((prev) =>
      prev.map((d, i) => (i === index ? { ...d, ...patch } : d)),
    );
  };

  const addEditDriver = () => {
    setEditDrivers((prev) =>
      prev.length >= 10 ? prev : [...prev, { name: '', phone: '', photoUrl: '' }],
    );
  };

  const removeEditDriver = (index: number) => {
    setEditDrivers((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmitEditStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget || editSubmitting) return;
    if (editName.trim().length < 2) return;

    const cleanNotes = editNotesText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    setEditSubmitting(true);
    try {
      await onSaveStudent({
        id: editTarget.id,
        name: editName.trim(),
        grade: editGrade.trim() || 'KG',
        photoUrl: editPhotoUrl.trim(),
        gate: editGate.trim(),
        gateTags: editGateTags,
        drivers: editDrivers
          .map((d) => ({
            name: d.name.trim(),
            phone: d.phone.trim(),
            photoUrl: d.photoUrl.trim(),
          }))
          .filter((d) => d.name || d.phone || d.photoUrl)
          .slice(0, 10),
        notes: cleanNotes,
        isCustom: editTarget.isCustom,
      });
      setEditTarget(null);
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    const header = [
      'التاريخ',
      'وقت الدخول',
      'وقت الخروج',
      'الحالة',
      'اسم الطالب',
      'الصف',
      'السائق / المستلم',
      'الهاتف',
      'البوابة',
      'بواسطة',
    ];
    const rows = filteredLog.map((p) => [
      p.dateKey,
      p.entryTime,
      p.exitTime || '',
      p.exitTime ? 'غادر' : 'بالداخل',
      p.fullName,
      p.hostOrDepartment,
      p.companyOrRelation,
      p.phone,
      p.gate,
      p.recordedByName,
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `student-log-${todayKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleStage = (id: StageId) => {
    setCollapsedStages((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-4">
      {/* Photo Preview Modal */}
      {photoPreview && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPhotoPreview(null)}
        >
          <div
            className="glass-panel rounded-2xl border border-slate-700/80 max-w-lg w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-white truncate">{photoPreview.title}</h3>
                {photoPreview.subtitle && (
                  <p className="text-xs text-slate-400 truncate mt-0.5">{photoPreview.subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPhotoPreview(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-950/60 flex flex-col items-center gap-3">
              {photoPreview.url ? (
                <DrivePhoto
                  url={photoPreview.url}
                  name={photoPreview.title}
                  size={800}
                  className="w-full max-h-[60vh] rounded-xl object-contain"
                  iconClassName="w-16 h-16"
                />
              ) : (
                <div className="py-10 text-slate-400 text-sm">لا توجد صورة متاحة</div>
              )}
              <div className="flex flex-wrap items-center justify-center gap-2 w-full">
                {photoPreview.phone && (
                  <a
                    href={`tel:${photoPreview.phone}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/30 text-xs font-bold"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span dir="ltr" className="font-mono">
                      {photoPreview.phone}
                    </span>
                  </a>
                )}
                {photoPreview.url && (
                  <a
                    href={photoPreview.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 text-xs font-bold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    فتح الصورة الأصلية
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit / Add Student Modal */}
      {editTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !editSubmitting && setEditTarget(null)}
        >
          <form
            onSubmit={handleSubmitEditStudent}
            className="glass-panel rounded-2xl border border-slate-700/80 max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 sticky top-0 bg-slate-900/95 backdrop-blur z-10">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-300">
                  {isNewStudent ? <UserPlus className="w-5 h-5" /> : <Pencil className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-sm font-black text-white">
                    {isNewStudent ? 'إضافة طالب جديد' : 'تعديل بيانات الطالب والسائقين'}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    تُحفظ التعديلات مباشرة في قاعدة البيانات وتظهر على جميع الأجهزة
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                disabled={editSubmitting}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">اسم الطالب *</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="الاسم الكامل للطالب"
                    className="w-full rounded-xl bg-slate-950/90 border border-slate-700 focus:border-teal-400 px-3 py-2 text-xs text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">الصف الدراسي</label>
                  <select
                    value={editGrade}
                    onChange={(e) => setEditGrade(e.target.value)}
                    className="w-full rounded-xl bg-slate-950/90 border border-slate-700 focus:border-teal-400 px-3 py-2 text-xs text-white font-mono outline-none"
                  >
                    {STUDENT_GRADES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                    {!STUDENT_GRADES.includes(editGrade as (typeof STUDENT_GRADES)[number]) && editGrade && (
                      <option value={editGrade}>{editGrade}</option>
                    )}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-950/60 border border-slate-800">
                <DrivePhoto
                  url={editPhotoUrl}
                  name={editName || 'طالب'}
                  size={200}
                  className="w-16 h-16"
                />
                <div className="flex-1 min-w-0">
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    رابط صورة الطالب (Google Drive أو https://)
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    maxLength={500}
                    value={editPhotoUrl}
                    onChange={(e) => setEditPhotoUrl(e.target.value)}
                    placeholder="https://drive.google.com/file/d/.../view"
                    className="w-full rounded-xl bg-slate-950/90 border border-slate-700 focus:border-teal-400 px-3 py-2 text-xs text-white font-mono outline-none text-left"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">بوابة الخروج</label>
                  <input
                    type="text"
                    maxLength={80}
                    value={editGate}
                    onChange={(e) => setEditGate(e.target.value)}
                    placeholder="بوابه 2 / الرئيسية / باص"
                    className="w-full rounded-xl bg-slate-950/90 border border-slate-700 focus:border-teal-400 px-3 py-2 text-xs text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">تصنيفات البوابة</label>
                  <div className="flex flex-wrap gap-1.5">
                    {GATE_TAG_OPTIONS.map((tag) => {
                      const active = editGateTags.includes(tag.id);
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() => toggleEditGateTag(tag.id)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                            active
                              ? 'bg-sky-500 text-slate-950 border-sky-400'
                              : 'bg-slate-900/80 text-slate-300 border-slate-700 hover:bg-slate-800'
                          }`}
                        >
                          {tag.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 border-t border-slate-800 pt-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-white">
                    السائقون المعتمدون ({editDrivers.length}/10)
                  </label>
                  <button
                    type="button"
                    disabled={editDrivers.length >= 10}
                    onClick={addEditDriver}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/30 disabled:opacity-50 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    إضافة سائق
                  </button>
                </div>

                {editDrivers.length === 0 ? (
                  <div className="p-3 rounded-xl bg-slate-950/50 border border-dashed border-slate-700 text-center text-xs text-slate-400">
                    لا يوجد سائقون مسجلون
                  </div>
                ) : (
                  <div className="space-y-2">
                    {editDrivers.map((drv, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-slate-950/65 border border-slate-800 space-y-2"
                      >
                        <div className="flex items-center gap-2.5">
                          <DrivePhoto
                            url={drv.photoUrl}
                            name={drv.name || `سائق ${idx + 1}`}
                            size={140}
                            variant="driver"
                            className="w-11 h-11"
                          />
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1">
                            <input
                              type="text"
                              maxLength={120}
                              value={drv.name}
                              onChange={(e) => updateEditDriver(idx, { name: e.target.value })}
                              placeholder={`اسم السائق ${idx + 1}`}
                              className="w-full rounded-lg bg-slate-900 border border-slate-700 focus:border-teal-400 px-2.5 py-1.5 text-xs text-white outline-none"
                            />
                            <input
                              type="tel"
                              dir="ltr"
                              maxLength={32}
                              value={drv.phone}
                              onChange={(e) => updateEditDriver(idx, { phone: e.target.value })}
                              placeholder="رقم الهاتف"
                              className="w-full rounded-lg bg-slate-900 border border-slate-700 focus:border-teal-400 px-2.5 py-1.5 text-xs text-white font-mono outline-none text-left"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => removeEditDriver(idx)}
                            className="p-2 rounded-lg text-red-400 hover:bg-red-500/15 transition cursor-pointer shrink-0"
                            title="حذف السائق"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <input
                          type="url"
                          dir="ltr"
                          maxLength={500}
                          value={drv.photoUrl}
                          onChange={(e) => updateEditDriver(idx, { photoUrl: e.target.value })}
                          placeholder="رابط صورة السائق (Google Drive أو https://)"
                          className="w-full rounded-lg bg-slate-900 border border-slate-700 focus:border-teal-400 px-2.5 py-1.5 text-[11px] text-white font-mono outline-none text-left"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  ملاحظات (كل ملاحظة في سطر)
                </label>
                <textarea
                  rows={2}
                  value={editNotesText}
                  onChange={(e) => setEditNotesText(e.target.value)}
                  placeholder="مثال: kas"
                  className="w-full rounded-xl bg-slate-950/90 border border-slate-700 focus:border-teal-400 px-3 py-2 text-xs text-white outline-none resize-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800">
                <div>
                  {isAdmin && !isNewStudent && (editTarget.isOverridden || editTarget.isCustom) && (
                    <button
                      type="button"
                      disabled={editSubmitting}
                      onClick={() => {
                        const target = editTarget;
                        setEditTarget(null);
                        onDeleteStudentOverride(target.id, target.name, target.isCustom);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-red-300 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 transition cursor-pointer"
                    >
                      {editTarget.isCustom ? (
                        <>
                          <Trash2 className="w-3.5 h-3.5" />
                          حذف الطالب
                        </>
                      ) : (
                        <>
                          <RotateCcw className="w-3.5 h-3.5" />
                          استعادة الأصل
                        </>
                      )}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={editSubmitting}
                    onClick={() => setEditTarget(null)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-slate-300 bg-slate-800 hover:bg-slate-700 transition cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={editSubmitting}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-black text-slate-950 bg-amber-400 hover:bg-amber-300 disabled:opacity-60 transition cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    {editSubmitting ? 'جارٍ الحفظ...' : isNewStudent ? 'إضافة الطالب' : 'حفظ التعديلات'}
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Simple Top Bar: 2 Tabs + 3 Clickable Counters + Add Student */}
      <div className="glass-panel rounded-2xl p-3 border border-slate-700/70 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubView('directory')}
            className={`px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer inline-flex items-center gap-1.5 ${
              subView === 'directory'
                ? 'bg-teal-500 text-slate-950'
                : 'bg-slate-900/70 text-slate-300 hover:bg-slate-800 border border-slate-700/70'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>الطلاب ({stats.total})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubView('log')}
            className={`px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer inline-flex items-center gap-1.5 ${
              subView === 'log'
                ? 'bg-teal-500 text-slate-950'
                : 'bg-slate-900/70 text-slate-300 hover:bg-slate-800 border border-slate-700/70'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>السجل اليومي</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono tabular-nums ${
                subView === 'log' ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {stats.totalToday}
            </span>
          </button>
        </div>

        {/* Clickable quick counters */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSubView('directory');
              setGateFilter(gateFilter === 'inside_today' ? 'all' : 'inside_today');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 transition cursor-pointer ${
              gateFilter === 'inside_today' && subView === 'directory'
                ? 'bg-sky-500 text-slate-950 border-sky-400'
                : 'bg-sky-500/10 text-sky-300 border-sky-500/30 hover:bg-sky-500/20'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>بالداخل:</span>
            <span className="font-mono font-black">{stats.insideToday}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSubView('directory');
              setGateFilter(gateFilter === 'exited_today' ? 'all' : 'exited_today');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 transition cursor-pointer ${
              gateFilter === 'exited_today' && subView === 'directory'
                ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20'
            }`}
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>انصرف:</span>
            <span className="font-mono font-black">{stats.exitedToday}</span>
          </button>

          {subView === 'directory' && canEditStudents && (
            <button
              type="button"
              onClick={openNewStudentModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black bg-amber-400 hover:bg-amber-300 text-slate-950 transition cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>+ طالب</span>
            </button>
          )}
          {subView === 'log' && (
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredLog.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 disabled:opacity-50 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
          )}
        </div>
      </div>

      {subView === 'directory' ? (
        <div className="space-y-4">
          {/* Ultra-simple 1-line Filter Bar */}
          <div className="glass-panel rounded-2xl p-3 border border-slate-700/70 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
            <div className="relative sm:col-span-6">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث باسم الطالب أو السائق أو رقم الهاتف..."
                className="w-full rounded-xl bg-slate-950/85 border border-slate-700 focus:border-teal-400 pr-9 pl-8 py-2 text-xs text-white placeholder:text-slate-500 outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="p-1 text-slate-400 hover:text-white absolute left-2 top-1/2 -translate-y-1/2 cursor-pointer"
                  aria-label="مسح البحث"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="sm:col-span-3">
              <select
                aria-label="المرحلة أو الصف"
                value={gradeOrStageFilter}
                onChange={(e) => setGradeOrStageFilter(e.target.value)}
                className="w-full rounded-xl bg-slate-950/85 border border-slate-700 focus:border-teal-400 px-3 py-2 text-xs font-bold text-white outline-none"
              >
                <option value="all">كل المراحل والصفوف ({stats.total})</option>
                {STAGES.map((st) => (
                  <optgroup key={st.id} label={st.label}>
                    <option value={`stage:${st.id}`}>كل {st.label} ({st.subtitle})</option>
                    {st.grades.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3 flex items-center gap-1.5">
              <select
                aria-label="البوابة أو الحالة"
                value={gateFilter}
                onChange={(e) => setGateFilter(e.target.value as GateFilter)}
                className="flex-1 rounded-xl bg-slate-950/85 border border-slate-700 focus:border-teal-400 px-3 py-2 text-xs font-bold text-white outline-none"
              >
                <option value="all">كل البوابات</option>
                <option value="main">البوابة الرئيسية</option>
                <option value="gate2">بوابة 2</option>
                <option value="bus">باص مدرسي</option>
                <option value="resident">Resident</option>
                <option value="has_driver">لديهم سائق معتمد</option>
                <option value="inside_today">بالداخل اليوم ({stats.insideToday})</option>
                <option value="exited_today">انصرف اليوم ({stats.exitedToday})</option>
                {stats.editedCount > 0 && (
                  <option value="edited">معدّل / مضاف ({stats.editedCount})</option>
                )}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setGradeOrStageFilter('all');
                    setGateFilter('all');
                  }}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 cursor-pointer shrink-0"
                  title="إلغاء الفلاتر"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Students Grouped Clearly by Stage */}
          {groupedStages.length === 0 ? (
            <div className="glass-panel rounded-2xl p-10 border border-slate-700/70 text-center space-y-2">
              <GraduationCap className="w-10 h-10 text-slate-600 mx-auto" />
              <p className="text-sm font-bold text-slate-300">لا يوجد طلاب مطابقون للبحث</p>
            </div>
          ) : (
            <div className="space-y-4">
              {groupedStages.map(({ stage, students, insideCount }) => {
                const isCollapsed = collapsedStages[stage.id] && !hasActiveFilters;
                return (
                  <section
                    key={stage.id}
                    className="glass-panel rounded-2xl border border-slate-700/70 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleStage(stage.id)}
                      className="w-full px-4 py-3 flex items-center justify-between gap-3 bg-slate-900/60 hover:bg-slate-900/90 transition cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className={`px-2.5 py-1 rounded-lg text-xs font-black border ${stage.accent}`}>
                          {stage.label}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400">{stage.subtitle}</span>
                        <span className="text-xs font-bold text-slate-300 font-mono">
                          ({students.length} طالب)
                        </span>
                        {insideCount > 0 && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-500/15 text-sky-300 border border-sky-500/30 font-mono">
                            {insideCount} بالداخل
                          </span>
                        )}
                      </div>
                      {isCollapsed ? (
                        <ChevronLeft className="w-4 h-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      )}
                    </button>

                    {!isCollapsed && (
                      <div className="p-3.5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 border-t border-slate-800/80">
                        {students.map((student) => {
                          const todayPermit = todayPermitByStudentId.get(student.id);
                          const isInside = Boolean(todayPermit && !todayPermit.exitTime);
                          const hasExited = Boolean(todayPermit?.exitTime);
                          const inBusy = busyKey === `${student.id}:in`;
                          const outBusy = busyKey === `${student.id}:out`;

                          return (
                            <article
                              key={student.id}
                              className={`rounded-2xl p-3.5 border flex flex-col gap-2.5 transition ${
                                hasExited
                                  ? 'bg-emerald-950/20 border-emerald-500/40'
                                  : isInside
                                    ? 'bg-sky-950/20 border-sky-500/40'
                                    : 'bg-slate-950/55 border-slate-800 hover:border-slate-700'
                              }`}
                            >
                              {/* Top: Photo + Name + Edit */}
                              <div className="flex items-start gap-3">
                                <button
                                  type="button"
                                  onClick={() =>
                                    student.photoUrl &&
                                    setPhotoPreview({
                                      url: student.photoUrl,
                                      title: student.name,
                                      subtitle: `${student.grade}${student.gate ? ` · ${student.gate}` : ''}`,
                                    })
                                  }
                                  className={`relative shrink-0 ${student.photoUrl ? 'group cursor-pointer' : 'cursor-default'}`}
                                  title={student.photoUrl ? 'تكبير الصورة' : undefined}
                                >
                                  <DrivePhoto
                                    url={student.photoUrl}
                                    name={student.name}
                                    size={200}
                                    className="w-14 h-14"
                                  />
                                  {student.photoUrl && (
                                    <span className="absolute bottom-0.5 right-0.5 p-0.5 rounded bg-slate-950/80 text-white opacity-0 group-hover:opacity-100 transition">
                                      <ZoomIn className="w-3 h-3" />
                                    </span>
                                  )}
                                </button>

                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex items-start justify-between gap-1.5">
                                    <h3 className="text-sm font-black text-white leading-snug break-words">
                                      {student.name}
                                    </h3>
                                    <div className="flex items-center gap-1 shrink-0">
                                      {canEditStudents && (
                                        <button
                                          type="button"
                                          onClick={() => openEditStudentModal(student)}
                                          className="p-1.5 rounded-lg text-amber-300 hover:bg-amber-500/15 border border-transparent hover:border-amber-500/30 transition cursor-pointer"
                                          title="تعديل البيانات أو السائق أو الصورة"
                                        >
                                          <Pencil className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                      {student.photoUrl && (
                                        <a
                                          href={student.photoUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
                                          title="فتح الصورة الأصلية"
                                        >
                                          <ExternalLink className="w-3.5 h-3.5" />
                                        </a>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-1">
                                    <span className="px-1.5 py-0.5 rounded text-[10px] font-black font-mono bg-slate-800 text-slate-200 border border-slate-700">
                                      {student.grade}
                                    </span>
                                    {student.gateTags.map((tag) => (
                                      <GateTagBadge key={tag} tag={tag} />
                                    ))}
                                    {student.notes.map((n, i) => (
                                      <span
                                        key={i}
                                        className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-200 border border-amber-500/30"
                                      >
                                        {n}
                                      </span>
                                    ))}
                                    {(student.isOverridden || student.isCustom) && (
                                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300">
                                        {student.isCustom ? 'مضاف' : 'معدّل'}
                                      </span>
                                    )}
                                  </div>

                                  {todayPermit && (
                                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-200 font-mono">
                                        <LogIn className="w-3 h-3" />
                                        دخول {todayPermit.entryTime}
                                      </span>
                                      {todayPermit.exitTime && (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-200 font-mono">
                                          <LogOut className="w-3 h-3" />
                                          خروج {todayPermit.exitTime}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Authorized Drivers (compact, clean) */}
                              {student.drivers.length > 0 && (
                                <div className="space-y-1 pt-2 border-t border-slate-800/80">
                                  {student.drivers.map((drv, idx) => (
                                    <div key={idx} className="flex items-center gap-2 text-xs">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          drv.photoUrl &&
                                          setPhotoPreview({
                                            url: drv.photoUrl,
                                            title: drv.name || `سائق ${student.name}`,
                                            subtitle: `سائق معتمد للطالب: ${student.name}`,
                                            phone: drv.phone,
                                          })
                                        }
                                        className={drv.photoUrl ? 'cursor-pointer shrink-0' : 'shrink-0'}
                                        title={drv.photoUrl ? 'تكبير صورة السائق' : undefined}
                                      >
                                        <DrivePhoto
                                          url={drv.photoUrl}
                                          name={drv.name}
                                          size={120}
                                          variant="driver"
                                          className="w-8 h-8"
                                          iconClassName="w-3.5 h-3.5"
                                        />
                                      </button>
                                      <span className="text-slate-200 font-bold truncate flex-1">
                                        {drv.name || 'سائق معتمد'}
                                      </span>
                                      {drv.phone && (
                                        <a
                                          href={`tel:${drv.phone}`}
                                          dir="ltr"
                                          className="inline-flex items-center gap-1 text-[11px] font-mono text-teal-300 hover:underline shrink-0"
                                        >
                                          <Phone className="w-3 h-3" />
                                          {drv.phone}
                                        </a>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* ONLY 2 Direct One-Click Buttons: تسجيل دخول & تسجيل خروج */}
                              <div className="grid grid-cols-2 gap-2 pt-2 mt-auto border-t border-slate-800/80">
                                <button
                                  type="button"
                                  disabled={Boolean(busyKey)}
                                  onClick={() => void handleQuickCheckIn(student)}
                                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-black bg-sky-500 hover:bg-sky-400 active:scale-[0.98] text-slate-950 disabled:opacity-60 transition cursor-pointer"
                                >
                                  {inBusy ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                  ) : (
                                    <LogIn className="w-4 h-4" />
                                  )}
                                  <span>تسجيل دخول</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={Boolean(busyKey)}
                                  onClick={() => void handleQuickCheckOut(student)}
                                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-black bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 disabled:opacity-60 transition cursor-pointer"
                                >
                                  {outBusy ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                  ) : (
                                    <LogOut className="w-4 h-4" />
                                  )}
                                  <span>تسجيل خروج</span>
                                </button>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Clean Daily Log View */
        <div className="glass-panel rounded-2xl border border-slate-700/70 overflow-hidden">
          <div className="p-3.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="بحث في السجل..."
                className="w-full rounded-xl bg-slate-950/85 border border-slate-700 focus:border-teal-400 pr-9 pl-3 py-2 text-xs text-white outline-none"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setLogOnlyToday(true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  logOnlyToday
                    ? 'bg-teal-500 text-slate-950 border-teal-400'
                    : 'bg-slate-900/70 text-slate-300 border-slate-700'
                }`}
              >
                اليوم
              </button>
              <button
                type="button"
                onClick={() => setLogOnlyToday(false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  !logOnlyToday
                    ? 'bg-teal-500 text-slate-950 border-teal-400'
                    : 'bg-slate-900/70 text-slate-300 border-slate-700'
                }`}
              >
                الكل ({studentExitPermits.length})
              </button>
            </div>
          </div>

          {filteredLog.length === 0 ? (
            <div className="p-10 text-center space-y-1.5">
              <Clock className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-sm font-bold text-slate-300">لا توجد حركات مسجلة</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-950/70 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3 font-bold whitespace-nowrap">التاريخ</th>
                    <th className="px-4 py-3 font-bold whitespace-nowrap text-sky-300">دخول</th>
                    <th className="px-4 py-3 font-bold whitespace-nowrap text-emerald-300">خروج</th>
                    <th className="px-4 py-3 font-bold whitespace-nowrap">الطالب</th>
                    <th className="px-4 py-3 font-bold whitespace-nowrap">الصف</th>
                    <th className="px-4 py-3 font-bold whitespace-nowrap">السائق / المستلم</th>
                    <th className="px-4 py-3 font-bold whitespace-nowrap">البوابة</th>
                    <th className="px-4 py-3 font-bold whitespace-nowrap">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filteredLog.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-900/50 transition">
                      <td className="px-4 py-2.5 whitespace-nowrap font-mono text-slate-400">
                        {p.dateKey}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap font-mono font-bold text-sky-300">
                        {p.entryTime || '—'}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap font-mono font-bold">
                        {p.exitTime ? (
                          <span className="text-emerald-300">{p.exitTime}</span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] bg-sky-500/15 text-sky-200 border border-sky-500/30">
                            بالداخل
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 font-bold text-white whitespace-nowrap">
                        {p.fullName}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap font-mono text-slate-300">
                        {p.hostOrDepartment || p.badgeNumber.replace('STU-', '')}
                      </td>
                      <td className="px-4 py-2.5 text-slate-200 whitespace-nowrap">
                        {p.companyOrRelation || '—'}
                      </td>
                      <td className="px-4 py-2.5 text-slate-300 whitespace-nowrap">{p.gate}</td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          {p.status === 'inside' && !p.exitTime && (
                            <button
                              type="button"
                              disabled={Boolean(busyKey)}
                              onClick={() => void handleQuickExitFromLog(p)}
                              className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-emerald-500 hover:bg-emerald-400 text-slate-950 disabled:opacity-60 cursor-pointer"
                            >
                              تسجيل خروج
                            </button>
                          )}
                          {isAdmin && onDeletePermit && (
                            <button
                              type="button"
                              onClick={() => onDeletePermit(p)}
                              className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/15 transition cursor-pointer"
                              title="حذف السجل"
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
      )}
    </div>
  );
}
