import { useMemo, useState } from 'react';
import {
  Ban,
  Car,
  Download,
  LogIn,
  LogOut,
  Plus,
  Search,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type {
  ActiveOperator,
  CampusSettings,
  GatePermit,
  PermitCategory,
  RegularVisitor,
} from '../types';
import {
  PERMIT_CATEGORY_LABELS,
  PERMIT_STATUS_LABELS,
} from '../types';
import {
  normalizeArabicName,
  PRESET_REGULAR_VISITORS,
} from '../lib/defaultWorkers';
import { computeDurationHours, downloadCsv, formatDurationAr } from '../lib/time';

interface PermitsGatesTabProps {
  todayKey: string;
  nowTimeStr: string;
  settings: CampusSettings;
  operator: ActiveOperator;
  isAdmin: boolean;
  permits: GatePermit[];
  regularVisitors: RegularVisitor[];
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
    expectedHours: number;
    badgeNumber: string;
    notes: string;
  }) => Promise<void>;
  onMarkExited: (permit: GatePermit) => Promise<void>;
  onCancelPermit: (permit: GatePermit) => Promise<void>;
  onDelete: (permit: GatePermit) => void;
  onAddRegularVisitor: (payload: {
    fullName: string;
    role: string;
    purpose: string;
    phone: string;
  }) => Promise<void>;
  onDeleteRegularVisitor: (visitor: RegularVisitor) => void;
}

interface MergedRegularVisitor {
  key: string;
  fullName: string;
  role: string;
  purpose: string;
  phone: string;
  customRecord?: RegularVisitor;
}

const ROLE_PRESETS = ['Nanny', 'Bus', 'مرافق', 'مورد', 'صيانة'];

type CategoryFilter = 'all' | PermitCategory | 'inside';

