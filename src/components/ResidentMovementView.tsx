import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  LogIn,
  LogOut,
  MapPin,
  Plane,
  Search,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  RESIDENT_LOG_STATUS_LABELS,
  RESIDENT_MOVEMENT_LABELS,
  type ResidentLog,
  type ResidentMovementType,
} from '../types';
import {
  CAMPUS_HOUSING_UNITS,
  loadResidentPhotoOverrides,
  type HousingUnit,
} from '../lib/defaultResidents';
import { normalizeArabicName } from '../lib/defaultWorkers';
import { downloadCsv } from '../lib/time';

export interface ResidentMovementFormPayload {
  residentName: string;
  buildingApt: string;
  movementType: ResidentMovementType;
  dateKey: string;
  exitTime: string;
  returnDateKey: string;
  destination: string;
  notes: string;
}

interface ResidentOption {
  key: string;
  name: string;
  buildingApt: string;
  aptNo: string;
  extNo: string;
  photo?: string;
}

function buildResidentOptions(): ResidentOption[] {
  const overrides = loadResidentPhotoOverrides();
  const options: ResidentOption[] = [];
  const seen = new Set<string>();

  const getPhoto = (unit: HousingUnit, slot: 'primary' | 'spouse') => {
    const k = `${unit.id}:${slot}`;
    if (k in overrides) return overrides[k] || undefined;
    return slot === 'primary' ? unit.primaryPhoto : unit.spousePhoto;
  };

  CAMPUS_HOUSING_UNITS.forEach((unit) => {
    if (unit.unitType !== 'occupied') return;
    const buildingApt = `${unit.building} - Apt ${unit.aptNo}${unit.extNo ? ` (Ext ${unit.extNo})` : ''}`;

    const addPerson = (name: string | undefined, slot: 'primary' | 'spouse') => {
      const clean = (name || '').trim();
      if (!clean) return;
      const norm = clean.toLowerCase();
      if (seen.has(norm)) return;
      seen.add(norm);
      options.push({
        key: `${unit.id}-${slot}`,
        name: clean,
        buildingApt,
        aptNo: unit.aptNo,
        extNo: unit.extNo,
        photo: getPhoto(unit, slot),
      });
    };

    addPerson(unit.primaryName, 'primary');
    addPerson(unit.spouseName, 'spouse');
  });

  return options;
}

interface ResidentMovementViewProps {
  todayKey: string;
  nowTimeStr: string;
  isAdmin: boolean;
  canEditTime: boolean;
  logs: ResidentLog[];
  initialPrefill?: {
    residentName: string;
    buildingApt: string;
    movementType: ResidentMovementType;
  } | null;
  onClearPrefill?: () => void;
  onAddLog: (payload: ResidentMovementFormPayload) => Promise<void>;
  onMarkReturned: (log: ResidentLog) => Promise<void>;
  onDeleteLog: (log: ResidentLog) => void;
}

type LogFilter = 'all' | 'active_out' | 'traveling' | 'exit' | 'travel' | 'returned';

