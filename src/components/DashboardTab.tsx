import { useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowLeftRight,
  Car,
  CarFront,
  CheckCircle2,
  ClipboardCheck,
  ClockAlert,
  Database,
  Eye,
  GraduationCap,
  HardHat,
  History,
  Home,
  KeyRound,
  LogOut,
  MessageCircle,
  Paperclip,
  Plus,
  Printer,
  QrCode,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  User as UserIcon,
  UserCheck,
  Users,
  X,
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
  ResidentLog,
  SecurityKey,
  SecurityShift,
  SosAlert,
} from '../types';
import {
  isWorkerRoleType,
  PERMIT_CATEGORY_LABELS,
  SEVERITY_LABELS,
} from '../types';
import { computeDurationHours, formatDurationAr } from '../lib/time';
import { IncidentPhotoGallery, IncidentPhotoPicker } from './IncidentPhotoPicker';
import { IncidentWhatsAppButton, isIncidentWhatsAppSent } from './IncidentWhatsAppButton';
import { SCHOOL_FLEET_DRIVERS } from './FleetDirectoryView';
import { COMPANY_SECURITY_LIST, POLICE_SERVICE_LIST } from '../lib/defaultSecurity';
import { findTodayAttendanceForPerson, namesMatchTolerant } from '../lib/smartLinks';
import {
  PERMIT_CATEGORY_LABELS_EN,
  SEVERITY_LABELS_EN,
  translateGateName,
  useLang,
} from '../lib/i18n';
import {
  ACTIVITY_CATEGORY_LABELS,
  type ActivityLogEntry,
} from '../lib/activityLog';
import { AnalyticsPanel } from './AnalyticsPanel';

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
  securityShifts?: SecurityShift[];
  residentLogs?: ResidentLog[];
  activityEntries?: ActivityLogEntry[];
  onNavigate: (tab: AppTab, stationOverride?: 'main_gate' | 'nursery_gate' | 'workers_gate' | 'garage_gate' | 'control_room') => void;
  onInitializeDefaults: () => Promise<void>;
  onCreateIncident: (payload: {
    title: string;
    severity: IncidentSeverity;
    zone: string;
    description: string;
    actionTaken: string;
    photoFiles?: File[];
  }) => Promise<void>;
  onResolveIncident: (incident: IncidentReport) => Promise<void>;
  onOpenWhatsAppSummary: () => void;
  onOpenQuickSearch?: (startScanner?: boolean) => void;
  onQuickExitPermit?: (permit: GatePermit) => Promise<void>;
  onAttachIncidentPhotos?: (incident: IncidentReport, files: File[]) => Promise<void>;
  sosAlerts?: SosAlert[];
  onOpenShiftReport?: () => void;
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
  securityShifts = [],
  residentLogs = [],
  activityEntries = [],
  onNavigate,
  onInitializeDefaults,
  onCreateIncident,
  onResolveIncident,
  onOpenWhatsAppSummary,
  onOpenQuickSearch,
  onQuickExitPermit,
  onAttachIncidentPhotos,
  onOpenShiftReport,
}: DashboardTabProps) {
  const { isEn, tr } = useLang();
  const [initializing, setInitializing] = useState(false);
  const [showIncidentForm, setShowIncidentForm] = useState(false);
  const [incTitle, setIncTitle] = useState('');
  const [incSeverity, setIncSeverity] = useState<IncidentSeverity>('medium');
  const [incZone, setIncZone] = useState(settings.gates[0] || 'البوابة الرئيسية');
  const [incDesc, setIncDesc] = useState('');
  const [incAction, setIncAction] = useState('');
  const [incPhotos, setIncPhotos] = useState<File[]>([]);
  const [savingInc, setSavingInc] = useState(false);
  const [exitingPermitId, setExitingPermitId] = useState<string | null>(null);
  const [uploadingIncId, setUploadingIncId] = useState<string | null>(null);
  const [, setWaTick] = useState(0);
  const [showA4Preview, setShowA4Preview] = useState(false);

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
  const activeVehicleMissions = permits.filter((p) => p.category === 'vehicle' && p.status === 'inside');
  const readyDriversCount = SCHOOL_FLEET_DRIVERS.filter((d) => {
    const att = findTodayAttendanceForPerson(d.name, todayAttendance);
    const out = activeVehicleMissions.some((m) => namesMatchTolerant(m.fullName, d.name));
    return att?.status === 'in' && !out;
  }).length;
  const companyOnDutyCount = securityShifts.filter(
    (s) => s.status === 'on_duty' && s.unit === 'company_security',
  ).length;
  const policeOnDutyCount = securityShifts.filter(
    (s) => s.status === 'on_duty' && s.unit === 'police_service',
  ).length;
  const residentsOutCount = residentLogs.filter((l) => l.status === 'out').length;
  const todayStudentMovements = permits.filter(
    (p) =>
      p.dateKey === todayKey &&
      p.category === 'exit_permit' &&
      ((p.badgeNumber || '').startsWith('STU-') || (p.idNumber || '').startsWith('stu_')),
  ).length;
  const visitsOnlyInside = permits.filter(
    (p) =>
      p.status === 'inside' &&
      p.category !== 'vehicle' &&
      !(p.category === 'exit_permit' && ((p.badgeNumber || '').startsWith('STU-') || (p.idNumber || '').startsWith('stu_'))),
  ).length;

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
        photoFiles: incPhotos,
      });
      setIncTitle('');
      setIncDesc('');
      setIncAction('');
      setIncPhotos([]);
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
              <h3 className="text-sm font-extrabold text-white">
                {tr('تهيئة البيانات الأساسية للمدرسة', 'Initialize Campus Defaults')}
              </h3>
              <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                {tr(
                  'لم يتم إعداد قائمة البوابات والمفاتيح الأساسية وفريق الورديات بعد. اضغط لإضافة الإعدادات الافتراضية (6 مفاتيح رئيسية و4 نقاط وردية) لمرة واحدة.',
                  'Gates, core keys, and shift posts have not been set up yet. Click once to load default settings (6 main keys and 4 shift posts).',
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={initializing}
            onClick={handleInit}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-extrabold text-xs transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            {initializing
              ? tr('جاري التهيئة...', 'Initializing...')
              : tr('تهيئة الإعدادات الأساسية', 'Initialize Defaults')}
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
                {isEn
                  ? `Alert: ${overtimeWorkers.length} worker(s) exceeded ${settings.workerOvertimeHours}h inside`
                  : `تنبيه: ${overtimeWorkers.length} عامل/مقاول تجاوز مدة ${settings.workerOvertimeHours} ساعات بالداخل`}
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
            {tr('مراجعة التصاريح', 'Review Permits')}
          </button>
        </div>
      )}

      {/* Instant Unified Search & QR Bar */}
      {onOpenQuickSearch && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenQuickSearch(false)}
            className="flex-1 min-w-0 glass-panel hover:border-teal-400/50 rounded-2xl px-4 py-2.5 border border-slate-700/80 flex items-center gap-2.5 text-slate-400 hover:text-slate-200 transition cursor-pointer"
          >
            <Search className="w-4 h-4 text-teal-400 shrink-0" />
            <span className="text-xs sm:text-sm font-semibold truncate">
              {tr(
                'بحث سريع بالاسم، البادج، اللوحة، كود المفتاح أو الغرفة...',
                'Quick search by name, badge, plate, key code or room...',
              )}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onOpenQuickSearch(true)}
            className="px-3.5 py-2.5 rounded-2xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 text-xs font-black inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition"
            title={tr('مسح رمز QR أو باركود بالكاميرا', 'Scan QR or barcode with camera')}
          >
            <QrCode className="w-4 h-4" />
            <span className="hidden sm:inline">{tr('مسح QR', 'Scan QR')}</span>
          </button>
        </div>
      )}

      {/* Organized 4-Gate Workspace Map (matching the top gate switcher) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-black text-white">
            {tr('تقسيم البوابات (دخول مباشر)', 'Gate Workspaces (Quick Access)')}
          </h2>
          <span className="text-[11px] text-slate-400">
            {tr('غرفة التحكم تعرض كل الأقسام معاً', 'Control Room shows all sections together')}
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {/* 1. Main Gate */}
          <div className="glass-panel rounded-2xl p-3.5 border border-sky-500/35 space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-sky-500/20 text-sky-300 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-xs font-black text-white">{tr('البوابة الرئيسية', 'Main Gate')}</h3>
                <p className="text-[10px] text-slate-400">
                  {tr('موظفين · طلاب · الأمن والشرطة · أحوال · زائرين', 'Staff · Students · Security & Police · Status · Visitors')}
                </p>
              </div>
            </div>
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => onNavigate('attendance', 'main_gate')}
                className="w-full px-3 py-2 rounded-xl bg-slate-950/65 hover:bg-sky-500/15 border border-slate-800 hover:border-sky-500/40 flex items-center justify-between text-xs font-bold text-slate-100 transition cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <UserCheck className="w-3.5 h-3.5 text-teal-300" />
                  {tr('تسجيل الموظفين', 'Staff Check-in')}
                </span>
                <span className="font-mono text-[11px] text-teal-300">{todayAttendance.length}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('students', 'main_gate')}
                className="w-full px-3 py-2 rounded-xl bg-slate-950/65 hover:bg-sky-500/15 border border-slate-800 hover:border-sky-500/40 flex items-center justify-between text-xs font-bold text-slate-100 transition cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <GraduationCap className="w-3.5 h-3.5 text-sky-300" />
                  {tr('الطلاب (متأخرين / خروج مبكر)', 'Students (Late / Early Exit)')}
                </span>
                <span className="font-mono text-[11px] text-sky-300">{todayStudentMovements}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('security_service', 'main_gate')}
                className="w-full px-3 py-2 rounded-xl bg-slate-950/65 hover:bg-sky-500/15 border border-slate-800 hover:border-sky-500/40 flex items-center justify-between text-xs font-bold text-slate-100 transition cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-cyan-300" />
                  {tr('الأمن والشرطة', 'Security & Police')}
                </span>
                <span className="font-mono text-[11px] text-cyan-300">{companyOnDutyCount + policeOnDutyCount}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('handover', 'main_gate')}
                className="w-full px-3 py-2 rounded-xl bg-slate-950/65 hover:bg-sky-500/15 border border-slate-800 hover:border-sky-500/40 flex items-center justify-between text-xs font-bold text-slate-100 transition cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <ArrowLeftRight className="w-3.5 h-3.5 text-amber-300" />
                  {tr('أحوال البوابة', 'Gate Status')}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('permits_gates', 'main_gate')}
                className="w-full px-3 py-2 rounded-xl bg-slate-950/65 hover:bg-sky-500/15 border border-slate-800 hover:border-sky-500/40 flex items-center justify-between text-xs font-bold text-slate-100 transition cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Car className="w-3.5 h-3.5 text-emerald-300" />
                  {tr('تسجيل الزائرين', 'Visitors')}
                </span>
                <span className="font-mono text-[11px] text-emerald-300">{visitsOnlyInside}</span>
              </button>
            </div>
          </div>

          {/* 2. Nursery Gate 2 */}
          <div className="glass-panel rounded-2xl p-3.5 border border-pink-500/35 space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-pink-500/20 text-pink-300 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-xs font-black text-white">{tr('بوابة الحضانة 2', 'Nursery Gate 2')}</h3>
                <p className="text-[10px] text-slate-400">{tr('موظفين · بلاغات', 'Staff · Incidents')}</p>
              </div>
            </div>
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => onNavigate('attendance', 'nursery_gate')}
                className="w-full px-3 py-2 rounded-xl bg-slate-950/65 hover:bg-pink-500/15 border border-slate-800 hover:border-pink-500/40 flex items-center justify-between text-xs font-bold text-slate-100 transition cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <UserCheck className="w-3.5 h-3.5 text-teal-300" />
                  {tr('تسجيل الموظفين', 'Staff Check-in')}
                </span>
                <span className="font-mono text-[11px] text-teal-300">{todayAttendance.length}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('keys_patrols', 'nursery_gate')}
                className="w-full px-3 py-2 rounded-xl bg-slate-950/65 hover:bg-pink-500/15 border border-slate-800 hover:border-pink-500/40 flex items-center justify-between text-xs font-bold text-slate-100 transition cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <ClipboardCheck className="w-3.5 h-3.5 text-red-300" />
                  {tr('البلاغات والتفقدات', 'Incidents & Patrols')}
                </span>
                <span className="font-mono text-[11px] text-red-300">{openIncidents.length}</span>
              </button>
            </div>
          </div>

          {/* 3. Workers Gate */}
          <div className="glass-panel rounded-2xl p-3.5 border border-amber-500/35 space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center">
                <HardHat className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-xs font-black text-white">{tr('بوابة العمال', 'Workers Gate')}</h3>
                <p className="text-[10px] text-slate-400">
                  {tr('موظفين · زيارات · محاضر · مفاتيح · بلاغات', 'Staff · Visits · Reports · Keys · Incidents')}
                </p>
              </div>
            </div>
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => onNavigate('attendance', 'workers_gate')}
                className="w-full px-3 py-2 rounded-xl bg-slate-950/65 hover:bg-amber-500/15 border border-slate-800 hover:border-amber-500/40 flex items-center justify-between text-xs font-bold text-slate-100 transition cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <UserCheck className="w-3.5 h-3.5 text-teal-300" />
                  {tr('تسجيل الموظفين', 'Staff Check-in')}
                </span>
                <span className="font-mono text-[11px] text-teal-300">{todayAttendance.length}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('permits_gates', 'workers_gate')}
                className="w-full px-3 py-2 rounded-xl bg-slate-950/65 hover:bg-amber-500/15 border border-slate-800 hover:border-amber-500/40 flex items-center justify-between text-xs font-bold text-slate-100 transition cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <HardHat className="w-3.5 h-3.5 text-amber-300" />
                  {tr('زيارات', 'Visits')}
                </span>
                <span className="font-mono text-[11px] text-amber-300">{workersInside.length}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('forms_print', 'workers_gate')}
                className="w-full px-3 py-2 rounded-xl bg-slate-950/65 hover:bg-amber-500/15 border border-slate-800 hover:border-amber-500/40 flex items-center justify-between text-xs font-bold text-slate-100 transition cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Printer className="w-3.5 h-3.5 text-violet-300" />
                  {tr('المحاضر', 'Reports & Print')}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('handover', 'workers_gate')}
                className="w-full px-3 py-2 rounded-xl bg-slate-950/65 hover:bg-amber-500/15 border border-slate-800 hover:border-amber-500/40 flex items-center justify-between text-xs font-bold text-slate-100 transition cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <KeyRound className="w-3.5 h-3.5 text-amber-300" />
                  {tr('المفاتيح', 'Keys')}
                </span>
                <span className="font-mono text-[11px] text-amber-300">{checkedOutKeys.length}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('keys_patrols', 'workers_gate')}
                className="w-full px-3 py-2 rounded-xl bg-slate-950/65 hover:bg-amber-500/15 border border-slate-800 hover:border-amber-500/40 flex items-center justify-between text-xs font-bold text-slate-100 transition cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <ClipboardCheck className="w-3.5 h-3.5 text-red-300" />
                  {tr('البلاغات', 'Incidents')}
                </span>
                <span className="font-mono text-[11px] text-red-300">{openIncidents.length}</span>
              </button>
            </div>
          </div>

          {/* 4. Garage Gate */}
          <div className="glass-panel rounded-2xl p-3.5 border border-emerald-500/35 space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
                <CarFront className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-xs font-black text-white">{tr('بوابة الجراج', 'Garage Gate')}</h3>
                <p className="text-[10px] text-slate-400">
                  {tr('موظفين · سيارات · زوار · بلاغات', 'Staff · Vehicles · Visitors · Incidents')}
                </p>
              </div>
            </div>
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => onNavigate('attendance', 'garage_gate')}
                className="w-full px-3 py-2 rounded-xl bg-slate-950/65 hover:bg-emerald-500/15 border border-slate-800 hover:border-emerald-500/40 flex items-center justify-between text-xs font-bold text-slate-100 transition cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <UserCheck className="w-3.5 h-3.5 text-teal-300" />
                  {tr('تسجيل الموظفين', 'Staff Check-in')}
                </span>
                <span className="font-mono text-[11px] text-teal-300">{todayAttendance.length}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('vehicles', 'garage_gate')}
                className="w-full px-3 py-2 rounded-xl bg-slate-950/65 hover:bg-emerald-500/15 border border-slate-800 hover:border-emerald-500/40 flex items-center justify-between text-xs font-bold text-slate-100 transition cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <CarFront className="w-3.5 h-3.5 text-violet-300" />
                  {tr('السيارات', 'Vehicles')}
                </span>
                <span className="font-mono text-[11px] text-violet-300">{activeVehicleMissions.length}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('permits_gates', 'garage_gate')}
                className="w-full px-3 py-2 rounded-xl bg-slate-950/65 hover:bg-emerald-500/15 border border-slate-800 hover:border-emerald-500/40 flex items-center justify-between text-xs font-bold text-slate-100 transition cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Car className="w-3.5 h-3.5 text-emerald-300" />
                  {tr('الزوار', 'Visitors')}
                </span>
                <span className="font-mono text-[11px] text-emerald-300">{visitsOnlyInside}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('keys_patrols', 'garage_gate')}
                className="w-full px-3 py-2 rounded-xl bg-slate-950/65 hover:bg-emerald-500/15 border border-slate-800 hover:border-emerald-500/40 flex items-center justify-between text-xs font-bold text-slate-100 transition cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <ClipboardCheck className="w-3.5 h-3.5 text-red-300" />
                  {tr('البلاغات', 'Incidents')}
                </span>
                <span className="font-mono text-[11px] text-red-300">{openIncidents.length}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Control Room extra quick links */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('security_service', 'control_room')}
            className="px-3 py-1.5 rounded-xl bg-slate-900/75 hover:bg-slate-800 border border-slate-700/80 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5 text-teal-300" />
            {tr('الأمن والشرطة', 'Security & Police')} ({companyOnDutyCount + policeOnDutyCount})
          </button>
          <button
            type="button"
            onClick={() => onNavigate('residents', 'control_room')}
            className="px-3 py-1.5 rounded-xl bg-slate-900/75 hover:bg-slate-800 border border-slate-700/80 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Home className="w-3.5 h-3.5 text-amber-300" />
            {tr('المقيمين', 'Residents')} ({residentsOutCount})
          </button>
          <button
            type="button"
            onClick={() => onNavigate('archive', 'control_room')}
            className="px-3 py-1.5 rounded-xl bg-slate-900/75 hover:bg-slate-800 border border-slate-700/80 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Archive className="w-3.5 h-3.5 text-slate-300" />
            {tr('الأرشيف الشهري', 'Monthly Archive')}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('activity_log', 'control_room')}
            className="px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-xs font-bold text-sky-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <History className="w-3.5 h-3.5 text-sky-300" />
            {tr('سجل التسجيل', 'Activity Log')} ({activityEntries.filter((e) => e.dateKey === todayKey).length})
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('admin', 'control_room')}
              className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-xs font-bold text-amber-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 text-amber-300" />
              {tr('الإعدادات والفريق', 'Settings & Team')}
            </button>
          )}
        </div>
      </section>

      {/* 6 Primary KPI Cards — dim zeros, spotlight active & alert items */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('attendance')}
          className={`glass-panel rounded-2xl p-3.5 ${isEn ? 'text-left' : 'text-right'} transition cursor-pointer border ${
            todayAttendance.length > 0
              ? 'border-teal-500/45 bg-teal-950/20 hover:border-teal-400'
              : 'border-slate-800/70 opacity-75 hover:opacity-100 hover:border-slate-600'
          }`}
        >
          <div className="flex items-center justify-between text-slate-300 text-xs mb-1 gap-1">
            <span className="leading-tight font-semibold">{tr('حضور اليوم', "Today's Attendance")}</span>
            <Users className={`w-4 h-4 shrink-0 ${todayAttendance.length > 0 ? 'text-teal-400' : 'text-slate-500'}`} />
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-2xl font-black font-mono tabular-nums ${todayAttendance.length > 0 ? 'text-white' : 'text-slate-400'}`}>
              {todayAttendance.length}
            </span>
            {todayAttendance.length > 0 && (
              <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300">
                {tr('نشط', 'Active')}
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
            {isEn
              ? `${staffToday} staff · ${workersAttToday} workers`
              : `${staffToday} موظف · ${workersAttToday} عامل`}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('attendance')}
          className={`glass-panel rounded-2xl p-3.5 ${isEn ? 'text-left' : 'text-right'} transition cursor-pointer border ${
            lateToday.length > 0
              ? 'border-amber-500/50 bg-amber-950/25 hover:border-amber-400'
              : 'border-slate-800/70 opacity-75 hover:opacity-100 hover:border-slate-600'
          }`}
        >
          <div className="flex items-center justify-between text-slate-300 text-xs mb-1 gap-1">
            <span className="leading-tight font-semibold">
              {tr(`متأخرون (${settings.lateThreshold})`, `Late (${settings.lateThreshold})`)}
            </span>
            <ClockAlert className={`w-4 h-4 shrink-0 ${lateToday.length > 0 ? 'text-amber-400' : 'text-slate-500'}`} />
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-2xl font-black font-mono tabular-nums ${lateToday.length > 0 ? 'text-amber-300' : 'text-slate-400'}`}>
              {lateToday.length}
            </span>
            {lateToday.length > 0 && (
              <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                {tr('تأخير', 'Late')}
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {tr('بعد موعد الحضور', 'After start time')}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('permits_gates')}
          className={`glass-panel rounded-2xl p-3.5 ${isEn ? 'text-left' : 'text-right'} transition cursor-pointer border ${
            workersInside.length > 0
              ? overtimeWorkers.length > 0
                ? 'border-red-500/55 bg-red-950/30 hover:border-red-400'
                : 'border-sky-500/45 bg-sky-950/20 hover:border-sky-400'
              : 'border-slate-800/70 opacity-75 hover:opacity-100 hover:border-slate-600'
          }`}
        >
          <div className="flex items-center justify-between text-slate-300 text-xs mb-1 gap-1">
            <span className="leading-tight font-semibold">{tr('عمال بالداخل', 'Workers Inside')}</span>
            <HardHat className={`w-4 h-4 shrink-0 ${workersInside.length > 0 ? 'text-sky-400' : 'text-slate-500'}`} />
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-2xl font-black font-mono tabular-nums ${workersInside.length > 0 ? 'text-sky-300' : 'text-slate-400'}`}>
              {workersInside.length}
            </span>
            {overtimeWorkers.length > 0 ? (
              <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-red-500/25 text-red-300">
                {tr('تجاوز', 'Over')}
              </span>
            ) : workersInside.length > 0 ? (
              <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300">
                {tr('نشط', 'Active')}
              </span>
            ) : null}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
            {isEn
              ? `${overtimeWorkers.length} over ${settings.workerOvertimeHours}h`
              : `${overtimeWorkers.length} تجاوزوا ${settings.workerOvertimeHours} س`}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('handover')}
          className={`glass-panel rounded-2xl p-3.5 ${isEn ? 'text-left' : 'text-right'} transition cursor-pointer border ${
            checkedOutKeys.length > 0
              ? 'border-amber-400/60 bg-amber-950/25 ring-1 ring-amber-400/25 hover:border-amber-300'
              : 'border-slate-800/70 opacity-75 hover:opacity-100 hover:border-slate-600'
          }`}
        >
          <div className="flex items-center justify-between text-slate-300 text-xs mb-1 gap-1">
            <span className="leading-tight font-semibold">{tr('مفاتيح مصروفة', 'Keys Checked Out')}</span>
            <KeyRound className={`w-4 h-4 shrink-0 ${checkedOutKeys.length > 0 ? 'text-amber-300' : 'text-slate-500'}`} />
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-2xl font-black font-mono tabular-nums ${checkedOutKeys.length > 0 ? 'text-amber-300' : 'text-slate-400'}`}>
              {checkedOutKeys.length}
            </span>
            {checkedOutKeys.length > 0 && (
              <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-500/25 text-amber-200">
                {tr('عهدة', 'Out')}
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
            {isEn ? `of ${keys.length} total` : `من أصل ${keys.length} مفتاح`}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('keys_patrols')}
          className={`glass-panel rounded-2xl p-3.5 ${isEn ? 'text-left' : 'text-right'} transition cursor-pointer border ${
            todayPatrols.length > 0
              ? 'border-emerald-500/45 bg-emerald-950/20 hover:border-emerald-400'
              : 'border-slate-800/70 opacity-75 hover:opacity-100 hover:border-slate-600'
          }`}
        >
          <div className="flex items-center justify-between text-slate-300 text-xs mb-1 gap-1">
            <span className="leading-tight font-semibold">{tr('التفقدات الأمنية', 'Security Patrols')}</span>
            <ClipboardCheck className={`w-4 h-4 shrink-0 ${todayPatrols.length > 0 ? 'text-emerald-400' : 'text-slate-500'}`} />
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-2xl font-black font-mono tabular-nums ${todayPatrols.length > 0 ? 'text-emerald-300' : 'text-slate-400'}`}>
              {todayPatrols.length}
            </span>
            {todayPatrols.length > 0 && (
              <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                {tr('مسجل', 'Done')}
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {tr('جولة مسجلة اليوم', 'Rounds logged today')}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('keys_patrols')}
          className={`glass-panel rounded-2xl p-3.5 ${isEn ? 'text-left' : 'text-right'} transition cursor-pointer border ${
            openIncidents.length > 0
              ? 'border-red-500/70 bg-red-950/35 ring-1 ring-red-500/35 hover:border-red-400'
              : 'border-slate-800/70 opacity-75 hover:opacity-100 hover:border-slate-600'
          }`}
        >
          <div className="flex items-center justify-between text-slate-300 text-xs mb-1 gap-1">
            <span className="leading-tight font-semibold">{tr('بلاغات مفتوحة', 'Open Incidents')}</span>
            <ShieldAlert className={`w-4 h-4 shrink-0 ${openIncidents.length > 0 ? 'text-red-400' : 'text-slate-500'}`} />
          </div>
          <div className="flex items-baseline gap-2">
            <span
              className={`text-2xl font-black font-mono tabular-nums ${
                openIncidents.length > 0 ? 'text-red-400' : 'text-slate-400'
              }`}
            >
              {openIncidents.length}
            </span>
            {openIncidents.length > 0 && (
              <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-red-500/25 text-red-200 animate-pulse">
                {tr('تنبيه', 'Alert')}
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {tr('تسليم واستلام الوردية', 'Shift handover tracking')}
          </div>
        </button>
      </div>

      {/* Smart Cross-Tab Live Status Strip — full readable labels + clear meaning */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={() => onNavigate('vehicles')}
          title={tr(
            'عدد السائقين المسجلين حضوراً اليوم وغير المرتبطين بمأمورية خارجية حالياً',
            'Drivers checked in today and currently available (not out on a mission)',
          )}
          className={`glass-panel rounded-xl px-3.5 py-2.5 border transition flex items-center justify-between gap-3 ${isEn ? 'text-left' : 'text-right'} cursor-pointer ${
            readyDriversCount > 0
              ? 'border-emerald-500/45 bg-emerald-950/15 hover:border-emerald-400'
              : 'border-slate-700/70 hover:border-emerald-400/50'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full shrink-0 ${readyDriversCount > 0 ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'}`} />
              <span className="text-xs font-bold text-slate-100 leading-snug">
                {tr('سائقون جاهزون للعمل', 'Drivers Ready')}
              </span>
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              {tr('حاضر ومتاح حالياً', 'Checked in & available')}
            </div>
          </div>
          <span className="font-mono font-black text-sm text-emerald-300 tabular-nums shrink-0">
            {readyDriversCount}/{SCHOOL_FLEET_DRIVERS.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('vehicles')}
          title={tr(
            'عدد سيارات المدرسة الخارجة في مأمورية ولم تسجل عودتها بعد',
            'School vehicles currently out on an active mission',
          )}
          className={`glass-panel rounded-xl px-3.5 py-2.5 border transition flex items-center justify-between gap-3 ${isEn ? 'text-left' : 'text-right'} cursor-pointer ${
            activeVehicleMissions.length > 0
              ? 'border-violet-500/50 bg-violet-950/20 hover:border-violet-400'
              : 'border-slate-700/70 hover:border-violet-400/50'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <CarFront className="w-3.5 h-3.5 text-violet-300 shrink-0" />
              <span className="text-xs font-bold text-slate-100 leading-snug">
                {tr('سيارات في مأمورية', 'Vehicles on Mission')}
              </span>
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              {tr('مأمورية خارجية نشطة الآن', 'Active outside trips')}
            </div>
          </div>
          <span className="font-mono font-black text-sm text-violet-300 tabular-nums shrink-0">
            {activeVehicleMissions.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('security_service')}
          title={tr(
            'عدد أفراد أمن الشركة الذين سجلوا استلام الوردية وفي الخدمة فعلياً الآن',
            'Company security personnel currently clocked in on active duty',
          )}
          className={`glass-panel rounded-xl px-3.5 py-2.5 border transition flex items-center justify-between gap-3 ${isEn ? 'text-left' : 'text-right'} cursor-pointer ${
            companyOnDutyCount > 0
              ? 'border-teal-500/50 bg-teal-950/20 hover:border-teal-400'
              : 'border-slate-700/70 hover:border-teal-400/50'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-300 shrink-0" />
              <span className="text-xs font-bold text-slate-100 leading-snug">
                {tr('أمن الشركة بالخدمة', 'Company Security On Duty')}
              </span>
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              {tr('حاضر فعلياً في الخدمة', 'Clocked in on shift')}
            </div>
          </div>
          <span className="font-mono font-black text-sm text-teal-300 tabular-nums shrink-0">
            {companyOnDutyCount}/{COMPANY_SECURITY_LIST.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('security_service')}
          title={tr(
            'عدد أفراد خدمة الشرطة الذين سجلوا استلام الوردية وفي الخدمة فعلياً الآن',
            'Police service personnel currently clocked in on active duty',
          )}
          className={`glass-panel rounded-xl px-3.5 py-2.5 border transition flex items-center justify-between gap-3 ${isEn ? 'text-left' : 'text-right'} cursor-pointer ${
            policeOnDutyCount > 0
              ? 'border-sky-500/50 bg-sky-950/20 hover:border-sky-400'
              : 'border-slate-700/70 hover:border-sky-400/50'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              <span className="text-xs font-bold text-slate-100 leading-snug">
                {tr('خدمة الشرطة بالخدمة', 'Police Service On Duty')}
              </span>
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              {tr('حاضر فعلياً في الخدمة', 'Clocked in on shift')}
            </div>
          </div>
          <span className="font-mono font-black text-sm text-sky-300 tabular-nums shrink-0">
            {policeOnDutyCount}/{POLICE_SERVICE_LIST.length}
          </span>
        </button>
      </div>

      {/* Quick Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-1">
        <div className="text-xs text-slate-400">
          <span>{tr('المناوب الحالي:', 'On duty:')} </span>
          <strong className="text-slate-100">{operator.name}</strong>
          <span className="mx-1.5 text-slate-600">·</span>
          <span>{translateGateName(operator.gate, isEn)}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('attendance')}
            className="px-3.5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <UserCheck className="w-4 h-4" />
            <span>{tr('تسجيل حضور', 'Check In')}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('permits_gates')}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Car className="w-4 h-4 text-sky-400" />
            <span>{tr('تسجيل زيارة', 'Log Visit')}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('handover')}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4 text-teal-400" />
            <span>{tr('أحوال البوابة والتسليم', 'Gate Handover')}</span>
          </button>
          <button
            type="button"
            onClick={onOpenWhatsAppSummary}
            className="px-3.5 py-2 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 text-white font-bold text-xs transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{tr('ملخص واتساب', 'WhatsApp Summary')}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowA4Preview(true)}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Eye className="w-4 h-4 text-amber-300" />
            <span>{tr('معاينة / طباعة A4', 'Preview / Print A4')}</span>
          </button>
          {onOpenShiftReport && (
            <button
              type="button"
              onClick={onOpenShiftReport}
              className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{tr('تقرير تسليم الوردية', 'Shift Handover Report')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main 2-column operational view */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Active inside campus list */}
        <div className="lg:col-span-7 glass-panel rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-white">
                {tr('المتواجدون حالياً داخل الحرم (عمال وزوار ومركبات)', 'Currently Inside Campus (Workers, Visitors & Vehicles)')}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {tr(
                  `إجمالي بالداخل: ${workersInside.length + visitorsInside.length} تصريح نشط`,
                  `Total inside: ${workersInside.length + visitorsInside.length} active permit(s)`,
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('permits_gates')}
              className="text-xs font-bold text-teal-400 hover:text-teal-300 whitespace-nowrap cursor-pointer"
            >
              {tr('إدارة الحركة', 'Manage')}
            </button>
          </div>

          {workersInside.length + visitorsInside.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs space-y-2">
              <p>{tr('لا يوجد عمال أو زوار مسجلون بالداخل حالياً.', 'No workers or visitors are currently inside.')}</p>
              <button
                type="button"
                onClick={() => onNavigate('permits_gates')}
                className="text-teal-400 hover:text-teal-300 font-bold cursor-pointer"
              >
                {tr('تسجيل أول تصريح دخول', 'Log first entry permit')}
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className={`w-full ${isEn ? 'text-left' : 'text-right'} text-xs`}>
                <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800/80">
                  <tr>
                    <th className="py-3 px-4 font-semibold">{tr('الاسم / الجهة', 'Name / Company')}</th>
                    <th className="py-3 px-3 font-semibold">{tr('النوع', 'Type')}</th>
                    <th className="py-3 px-3 font-semibold">{tr('البوابة', 'Gate')}</th>
                    <th className="py-3 px-3 font-semibold">{tr('الدخول', 'Entry')}</th>
                    <th className="py-3 px-3 font-semibold">{tr('المدة', 'Duration')}</th>
                    {onQuickExitPermit && (
                      <th className="py-3 px-3 font-semibold">{tr('إجراء', 'Action')}</th>
                    )}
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
                          {isEn ? PERMIT_CATEGORY_LABELS_EN[p.category] : PERMIT_CATEGORY_LABELS[p.category]}
                        </td>
                        <td className="py-3 px-3 text-slate-400 whitespace-nowrap">
                          {translateGateName(p.gate, isEn)}
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums text-slate-300 whitespace-nowrap">
                          {p.entryTime}
                        </td>
                        <td
                          className={`py-3 px-3 font-mono tabular-nums font-bold whitespace-nowrap ${
                            isOver ? 'text-red-400' : 'text-teal-300'
                          }`}
                        >
                          {formatDurationAr(hrs)}
                          {isOver ? tr(' (تجاوز)', ' (Over)') : ''}
                        </td>
                        {onQuickExitPermit && (
                          <td className="py-3 px-3 whitespace-nowrap">
                            <button
                              type="button"
                              disabled={exitingPermitId === p.id}
                              onClick={async () => {
                                setExitingPermitId(p.id);
                                try {
                                  await onQuickExitPermit(p);
                                } finally {
                                  setExitingPermitId(null);
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500 text-amber-200 hover:text-slate-950 border border-amber-500/35 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition disabled:opacity-50"
                            >
                              <LogOut className="w-3 h-3" />
                              <span>{exitingPermitId === p.id ? '...' : tr('خروج سريع', 'Exit')}</span>
                            </button>
                          </td>
                        )}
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
              <h2 className="text-sm font-extrabold text-white">
                {tr('ملاحظات وبلاغات الوردية', 'Shift Incidents & Notes')}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {tr('لتسليم واستلام الورديات بسلاسة', 'For smooth shift handovers')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowIncidentForm((v) => !v)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-teal-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{tr('بلاغ جديد', 'New Incident')}</span>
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
                placeholder={tr('عنوان الملاحظة أو البلاغ...', 'Incident or note title...')}
                className="w-full bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={incSeverity}
                  onChange={(e) => setIncSeverity(e.target.value as IncidentSeverity)}
                  className="bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                >
                  <option value="low">{tr('أهمية منخفضة', 'Low Priority')}</option>
                  <option value="medium">{tr('أهمية متوسطة', 'Medium Priority')}</option>
                  <option value="high">{tr('أهمية عاجلة', 'High Priority')}</option>
                  <option value="critical">{tr('أهمية قصوى', 'Critical')}</option>
                </select>
                <select
                  value={incZone}
                  onChange={(e) => setIncZone(e.target.value)}
                  className="bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                >
                  {settings.gates.map((g) => (
                    <option key={g} value={g}>
                      {translateGateName(g, isEn)}
                    </option>
                  ))}
                  <option value="السور والمحيط الخارجي">
                    {tr('السور والمحيط الخارجي', 'Perimeter & Fence')}
                  </option>
                  <option value="المباني والفصول">
                    {tr('المباني والفصول', 'Buildings & Classrooms')}
                  </option>
                </select>
              </div>
              <textarea
                required
                maxLength={800}
                rows={2}
                value={incDesc}
                onChange={(e) => setIncDesc(e.target.value)}
                placeholder={tr('تفاصيل الواقعة أو الملاحظة...', 'Details of incident or note...')}
                className="w-full bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none resize-none"
              />
              <input
                type="text"
                maxLength={500}
                value={incAction}
                onChange={(e) => setIncAction(e.target.value)}
                placeholder={tr('الإجراء المتخذ (اختياري)', 'Action taken (optional)')}
                className="w-full bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
              <IncidentPhotoPicker
                files={incPhotos}
                onChange={setIncPhotos}
                uploading={savingInc && incPhotos.length > 0}
                disabled={savingInc}
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowIncidentForm(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  {tr('إلغاء', 'Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={savingInc}
                  className="px-3.5 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  {savingInc ? tr('جاري الحفظ...', 'Saving...') : tr('حفظ البلاغ', 'Save Incident')}
                </button>
              </div>
            </form>
          )}

          <div className="divide-y divide-slate-800/60 max-h-96 overflow-y-auto">
            {incidents.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                {tr('لا توجد بلاغات مسجلة. جميع القطاعات مستقرة.', 'No incidents logged. All zones are clear.')}
              </div>
            ) : (
              incidents.slice(0, 8).map((inc) => {
                const waSent = isIncidentWhatsAppSent(inc.id);
                return (
                  <div
                    key={inc.id}
                    className={`p-4 space-y-2 ${
                      inc.severity === 'critical' && inc.status === 'open'
                        ? isEn
                          ? 'bg-red-950/35 border-l-4 border-l-red-500'
                          : 'bg-red-950/35 border-r-4 border-r-red-500'
                        : 'hover:bg-slate-800/25'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-xs font-bold text-white flex flex-wrap items-center gap-1.5">
                          <span>{inc.title}</span>
                          {inc.severity === 'critical' && (
                            <span className="text-[10px] font-black text-red-300 bg-red-500/20 border border-red-500/40 rounded px-1.5 py-0.5">
                              {tr('قصوى', 'Critical')}
                            </span>
                          )}
                          <span
                            className={`text-[10px] font-bold rounded px-1.5 py-0.5 border ${
                              waSent
                                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                                : 'bg-slate-800/80 border-slate-700 text-slate-400'
                            }`}
                          >
                            {waSent
                              ? tr('تم الإرسال واتساب ✓', 'Sent on WhatsApp ✓')
                              : tr('لم يُرسل واتساب', 'Not sent yet')}
                          </span>
                        </h3>
                        <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                          <span>{translateGateName(inc.zone, isEn)}</span>
                          <span>·</span>
                          <span>{inc.dateKey} {inc.timeStr}</span>
                          <span>·</span>
                          <span
                            className={
                              inc.severity === 'critical'
                                ? 'text-red-400 font-bold'
                                : inc.severity === 'high'
                                  ? 'text-amber-300 font-semibold'
                                  : ''
                            }
                          >
                            {isEn ? SEVERITY_LABELS_EN[inc.severity] : SEVERITY_LABELS[inc.severity]}
                          </span>
                        </p>
                        <p className="text-[11px] text-sky-300/90 mt-1 flex items-center gap-1 font-semibold">
                          <UserIcon className="w-3 h-3 shrink-0" />
                          <span>
                            {tr('فتح البلاغ:', 'Opened by:')} {inc.recordedByName || tr('غير مسجل', 'Unknown')}
                          </span>
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <IncidentWhatsAppButton
                          incident={inc}
                          compact
                          onSentChange={() => setWaTick((t) => t + 1)}
                        />
                        {onAttachIncidentPhotos && (
                          <label
                            className={`px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition ${
                              uploadingIncId === inc.id ? 'opacity-60 pointer-events-none' : ''
                            }`}
                            title={tr('رفع صورة أو مرفق للبلاغ', 'Attach photo to incident')}
                          >
                            <Paperclip className="w-3 h-3" />
                            <span>
                              {uploadingIncId === inc.id
                                ? tr('جاري الرفع...', 'Uploading...')
                                : tr('إرفاق صورة', 'Photo')}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              hidden
                              onChange={async (e) => {
                                const list = Array.from(e.target.files || []);
                                e.target.value = '';
                                if (list.length === 0) return;
                                setUploadingIncId(inc.id);
                                try {
                                  await onAttachIncidentPhotos(inc, list);
                                } finally {
                                  setUploadingIncId(null);
                                }
                              }}
                            />
                          </label>
                        )}
                        {inc.status === 'open' ? (
                          <button
                            type="button"
                            onClick={() => onResolveIncident(inc)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{tr('إغلاق', 'Resolve')}</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-emerald-400 font-semibold whitespace-nowrap shrink-0">
                            {tr('تمت المعالجة', 'Resolved')}
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{inc.description}</p>
                    {inc.actionTaken && (
                      <p className="text-[11px] text-teal-300/90">
                        {tr('الإجراء:', 'Action:')} {inc.actionTaken}
                      </p>
                    )}
                    <IncidentPhotoGallery photoUrls={inc.photoUrls} compact />
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Checked-out keys spotlight */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-white">
            {tr('المفاتيح المصروفة حالياً (عهدة مفتوحة)', 'Keys Currently Checked Out')}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('handover')}
            className="text-xs font-bold text-amber-300 hover:text-amber-200 whitespace-nowrap cursor-pointer"
          >
            {tr('فتح المفاتيح في الأحوال', 'Open Keys Log')}
          </button>
        </div>
        {checkedOutKeys.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400">
            {tr('جميع المفاتيح متوفرة داخل غرفة الأمن حالياً.', 'All keys are currently available in the security office.')}
          </div>
        ) : (
          <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x ${isEn ? '' : 'sm:divide-x-reverse'} divide-slate-800/70`}>
            {checkedOutKeys.slice(0, 4).map((k) => (
              <div key={k.id} className="p-4 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-amber-300">{k.keyCode}</span>
                  <span className="text-[11px] text-slate-400">{k.building}</span>
                </div>
                <div className="text-xs font-bold text-white">{k.roomName}</div>
                <div className="text-[11px] text-slate-300">
                  {tr('المستلم:', 'Holder:')} {k.currentHolder} · {k.holderDepartment || tr('عام', 'General')}
                </div>
                <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                  {k.checkedOutAt}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Live Activity Log Spotlight (Who recorded what) */}
      <div className="glass-panel rounded-2xl overflow-hidden border border-sky-500/20">
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-sky-300" />
            <h2 className="text-sm font-extrabold text-white">
              {tr('آخر التسجيلات (من سجّل ماذا)', 'Latest Activity (Who Recorded What)')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('activity_log', 'control_room')}
            className="text-xs font-bold text-sky-300 hover:text-sky-200 whitespace-nowrap cursor-pointer"
          >
            {tr('عرض كل السجل', 'View Full Log')}
          </button>
        </div>
        {activityEntries.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400">
            {tr('لا توجد تسجيلات بعد.', 'No activity recorded yet.')}
          </div>
        ) : (
          <div className="divide-y divide-slate-800/60">
            {activityEntries.slice(0, 6).map((entry) => {
              const cat = ACTIVITY_CATEGORY_LABELS[entry.category];
              return (
                <div
                  key={entry.id}
                  className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 hover:bg-slate-800/25 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-500/30 text-sky-200 font-bold text-[11px] shrink-0">
                      <UserIcon className="w-3 h-3 text-sky-300" />
                      {entry.operatorName}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[10px] font-bold shrink-0 ${cat.badgeClass}`}
                    >
                      {isEn ? cat.en : cat.ar}
                    </span>
                    <span className="text-slate-100 font-semibold truncate">
                      {isEn ? entry.summaryEn : entry.summaryAr}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-400 shrink-0">
                    <span>{translateGateName(entry.gate, isEn)}</span>
                    <span className="font-mono tabular-nums text-slate-300">
                      {entry.timeStr || '--:--'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick A4 Shift Report Preview Modal */}
      {showA4Preview && (
        <div
          className="no-print fixed inset-0 z-[75] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowA4Preview(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-2xl border border-slate-700 shadow-2xl max-w-2xl w-full p-5 sm:p-6 space-y-4 my-auto"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-black text-white flex items-center gap-2">
                  <Printer className="w-4 h-4 text-amber-300" />
                  <span>{tr('معاينة سريعة لتقرير الوردية قبل طباعة A4', 'Quick Shift Report Preview (Before Print)')}</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {settings.schoolNameAr} · {todayKey} · {nowTimeStr} · {operator.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowA4Preview(false)}
                aria-label={tr('إغلاق', 'Close')}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-2.5">
                <div className="text-[10px] text-slate-400">{tr('حضور اليوم', 'Attendance')}</div>
                <div className="text-lg font-black font-mono text-teal-300">{todayAttendance.length}</div>
              </div>
              <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-2.5">
                <div className="text-[10px] text-slate-400">{tr('بالداخل الآن', 'Inside Now')}</div>
                <div className="text-lg font-black font-mono text-sky-300">{workersInside.length + visitorsInside.length}</div>
              </div>
              <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-2.5">
                <div className="text-[10px] text-slate-400">{tr('مفاتيح مصروفة', 'Keys Out')}</div>
                <div className="text-lg font-black font-mono text-amber-300">{checkedOutKeys.length}</div>
              </div>
              <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-2.5">
                <div className="text-[10px] text-slate-400">{tr('بلاغات مفتوحة', 'Open Alerts')}</div>
                <div className="text-lg font-black font-mono text-red-400">{openIncidents.length}</div>
              </div>
            </div>

            {openIncidents.length > 0 && (
              <div className="rounded-xl bg-red-950/25 border border-red-500/35 p-3 space-y-1.5">
                <div className="text-xs font-black text-red-300">
                  {tr('بلاغات مفتوحة ستُدرج في التقرير:', 'Open incidents included:')}
                </div>
                {openIncidents.slice(0, 4).map((i) => (
                  <div key={i.id} className="text-[11px] text-slate-200 flex items-center justify-between gap-2">
                    <span className="truncate">• {i.title} ({translateGateName(i.zone, isEn)})</span>
                    <span className="text-slate-400 shrink-0">{i.recordedByName}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setShowA4Preview(false);
                  onOpenWhatsAppSummary();
                }}
                className="px-3.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-200 border border-emerald-500/35 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{tr('معاينة واتساب', 'WhatsApp Preview')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowA4Preview(false);
                  onNavigate('forms_print');
                }}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-amber-300" />
                <span>{tr('فتح نماذج طباعة A4', 'Open A4 Forms')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowA4Preview(false);
                  window.setTimeout(() => window.print(), 150);
                }}
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>{tr('طباعة هذه اللوحة الآن', 'Print Dashboard Now')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Weekly / Monthly Analytics & Excel Export */}
      <AnalyticsPanel
        todayKey={todayKey}
        attendance={attendance}
        permits={permits}
        incidents={incidents}
        gates={settings.gates}
      />
    </div>
  );
}