export function PermitsGatesTab({
  todayKey,
  nowTimeStr,
  settings,
  operator,
  isAdmin,
  permits,
  regularVisitors,
  onCreatePermit,
  onMarkExited,
  onCancelPermit,
  onDelete,
  onAddRegularVisitor,
  onDeleteRegularVisitor,
}: PermitsGatesTabProps) {
  const [category, setCategory] = useState<PermitCategory>('worker');
  const [fullName, setFullName] = useState('');
  const [companyOrRelation, setCompanyOrRelation] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [purpose, setPurpose] = useState('');
  const [hostOrDepartment, setHostOrDepartment] = useState('');
  const [gate, setGate] = useState(operator.gate || settings.gates[0] || 'البوابة الرئيسية');
  const [expectedHours, setExpectedHours] = useState(settings.workerOvertimeHours);
  const [badgeNumber, setBadgeNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [filter, setFilter] = useState<CategoryFilter>('inside');
  const [search, setSearch] = useState('');
  const [busyVisitor, setBusyVisitor] = useState<string | null>(null);
  const [showAddRegular, setShowAddRegular] = useState(false);
  const [regName, setRegName] = useState('');
  const [regRole, setRegRole] = useState('Nanny');
  const [regPurpose, setRegPurpose] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regSubmitting, setRegSubmitting] = useState(false);

  const mergedRegularVisitors = useMemo<MergedRegularVisitor[]>(() => {
    const list: MergedRegularVisitor[] = [];
    const seen = new Set<string>();

    for (const preset of PRESET_REGULAR_VISITORS) {
      const key = normalizeArabicName(preset.fullName);
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({
        key,
        fullName: preset.fullName,
        role: preset.role,
        purpose: preset.role === 'Bus' ? 'متابعة الباص (Bus)' : 'مرافقة / رعاية (Nanny)',
        phone: '',
      });
    }

    for (const custom of regularVisitors) {
      if (!custom.active) continue;
      const key = normalizeArabicName(custom.fullName);
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({
        key,
        fullName: custom.fullName,
        role: custom.role,
        purpose:
          custom.purpose ||
          (custom.role === 'Bus'
            ? 'متابعة الباص (Bus)'
            : custom.role === 'Nanny'
              ? 'مرافقة / رعاية (Nanny)'
              : `زيارة أساسية (${custom.role})`),
        phone: custom.phone || '',
        customRecord: custom,
      });
    }

    return list;
  }, [regularVisitors]);

  const activeRegularVisitorPermits = useMemo(() => {
    const map = new Map<string, GatePermit>();
    for (const p of permits) {
      if (p.dateKey === todayKey && p.status === 'inside') {
        const key = normalizeArabicName(p.fullName);
        if (!map.has(key)) map.set(key, p);
      }
    }
    return map;
  }, [permits, todayKey]);

  const handleAddRegularSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = regName.trim();
    const trimmedRole = regRole.trim();
    if (trimmedName.length < 2 || !trimmedRole) return;
    setRegSubmitting(true);
    try {
      await onAddRegularVisitor({
        fullName: trimmedName,
        role: trimmedRole,
        purpose: regPurpose.trim(),
        phone: regPhone.trim(),
      });
      setRegName('');
      setRegPurpose('');
      setRegPhone('');
      setShowAddRegular(false);
    } finally {
      setRegSubmitting(false);
    }
  };

  const handleQuickVisitorEntry = async (visitor: MergedRegularVisitor) => {
    if (busyVisitor || activeRegularVisitorPermits.has(visitor.key)) return;
    setBusyVisitor(visitor.key);
    try {
      await onCreatePermit({
        category: 'visitor',
        fullName: visitor.fullName,
        companyOrRelation: visitor.role,
        idNumber: '',
        phone: visitor.phone,
        vehiclePlate: '',
        purpose: visitor.purpose,
        hostOrDepartment: 'المدرسة',
        gate,
        entryTime: nowTimeStr,
        expectedHours: settings.workerOvertimeHours,
        badgeNumber: '',
        notes: 'زيارة أساسية يومية',
      });
    } finally {
      setBusyVisitor(null);
    }
  };

  const handleQuickVisitorExit = async (visitor: MergedRegularVisitor, permit: GatePermit) => {
    if (busyVisitor) return;
    setBusyVisitor(visitor.key);
    try {
      await onMarkExited(permit);
    } finally {
      setBusyVisitor(null);
    }
  };

  const handlePrefillRegularVisitor = (visitor: MergedRegularVisitor) => {
    setCategory('visitor');
    setFullName(visitor.fullName);
    setCompanyOrRelation(visitor.role);
    setPurpose(visitor.purpose);
    setPhone(visitor.phone);
    setHostOrDepartment('المدرسة');
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return permits.filter((p) => {
      if (filter === 'inside' && p.status !== 'inside') return false;
      if (filter !== 'all' && filter !== 'inside' && p.category !== filter) return false;
      if (q) {
        return (
          p.fullName.toLowerCase().includes(q) ||
          p.companyOrRelation.toLowerCase().includes(q) ||
          p.vehiclePlate.toLowerCase().includes(q) ||
          p.purpose.toLowerCase().includes(q) ||
          p.badgeNumber.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [permits, filter, search]);

  const insideCount = permits.filter((p) => p.status === 'inside').length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !purpose.trim()) return;
    setSubmitting(true);
    try {
      await onCreatePermit({
        category,
        fullName,
        companyOrRelation,
        idNumber,
        phone,
        vehiclePlate,
        purpose,
        hostOrDepartment,
        gate,
        entryTime: nowTimeStr,
        expectedHours,
        badgeNumber,
        notes,
      });
      setFullName('');
      setCompanyOrRelation('');
      setIdNumber('');
      setPhone('');
      setVehiclePlate('');
      setPurpose('');
      setHostOrDepartment('');
      setBadgeNumber('');
      setNotes('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      `schutz-permits-${todayKey}.csv`,
      ['التاريخ', 'النوع', 'الاسم', 'الشركة/الصفة', 'الهوية', 'الهاتف', 'اللوحة', 'الغرض', 'الجهة المستضيفة', 'البوابة', 'الدخول', 'الخروج', 'رقم البطاقة', 'الحالة'],
      filtered.map((p) => [
        p.dateKey,
        PERMIT_CATEGORY_LABELS[p.category],
        p.fullName,
        p.companyOrRelation,
        p.idNumber,
        p.phone,
        p.vehiclePlate,
        p.purpose,
        p.hostOrDepartment,
        p.gate,
        p.entryTime,
        p.exitTime || '-',
        p.badgeNumber,
        PERMIT_STATUS_LABELS[p.status],
      ]),
    );
  };

  return (
    <div className="space-y-5">
      {/* Permanent Daily Visitors (Nanny / Bus / Custom) */}
      <div className="glass-panel rounded-2xl p-4 sm:p-5 space-y-3 border border-teal-500/25">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-teal-400 shrink-0" />
            <h2 className="text-sm font-extrabold text-white">
              الزيارات الأساسية اليومية
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[11px] font-mono tabular-nums text-slate-400">
              بالداخل الآن:{' '}
              <span className="text-teal-300 font-bold">
                {
                  mergedRegularVisitors.filter((v) =>
                    activeRegularVisitorPermits.has(v.key),
                  ).length
                }
                /{mergedRegularVisitors.length}
              </span>
            </span>

            <button
              type="button"
              onClick={() => setShowAddRegular((v) => !v)}
              className="px-3 py-1.5 rounded-xl bg-teal-500/15 hover:bg-teal-500 border border-teal-500/40 text-teal-300 hover:text-slate-950 text-[11px] font-extrabold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة زيارة أساسية</span>
            </button>
          </div>
        </div>

        {showAddRegular && (
          <form
            onSubmit={handleAddRegularSubmit}
            className="rounded-xl bg-slate-950/80 border border-slate-700/80 p-3.5 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  الاسم الكامل *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="مثال: فاطمة أحمد"
                  className="w-full bg-slate-900 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  الصفة / الدور *
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={regRole}
                  onChange={(e) => setRegRole(e.target.value)}
                  placeholder="Nanny / Bus / مورد"
                  className="w-full bg-slate-900 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  سبب الدخول الافتراضي
                </label>
                <input
                  type="text"
                  maxLength={200}
                  value={regPurpose}
                  onChange={(e) => setRegPurpose(e.target.value)}
                  placeholder="اختياري (يُملأ تلقائياً)"
                  className="w-full bg-slate-900 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  رقم الهاتف
                </label>
                <input
                  type="tel"
                  maxLength={32}
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full bg-slate-900 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-500">اختيار سريع:</span>
                {ROLE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setRegRole(preset)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                      regRole === preset
                        ? 'bg-amber-400/20 border-amber-400/60 text-amber-300'
                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddRegular(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={regSubmitting}
                  className="px-4 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 disabled:opacity-60 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{regSubmitting ? 'جاري الحفظ...' : 'حفظ'}</span>
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {mergedRegularVisitors.map((visitor) => {
            const activePermit = activeRegularVisitorPermits.get(visitor.key);
            const isBusy = busyVisitor === visitor.key;

            return (
              <div
                key={visitor.key}
                className={`rounded-xl p-3 border transition flex flex-col justify-between gap-2.5 ${
                  activePermit
                    ? 'bg-teal-950/35 border-teal-500/50'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-start justify-between gap-1.5">
                    <button
                      type="button"
                      onClick={() => handlePrefillRegularVisitor(visitor)}
                      title="تعبئة بيانات الزائر في النموذج"
                      className="text-right font-bold text-xs text-slate-100 hover:text-teal-300 transition truncate block flex-1 cursor-pointer"
                    >
                      {visitor.fullName}
                    </button>
                    {isAdmin && visitor.customRecord && (
                      <button
                        type="button"
                        onClick={() => onDeleteRegularVisitor(visitor.customRecord!)}
                        title="إزالة من الزيارات الأساسية"
                        className="p-0.5 rounded text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-1 text-[11px]">
                    <span className="font-mono font-semibold text-amber-300/90 truncate">
                      {visitor.role}
                    </span>
                    {activePermit ? (
                      <span className="font-mono tabular-nums text-teal-300 whitespace-nowrap">
                        بالداخل · {activePermit.entryTime}
                      </span>
                    ) : (
                      <span className="text-slate-500 whitespace-nowrap">لم يدخل بعد</span>
                    )}
                  </div>
                </div>

                {activePermit ? (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleQuickVisitorExit(visitor, activePermit)}
                    className="w-full px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 border border-emerald-500/40 text-emerald-300 hover:text-white disabled:opacity-60 text-[11px] font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{isBusy ? 'جاري التسجيل...' : 'خروج'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleQuickVisitorEntry(visitor)}
                    className="w-full px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-slate-950 text-[11px] font-extrabold transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>{isBusy ? 'جاري التسجيل...' : 'دخول'}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Create Permit Form */}
      <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-white">إصدار تصريح دخول / حركة بوابة</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              إدارة دخول العمال والمقاولين والزوار والمركبات وتصاريح الخروج
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-950/80 rounded-xl border border-slate-800">
            {(Object.keys(PERMIT_CATEGORY_LABELS) as PermitCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  category === cat ? 'bg-sky-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                {PERMIT_CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">الاسم الكامل *</label>
            <input
              type="text"
              required
              maxLength={120}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="الاسم الثلاثي"
              className="w-full bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">الشركة / الصفة</label>
            <input
              type="text"
              maxLength={120}
              value={companyOrRelation}
              onChange={(e) => setCompanyOrRelation(e.target.value)}
              placeholder={category === 'worker' ? 'شركة الصيانة / المقاول' : 'ولي أمر / ضيف'}
              className="w-full bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">رقم البطاقة / الهوية</label>
            <input
              type="text"
              maxLength={40}
              value={idNumber}
              onChange={(e) => setIdNumber(e.target.value)}
              placeholder="آخر 4 أرقام أو الرقم القومي"
              className="w-full bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2.5 text-xs font-mono text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">رقم الهاتف</label>
            <input
              type="tel"
              maxLength={32}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01XXXXXXXXX"
              className="w-full bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2.5 text-xs font-mono text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">سبب الدخول / المهمة *</label>
            <input
              type="text"
              required
              maxLength={200}
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="صيانة تكييف / اجتماع إداري"
              className="w-full bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">الجهة / الشخص المستضيف</label>
            <input
              type="text"
              maxLength={120}
              value={hostOrDepartment}
              onChange={(e) => setHostOrDepartment(e.target.value)}
              placeholder="إدارة الصيانة / مكتب القبول"
              className="w-full bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">لوحة المركبة (إن وجدت)</label>
            <input
              type="text"
              maxLength={40}
              value={vehiclePlate}
              onChange={(e) => setVehiclePlate(e.target.value)}
              placeholder="س ر ج 1234"
              className="w-full bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">بطاقة الزائر</label>
              <input
                type="text"
                maxLength={30}
                value={badgeNumber}
                onChange={(e) => setBadgeNumber(e.target.value)}
                placeholder="B-12"
                className="w-full bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2.5 text-xs font-mono text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">ساعات متوقعة</label>
              <input
                type="number"
                min={1}
                max={24}
                value={expectedHours}
                onChange={(e) => setExpectedHours(parseInt(e.target.value, 10) || 4)}
                className="w-full bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2.5 text-xs font-mono text-white outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
          <div className="sm:w-52">
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">البوابة</label>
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
          <div className="flex-1">
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">ملاحظات إضافية</label>
            <input
              type="text"
              maxLength={400}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="معدات مسجلة أو تفاصيل إضافية..."
              className="w-full bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-teal-500 hover:from-sky-400 hover:to-teal-400 disabled:opacity-60 text-slate-950 font-extrabold text-xs transition flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{submitting ? 'جاري الإصدار...' : 'إصدار التصريح'}</span>
          </button>
        </div>
      </form>

      {/* Filters & Movement Table */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-950/80 rounded-xl border border-slate-800 overflow-x-auto max-w-full">
            {(
              [
                { id: 'inside', label: `بالداخل (${insideCount})` },
                { id: 'worker', label: 'عمال ومقاولون' },
                { id: 'visitor', label: 'زوار' },
                { id: 'vehicle', label: 'مركبات' },
                { id: 'exit_permit', label: 'تصاريح خروج' },
                { id: 'all', label: 'الكل' },
              ] as Array<{ id: CategoryFilter; label: string }>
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

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث بالاسم، اللوحة، الشركة..."
                className="bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl pr-8 pl-3 py-1.5 text-xs text-white outline-none w-52"
              />
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-teal-400" />
              <span>تصدير CSV</span>
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
            <Car className="w-7 h-7 text-slate-600" />
            <span>لا توجد تصاريح مطابقة للفلتر المحدد.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800/80">
                <tr>
                  <th className="py-3 px-4 font-semibold">الاسم / الشركة</th>
                  <th className="py-3 px-3 font-semibold">النوع والبطاقة</th>
                  <th className="py-3 px-3 font-semibold">الغرض والمستضيف</th>
                  <th className="py-3 px-3 font-semibold">البوابة والتوقيت</th>
                  <th className="py-3 px-3 font-semibold">المدة / الحالة</th>
                  <th className="py-3 px-4 font-semibold text-left">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filtered.map((p) => {
                  const hrs = computeDurationHours(
                    p.dateKey,
                    p.entryTime,
                    { dateKey: todayKey, timeStr: nowTimeStr },
                    p.status === 'exited' ? p.exitTime : undefined,
                  );
                  const isOvertime =
                    p.status === 'inside' &&
                    p.category === 'worker' &&
                    hrs >= settings.workerOvertimeHours;

                  return (
                    <tr key={p.id} className={isOvertime ? 'bg-red-950/25' : 'hover:bg-slate-800/35'}>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-100">{p.fullName}</div>
                        <div className="text-[11px] text-slate-400">
                          {p.companyOrRelation || 'بدون جهة'}
                          {p.vehiclePlate ? ` · لوحة: ${p.vehiclePlate}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="text-slate-200 font-semibold">
                          {PERMIT_CATEGORY_LABELS[p.category]}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {p.badgeNumber ? `بطاقة ${p.badgeNumber}` : p.idNumber || '—'}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="text-slate-200">{p.purpose}</div>
                        <div className="text-[11px] text-slate-400">
                          {p.hostOrDepartment || 'عام'}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="text-slate-300">{p.gate}</div>
                        <div className="text-[11px] font-mono tabular-nums text-slate-400">
                          {p.dateKey} · {p.entryTime}
                          {p.exitTime ? ` ← ${p.exitTime}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {p.status === 'inside' ? (
                          <span
                            className={`font-bold tabular-nums font-mono ${
                              isOvertime ? 'text-red-400' : 'text-sky-300'
                            }`}
                          >
                            {formatDurationAr(hrs)} · {isOvertime ? 'تجاوز الوقت' : 'بالداخل'}
                          </span>
                        ) : p.status === 'exited' ? (
                          <span className="text-emerald-400 font-semibold">
                            غادر ({formatDurationAr(hrs)})
                          </span>
                        ) : (
                          <span className="text-slate-500">ملغي</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-left whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {p.status === 'inside' && (
                            <>
                              <button
                                type="button"
                                onClick={() => onMarkExited(p)}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-emerald-600 text-emerald-300 hover:text-white text-[11px] font-bold transition flex items-center gap-1 cursor-pointer"
                              >
                                <LogOut className="w-3.5 h-3.5" />
                                <span>خروج</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onCancelPermit(p)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-amber-500/10 transition cursor-pointer"
                                title="إلغاء التصريح"
                              >
                                <Ban className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => onDelete(p)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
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
    </div>
  );
}