export function ResidentMovementView({
  todayKey,
  nowTimeStr,
  isAdmin,
  canEditTime,
  logs,
  initialPrefill,
  onClearPrefill,
  onAddLog,
  onMarkReturned,
  onDeleteLog,
}: ResidentMovementViewProps) {
  const residentOptions = useMemo(() => buildResidentOptions(), []);

  const [residentName, setResidentName] = useState(initialPrefill?.residentName || '');
  const [buildingApt, setBuildingApt] = useState(initialPrefill?.buildingApt || '');
  const [movementType, setMovementType] = useState<ResidentMovementType>(
    initialPrefill?.movementType || 'exit',
  );
  const [dateKey, setDateKey] = useState(todayKey);
  const [exitTime, setExitTime] = useState(nowTimeStr);
  const [destination, setDestination] = useState('');
  const [returnDateKey, setReturnDateKey] = useState('');
  const [notes, setNotes] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [saving, setSaving] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<LogFilter>('all');

  // Consume external prefill when switching from Housing Directory cards
  useEffect(() => {
    if (initialPrefill) {
      setResidentName(initialPrefill.residentName);
      setBuildingApt(initialPrefill.buildingApt);
      setMovementType(initialPrefill.movementType);
      setDateKey(todayKey);
      setExitTime(nowTimeStr);
      onClearPrefill?.();
    }
  }, [initialPrefill, todayKey, nowTimeStr, onClearPrefill]);

  const matchingOptions = useMemo(() => {
    const q = normalizeArabicName(residentName.trim().toLowerCase());
    if (!q) return residentOptions.slice(0, 10);
    return residentOptions
      .filter((opt) =>
        normalizeArabicName(
          `${opt.name} ${opt.buildingApt} ${opt.aptNo} ${opt.extNo}`.toLowerCase(),
        ).includes(q),
      )
      .slice(0, 10);
  }, [residentName, residentOptions]);

  const stats = useMemo(() => {
    const activeOut = logs.filter((l) => l.status === 'out' && l.movementType === 'exit').length;
    const activeTravel = logs.filter((l) => l.status === 'out' && l.movementType === 'travel').length;
    const returned = logs.filter((l) => l.status === 'returned').length;
    return { activeOut, activeTravel, returned };
  }, [logs]);

  const activeNowLogs = useMemo(() => logs.filter((l) => l.status === 'out'), [logs]);

  const filteredLogs = useMemo(() => {
    const q = normalizeArabicName(searchQuery.trim().toLowerCase());
    return logs.filter((l) => {
      if (filter === 'active_out' && !(l.status === 'out' && l.movementType === 'exit')) {
        return false;
      }
      if (filter === 'traveling' && !(l.status === 'out' && l.movementType === 'travel')) {
        return false;
      }
      if (filter === 'exit' && l.movementType !== 'exit') return false;
      if (filter === 'travel' && l.movementType !== 'travel') return false;
      if (filter === 'returned' && l.status !== 'returned') return false;
      if (!q) return true;
      return normalizeArabicName(
        `${l.residentName} ${l.buildingApt} ${l.destination} ${l.notes}`.toLowerCase(),
      ).includes(q);
    });
  }, [logs, searchQuery, filter]);

  const handleSelectOption = (opt: ResidentOption) => {
    setResidentName(opt.name);
    setBuildingApt(opt.buildingApt);
    setShowDropdown(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (residentName.trim().length < 2) return;
    setSaving(true);
    try {
      await onAddLog({
        residentName: residentName.trim(),
        buildingApt: buildingApt.trim(),
        movementType,
        dateKey: dateKey || todayKey,
        exitTime: canEditTime ? exitTime : nowTimeStr,
        returnDateKey: movementType === 'travel' ? returnDateKey : '',
        destination: movementType === 'travel' ? destination.trim() : '',
        notes: notes.trim(),
      });
      setResidentName('');
      setBuildingApt('');
      setDestination('');
      setReturnDateKey('');
      setNotes('');
      setDateKey(todayKey);
      setExitTime(nowTimeStr);
      setShowDropdown(false);
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      `resident_exit_travel_${todayKey}.csv`,
      [
        'اسم المقيم',
        'المبنى / الشقة',
        'النوع',
        'تاريخ الخروج / السفر',
        'وقت الخروج',
        'جهة السفر',
        'تاريخ العودة',
        'وقت العودة',
        'الحالة',
        'ملاحظات',
        'مسجل بواسطة',
      ],
      filteredLogs.map((l) => [
        l.residentName,
        l.buildingApt,
        RESIDENT_MOVEMENT_LABELS[l.movementType],
        l.dateKey,
        l.exitTime,
        l.destination,
        l.returnDateKey,
        l.returnTime,
        RESIDENT_LOG_STATUS_LABELS[l.status],
        l.notes,
        l.recordedByName,
      ]),
    );
  };

  const filterChips: Array<{ id: LogFilter; label: string }> = [
    { id: 'all', label: `الكل (${logs.length})` },
    { id: 'traveling', label: `مسافرون حالياً (${stats.activeTravel})` },
    { id: 'active_out', label: `خارج الحرم (${stats.activeOut})` },
    { id: 'travel', label: 'كل السفر' },
    { id: 'exit', label: 'كل الخروج' },
    { id: 'returned', label: `عادوا (${stats.returned})` },
  ];

  return (
    <div className="space-y-5">
      {/* Live Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="glass-panel rounded-2xl p-4 border border-amber-500/30 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
            <LogOut className="w-5 h-5 text-amber-300" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400">خارج الحرم الآن (خروج)</p>
            <p className="text-2xl font-black text-white">{stats.activeOut}</p>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4 border border-sky-500/30 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center shrink-0">
            <Plane className="w-5 h-5 text-sky-300" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400">مسافرون حالياً</p>
            <p className="text-2xl font-black text-sky-300">{stats.activeTravel}</p>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4 border border-emerald-500/25 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5 text-emerald-300" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400">عادوا للحرم</p>
            <p className="text-2xl font-black text-emerald-300">{stats.returned}</p>
          </div>
        </div>
      </div>

      {/* Quick Autocomplete Checkout & Travel Form */}
      <form
        onSubmit={handleSubmit}
        className="glass-panel rounded-3xl p-4 sm:p-5 border border-teal-500/30 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
          <div>
            <h2 className="text-sm sm:text-base font-black text-white">
              تسجيل خروج أو سفر مقيم سريع
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              اكتب أي جزء من اسم المقيم ليظهر لك فوراً مع صورته ورقم الشقة والتحويلة
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-950/90 border border-slate-800 p-1 rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => setMovementType('exit')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                movementType === 'exit'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>تسجيل خروج</span>
            </button>
            <button
              type="button"
              onClick={() => setMovementType('travel')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                movementType === 'travel'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Plane className="w-3.5 h-3.5" />
              <span>سفر مقيم</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Resident Name with Live Autocomplete */}
          <div className="relative sm:col-span-2">
            <label className="block text-[11px] font-bold text-slate-300 mb-1">
              اسم المقيم <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={residentName}
              onFocus={() => setShowDropdown(true)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 180)}
              onChange={(e) => {
                setResidentName(e.target.value);
                setShowDropdown(true);
              }}
              placeholder="ابدأ بكتابة الاسم (مثال: Heather, Dina, Erik, Lowery...)"
              className="w-full bg-slate-950/90 border border-teal-500/40 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
            />

            {showDropdown && matchingOptions.length > 0 && (
              <div className="absolute z-30 right-0 left-0 mt-1.5 max-h-64 overflow-y-auto rounded-2xl bg-slate-950 border border-teal-500/40 shadow-2xl divide-y divide-slate-800/70">
                {matchingOptions.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelectOption(opt);
                    }}
                    className="w-full px-3 py-2 flex items-center gap-2.5 text-right hover:bg-teal-500/15 transition cursor-pointer"
                  >
                    {opt.photo ? (
                      <img
                        src={opt.photo}
                        alt={opt.name}
                        className="w-9 h-9 rounded-lg object-cover object-top border border-slate-700 shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0">
                        <User className="w-4 h-4 text-slate-400" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1 text-right">
                      <p className="text-xs font-extrabold text-white truncate" dir="ltr">
                        {opt.name}
                      </p>
                      <p className="text-[10px] text-teal-300 font-mono truncate" dir="ltr">
                        {opt.buildingApt}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">
              المبنى / الشقة (تلقائي)
            </label>
            <input
              type="text"
              maxLength={120}
              value={buildingApt}
              onChange={(e) => setBuildingApt(e.target.value)}
              placeholder="ROY - Apt 1 (Ext 121)"
              className="w-full bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">
              {movementType === 'travel' ? 'تاريخ السفر' : 'التاريخ'}
            </label>
            <input
              type="date"
              value={dateKey}
              onChange={(e) => setDateKey(e.target.value)}
              className="w-full bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
            />
          </div>

          {movementType === 'travel' && (
            <>
              <div>
                <label className="block text-[11px] font-bold text-sky-300 mb-1">
                  جهة السفر / المكان
                </label>
                <input
                  type="text"
                  maxLength={160}
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="مثال: القاهرة / مطار الإسكندرية / السفر للخارج"
                  className="w-full bg-slate-950/90 border border-sky-500/40 focus:border-sky-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-sky-300 mb-1">
                  تاريخ العودة المتوقع
                </label>
                <input
                  type="date"
                  value={returnDateKey}
                  onChange={(e) => setReturnDateKey(e.target.value)}
                  className="w-full bg-slate-950/90 border border-sky-500/40 focus:border-sky-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">
              {movementType === 'travel' ? 'وقت المغادرة' : 'وقت الخروج'}
            </label>
            <input
              type="time"
              value={canEditTime ? exitTime : nowTimeStr}
              disabled={!canEditTime}
              onChange={(e) => setExitTime(e.target.value)}
              className="w-full bg-slate-950/90 border border-slate-700 disabled:opacity-60 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
            />
          </div>

          <div className={movementType === 'travel' ? 'sm:col-span-1' : 'sm:col-span-2'}>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">ملاحظات</label>
            <input
              type="text"
              maxLength={400}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                movementType === 'travel'
                  ? 'تفاصيل الرحلة / تسليم مفتاح / توصية...'
                  : 'سبب الخروج أو ملاحظات البوابة...'
              }
              className="w-full bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={saving || residentName.trim().length < 2}
              className={`w-full py-2.5 px-4 rounded-xl disabled:opacity-50 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                movementType === 'travel'
                  ? 'bg-sky-500 hover:bg-sky-400'
                  : 'bg-amber-500 hover:bg-amber-400'
              }`}
            >
              {movementType === 'travel' ? (
                <Plane className="w-4 h-4" />
              ) : (
                <LogOut className="w-4 h-4" />
              )}
              <span>
                {saving
                  ? 'جاري الحفظ...'
                  : movementType === 'travel'
                    ? 'تسجيل سفر المقيم'
                    : 'تسجيل خروج الآن'}
              </span>
            </button>
          </div>
        </div>
      </form>

      {/* Active Outside / Traveling Cards */}
      {activeNowLogs.length > 0 && (
        <div className="glass-panel rounded-3xl p-4 sm:p-5 border border-amber-500/30 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-300" />
              <span>مقيمون بالخارج / مسافرون حالياً ({activeNowLogs.length})</span>
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {activeNowLogs.map((l) => (
              <div
                key={l.id}
                className={`rounded-2xl p-3.5 border flex flex-col gap-2.5 ${
                  l.movementType === 'travel'
                    ? 'bg-sky-950/35 border-sky-500/35'
                    : 'bg-amber-950/25 border-amber-500/35'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-black text-white truncate" dir="ltr">
                      {l.residentName}
                    </p>
                    {l.buildingApt && (
                      <p className="text-[11px] text-slate-300 font-mono truncate" dir="ltr">
                        {l.buildingApt}
                      </p>
                    )}
                  </div>
                  <span
                    className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
                      l.movementType === 'travel'
                        ? 'bg-sky-500/20 text-sky-200 border-sky-400/40'
                        : 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                    }`}
                  >
                    {l.movementType === 'travel' ? (
                      <Plane className="w-3 h-3" />
                    ) : (
                      <LogOut className="w-3 h-3" />
                    )}
                    <span>{RESIDENT_MOVEMENT_LABELS[l.movementType]}</span>
                  </span>
                </div>

                <div className="text-[11px] text-slate-300 space-y-1">
                  <p>
                    الخروج: <span className="font-mono text-white">{l.dateKey}</span> —{' '}
                    <span className="font-mono text-white">{l.exitTime}</span>
                  </p>
                  {l.destination && (
                    <p className="flex items-center gap-1 text-sky-200 font-bold">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>{l.destination}</span>
                    </p>
                  )}
                  {l.returnDateKey && (
                    <p className="text-amber-200">
                      العودة المتوقعة: <span className="font-mono font-bold">{l.returnDateKey}</span>
                    </p>
                  )}
                  {l.notes && <p className="text-slate-400">{l.notes}</p>}
                </div>

                <button
                  type="button"
                  onClick={() => void onMarkReturned(l)}
                  className="w-full py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>تسجيل عودة للحرم الآن</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* History Log */}
      <div className="glass-panel rounded-3xl p-4 sm:p-5 border border-slate-800 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث بالاسم، الشقة، جهة السفر، أو الملاحظات..."
              className="w-full bg-slate-950/90 border border-slate-700 focus:border-sky-400 rounded-xl pr-9 pl-8 py-2 text-xs text-white outline-none"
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

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredLogs.length === 0}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>تصدير CSV ({filteredLogs.length})</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {filterChips.map((chip) => {
            const active = filter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilter(chip.id)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                  active
                    ? 'bg-sky-500/20 text-sky-200 border-sky-400/50'
                    : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {filteredLogs.length === 0 ? (
          <div className="py-10 text-center rounded-2xl bg-slate-950/40 border border-dashed border-slate-800">
            <Plane className="w-8 h-8 text-slate-600 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-400">
              {logs.length === 0
                ? 'لا توجد حركات خروج أو سفر مسجلة للمقيمين بعد.'
                : 'لا توجد سجلات مطابقة للبحث الحالي.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-800">
            <table className="w-full text-xs text-right min-w-[780px]">
              <thead className="bg-slate-950/90 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-3 font-bold">اسم المقيم</th>
                  <th className="py-2.5 px-3 font-bold">النوع</th>
                  <th className="py-2.5 px-3 font-bold">تاريخ / وقت الخروج</th>
                  <th className="py-2.5 px-3 font-bold">جهة السفر</th>
                  <th className="py-2.5 px-3 font-bold">العودة</th>
                  <th className="py-2.5 px-3 font-bold">الحالة</th>
                  <th className="py-2.5 px-3 font-bold text-center">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredLogs.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-800/35 transition">
                    <td className="py-2.5 px-3">
                      <div className="font-extrabold text-white" dir="ltr">
                        {l.residentName}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono" dir="ltr">
                        {l.buildingApt || '—'}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-bold ${
                          l.movementType === 'travel'
                            ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                            : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        }`}
                      >
                        {l.movementType === 'travel' ? (
                          <Plane className="w-3 h-3" />
                        ) : (
                          <LogOut className="w-3 h-3" />
                        )}
                        <span>{RESIDENT_MOVEMENT_LABELS[l.movementType]}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap font-mono text-slate-200">
                      {l.dateKey} {l.exitTime}
                    </td>
                    <td className="py-2.5 px-3 text-slate-300">
                      {l.destination || '—'}
                      {l.notes && (
                        <div className="text-[10px] text-slate-500 truncate max-w-[180px]" title={l.notes}>
                          {l.notes}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap font-mono text-slate-300">
                      {l.returnDateKey
                        ? `${l.returnDateKey}${l.returnTime ? ` ${l.returnTime}` : ''}`
                        : '—'}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-bold ${
                          l.status === 'returned'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : l.movementType === 'travel'
                              ? 'bg-sky-500/15 text-sky-200 border-sky-500/35'
                              : 'bg-amber-500/15 text-amber-200 border-amber-500/35'
                        }`}
                      >
                        {l.status === 'returned'
                          ? 'عاد للحرم'
                          : l.movementType === 'travel'
                            ? 'مسافر'
                            : 'بالخارج'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        {l.status === 'out' && (
                          <button
                            type="button"
                            onClick={() => void onMarkReturned(l)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/35 text-[11px] font-bold cursor-pointer"
                          >
                            عودة
                          </button>
                        )}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => onDeleteLog(l)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-rose-300 border border-slate-700 hover:border-rose-500/40 cursor-pointer"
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
    </div>
  );
}
