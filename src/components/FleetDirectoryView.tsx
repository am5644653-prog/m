import { useMemo, useState } from 'react';
import {
  Briefcase,
  CarFront,
  CheckCircle2,
  Clock,
  IdCard,
  LogIn,
  LogOut,
  MapPin,
  Search,
  User,
  Users,
  X,
} from 'lucide-react';
import type { AttendanceRecord, GatePermit } from '../types';
import { normalizeArabicName } from '../lib/defaultWorkers';
import { findTodayAttendanceForPerson } from '../lib/smartLinks';

export const SCHOOL_FLEET_VEHICLES = [
  '1321',
  '1319',
  '1316',
  '4236',
  '9562',
  '7817',
  '1847',
] as const;

export interface SchoolDriver {
  order: number;
  name: string;
  defaultCar: string;
}

export const SCHOOL_FLEET_DRIVERS: SchoolDriver[] = [
  { order: 1, name: 'رامي فوزي شحاته', defaultCar: '7817' },
  { order: 2, name: 'جرجس ملاك فخري', defaultCar: '4236' },
  { order: 3, name: 'مينا جابر اسحق', defaultCar: '1316' },
  { order: 4, name: 'احمد جابر احمد', defaultCar: '1319' },
  { order: 5, name: 'مؤمن محمود محمد عبد الناصر', defaultCar: '1321' },
];

interface FleetDirectoryViewProps {
  vehiclePermits: GatePermit[];
  todayKey: string;
  todayAttendance?: AttendanceRecord[];
  onQuickExit: (prefill: { driverName?: string; vehiclePlate?: string }) => void;
  onOpenReturn: (permit: GatePermit) => void;
}

type DirectoryFilter = 'all' | 'vehicles' | 'drivers' | 'outside';

const normalizePlate = (val: string) => val.replace(/\s+/g, '').trim();

const matchesDriver = (permitName: string, driverName: string) => {
  const p = normalizeArabicName(permitName.toLowerCase());
  const d = normalizeArabicName(driverName.toLowerCase());
  if (!p || !d) return false;
  if (p === d || p.includes(d) || d.includes(p)) return true;
  // Match first two tokens for legacy shortened entries (e.g. "أحمد جابر" vs "احمد جابر احمد")
  const dParts = d.split(/\s+/).filter(Boolean);
  const pParts = p.split(/\s+/).filter(Boolean);
  if (dParts.length >= 2 && pParts.length >= 2) {
    return dParts[0] === pParts[0] && dParts[1] === pParts[1];
  }
  return false;
};

export function FleetDirectoryView({
  vehiclePermits,
  todayKey,
  todayAttendance = [],
  onQuickExit,
  onOpenReturn,
}: FleetDirectoryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<DirectoryFilter>('all');

  const outsideVehicles = useMemo(
    () => vehiclePermits.filter((p) => p.status === 'inside'),
    [vehiclePermits],
  );

  const todayCount = useMemo(
    () => vehiclePermits.filter((p) => p.dateKey === todayKey).length,
    [vehiclePermits, todayKey],
  );

  const vehicleStates = useMemo(() => {
    return SCHOOL_FLEET_VEHICLES.map((plate) => {
      const target = normalizePlate(plate);
      const active = outsideVehicles.find((p) => normalizePlate(p.vehiclePlate) === target) || null;
      const lastTrip =
        active ||
        vehiclePermits.find((p) => normalizePlate(p.vehiclePlate) === target) ||
        null;
      const tripsToday = vehiclePermits.filter(
        (p) => p.dateKey === todayKey && normalizePlate(p.vehiclePlate) === target,
      ).length;
      return { plate, active, lastTrip, tripsToday };
    });
  }, [outsideVehicles, vehiclePermits, todayKey]);

  const driverStates = useMemo(() => {
    return SCHOOL_FLEET_DRIVERS.map((driver) => {
      const active = outsideVehicles.find((p) => matchesDriver(p.fullName, driver.name)) || null;
      const lastTrip =
        active ||
        vehiclePermits.find((p) => matchesDriver(p.fullName, driver.name)) ||
        null;
      const tripsToday = vehiclePermits.filter(
        (p) => p.dateKey === todayKey && matchesDriver(p.fullName, driver.name),
      ).length;
      const attendance = findTodayAttendanceForPerson(driver.name, todayAttendance);
      const isCheckedIn = attendance?.status === 'in';
      const isCheckedOut = attendance?.status === 'out';
      const isReadyForWork = isCheckedIn && !active;
      return {
        driver,
        active,
        lastTrip,
        tripsToday,
        attendance,
        isCheckedIn,
        isCheckedOut,
        isReadyForWork,
      };
    });
  }, [outsideVehicles, vehiclePermits, todayKey, todayAttendance]);

  const readyDriversCount = driverStates.filter((d) => d.isReadyForWork).length;
  const outsideCarsCount = vehicleStates.filter((v) => Boolean(v.active)).length;
  const availableCarsCount = SCHOOL_FLEET_VEHICLES.length - outsideCarsCount;

  const filteredVehicles = useMemo(() => {
    if (filter === 'drivers') return [];
    const q = normalizeArabicName(searchQuery.trim().toLowerCase());
    return vehicleStates.filter((item) => {
      if (filter === 'outside' && !item.active) return false;
      if (!q) return true;
      const haystack = normalizeArabicName(
        `${item.plate} ${item.lastTrip?.fullName || ''} ${item.lastTrip?.hostOrDepartment || ''} ${item.lastTrip?.companyOrRelation || ''}`.toLowerCase(),
      );
      return haystack.includes(q);
    });
  }, [vehicleStates, filter, searchQuery]);

  const filteredDrivers = useMemo(() => {
    if (filter === 'vehicles') return [];
    const q = normalizeArabicName(searchQuery.trim().toLowerCase());
    return driverStates.filter((item) => {
      if (filter === 'outside' && !item.active) return false;
      if (!q) return true;
      const haystack = normalizeArabicName(
        `${item.driver.name} ${item.driver.defaultCar} ${item.lastTrip?.vehiclePlate || ''} ${item.lastTrip?.hostOrDepartment || ''} ${item.lastTrip?.companyOrRelation || ''}`.toLowerCase(),
      );
      return haystack.includes(q);
    });
  }, [driverStates, filter, searchQuery]);

  const filterChips: Array<{ id: DirectoryFilter; label: string }> = [
    { id: 'all', label: `الكل (${SCHOOL_FLEET_VEHICLES.length} سيارات · ${SCHOOL_FLEET_DRIVERS.length} سائقين)` },
    { id: 'vehicles', label: `السيارات (${SCHOOL_FLEET_VEHICLES.length})` },
    { id: 'drivers', label: `السائقون (${SCHOOL_FLEET_DRIVERS.length})` },
    { id: 'outside', label: `بالخارج الآن (${outsideCarsCount})` },
  ];

  return (
    <div className="space-y-5">
      {/* Totals Summary Bar matching HousingDirectoryView */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="glass-panel rounded-2xl p-3.5 border border-sky-500/25 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center shrink-0">
            <CarFront className="w-5 h-5 text-sky-300" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400">سيارات المدرسة</p>
            <p className="text-xl font-black text-white">{SCHOOL_FLEET_VEHICLES.length}</p>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-3.5 border border-teal-500/25 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5 text-teal-300" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400">سائقون جاهزون للعمل</p>
            <p className="text-xl font-black text-teal-300">
              {readyDriversCount}
              <span className="text-xs font-bold text-slate-500 mr-1">/ {SCHOOL_FLEET_DRIVERS.length}</span>
            </p>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-3.5 border border-amber-500/25 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
            <LogOut className="w-5 h-5 text-amber-300" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400">بالخارج الآن</p>
            <p className="text-xl font-black text-amber-300">{outsideCarsCount}</p>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-3.5 border border-emerald-500/30 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5 text-emerald-300" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400">متاحة بالحرم ({todayCount} حركة اليوم)</p>
            <p className="text-xl font-black text-emerald-300">{availableCarsCount}</p>
          </div>
        </div>
      </div>

      {/* Search + Filter Chips */}
      <div className="glass-panel rounded-3xl p-4 border border-slate-800 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-lg">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث برقم السيارة (1321، 1847...) أو اسم السائق أو المأمورية..."
              className="w-full bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl pr-9 pl-8 py-2 text-xs text-white outline-none"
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

          <p className="text-[11px] text-slate-400">
            اضغط «خروج» على أي سيارة أو سائق لبدء تسجيل الحركة مباشرة
          </p>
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
                    ? 'bg-teal-500/20 text-teal-200 border-teal-400/50'
                    : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty State */}
      {filteredVehicles.length === 0 && filteredDrivers.length === 0 && (
        <div className="glass-panel rounded-3xl py-10 text-center border border-dashed border-slate-800">
          <CarFront className="w-8 h-8 text-slate-600 mx-auto mb-2" />
          <p className="text-xs font-bold text-slate-400">
            لا توجد سيارات أو سائقون مطابقون للتصفية الحالية.
          </p>
        </div>
      )}

      {/* Vehicles Directory Section (7 cars) */}
      {filteredVehicles.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center">
                <CarFront className="w-4 h-4 text-sky-300" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-black text-white">أسطول سيارات المدرسة</h3>
                <p className="text-[11px] text-slate-400 font-semibold">
                  متابعة الحالة المباشرة ومكان الانتظار وآخر سائق لكل سيارة
                </p>
              </div>
            </div>
            <span className="text-[11px] font-bold text-slate-300 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-lg">
              {filteredVehicles.length} سيارات
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {filteredVehicles.map(({ plate, active, lastTrip, tripsToday }) => (
              <div
                key={plate}
                className={`glass-panel rounded-2xl p-3.5 border transition flex flex-col gap-3 ${
                  active
                    ? 'border-amber-500/45 bg-amber-950/20'
                    : 'border-slate-800 hover:border-teal-400/50'
                }`}
              >
                {/* Header */}
                <div className="flex items-center justify-between gap-2 border-b border-slate-800/70 pb-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white text-slate-950 font-mono text-sm font-black shadow-sm border border-slate-300">
                    {plate}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                      active
                        ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                        : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    }`}
                  >
                    {active ? 'بالخارج الآن' : 'بالداخل'}
                  </span>
                </div>

                {/* Body */}
                <div className="space-y-1.5 text-xs flex-1">
                  {active ? (
                    <>
                      <div className="flex items-center gap-1.5 text-white font-extrabold">
                        <User className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        <span className="truncate">{active.fullName}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-amber-200">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>
                          خروج: <span className="font-mono font-bold">{active.entryTime}</span>
                        </span>
                      </div>
                      {active.companyOrRelation && (
                        <div className="flex items-center gap-1.5 text-[11px] text-violet-300 font-bold">
                          <Briefcase className="w-3 h-3 shrink-0" />
                          <span className="truncate">{active.companyOrRelation}</span>
                        </div>
                      )}
                      {active.hostOrDepartment && (
                        <div className="flex items-center gap-1.5 text-[11px] text-teal-300">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="truncate">{active.hostOrDepartment}</span>
                        </div>
                      )}
                    </>
                  ) : lastTrip ? (
                    <>
                      <div className="text-[11px] text-slate-400">
                        آخر سائق:{' '}
                        <span className="text-slate-200 font-bold">{lastTrip.fullName}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        آخر عودة: {lastTrip.exitTime || lastTrip.entryTime} ({lastTrip.dateKey})
                      </div>
                      {lastTrip.hostOrDepartment && (
                        <div className="flex items-center gap-1.5 text-[11px] text-teal-300">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="truncate">{lastTrip.hostOrDepartment}</span>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-[11px] text-slate-500 py-1">
                      لا توجد حركات مسجلة لهذه السيارة بعد
                    </div>
                  )}
                </div>

                {/* Footer Action */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/60">
                  <span className="text-[10px] font-bold text-slate-400">
                    اليوم: <span className="text-white font-mono">{tripsToday}</span>
                  </span>

                  {active ? (
                    <button
                      type="button"
                      onClick={() => onOpenReturn(active)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-extrabold flex items-center gap-1 cursor-pointer transition"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>تسجيل دخول</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onQuickExit({ vehiclePlate: plate })}
                      className="px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 border border-sky-500/35 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>خروج</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Drivers Directory Section (5 drivers) */}
      {filteredDrivers.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center">
                <IdCard className="w-4 h-4 text-teal-300" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-black text-white">دليل سائقي المدرسة</h3>
                <p className="text-[11px] text-slate-400 font-semibold">
                  اضغط «خروج» بجانب السائق لتسجيل حركته مع تعبئة اسمه ورقم سيارته المعتادة تلقائياً
                </p>
              </div>
            </div>
            <span className="text-[11px] font-bold text-slate-300 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-lg">
              {filteredDrivers.length} سائقين
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {filteredDrivers.map(({ driver, active, lastTrip, tripsToday, attendance, isReadyForWork, isCheckedOut }) => (
              <div
                key={driver.order}
                className={`glass-panel rounded-2xl p-3.5 border transition flex flex-col gap-3 ${
                  active
                    ? 'border-amber-500/45 bg-amber-950/20'
                    : isReadyForWork
                      ? 'border-emerald-500/45 bg-emerald-950/15'
                      : 'border-slate-800 hover:border-teal-400/50'
                }`}
              >
                {/* Header */}
                <div className="flex items-center justify-between gap-2 border-b border-slate-800/70 pb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-teal-500/15 border border-teal-500/35 text-teal-200 font-mono text-xs font-black flex items-center justify-center shrink-0">
                      {driver.order}
                    </span>
                    <span className="text-sm font-black text-white truncate">{driver.name}</span>
                  </div>
                  <span
                    className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-md border inline-flex items-center gap-1 ${
                      active
                        ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                        : isReadyForWork
                          ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/45'
                          : isCheckedOut
                            ? 'bg-slate-800 text-slate-400 border-slate-700'
                            : 'bg-slate-900/90 text-slate-400 border-slate-700/70'
                    }`}
                  >
                    {isReadyForWork && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    )}
                    {active
                      ? 'في مأمورية'
                      : isReadyForWork
                        ? 'جاهز للعمل'
                        : isCheckedOut
                          ? 'انصرف'
                          : 'لم يسجل حضور'}
                  </span>
                </div>

                {/* Body */}
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-xl bg-slate-800/80 border border-slate-700 flex items-center justify-center text-teal-300 shrink-0">
                    <User className="w-6 h-6" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1 text-xs">
                    {active ? (
                      <>
                        <div className="flex items-center gap-1.5 text-white font-bold">
                          <CarFront className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                          <span>
                            سيارة{' '}
                            <span className="font-mono text-amber-200">
                              {active.vehiclePlate || driver.defaultCar}
                            </span>
                          </span>
                        </div>
                        <div className="text-[11px] text-amber-200 font-mono">
                          وقت الخروج: {active.entryTime}
                        </div>
                        {active.companyOrRelation && (
                          <div className="flex items-center gap-1 text-[11px] text-violet-300 font-bold">
                            <Briefcase className="w-3 h-3 shrink-0" />
                            <span className="truncate">{active.companyOrRelation}</span>
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        <div className="flex items-center gap-1.5 text-slate-300">
                          <CarFront className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                          <span>
                            السيارة المعتادة:{' '}
                            <span className="font-mono font-black text-sky-200">
                              {driver.defaultCar}
                            </span>
                          </span>
                        </div>
                        {attendance && (
                          <div
                            className={`text-[11px] font-bold flex items-center gap-1 ${
                              isReadyForWork ? 'text-emerald-300' : 'text-slate-400'
                            }`}
                          >
                            <Clock className="w-3 h-3 shrink-0" />
                            <span>
                              {isReadyForWork
                                ? `حاضر من ${attendance.checkInTime} (مرتبط بالحضور)`
                                : `حضر ${attendance.checkInTime} · انصرف ${attendance.checkOutTime || '—'}`}
                            </span>
                          </div>
                        )}
                        {lastTrip ? (
                          <div className="text-[11px] text-slate-400">
                            آخر حركة: سيارة{' '}
                            <span className="font-mono text-slate-200">
                              {lastTrip.vehiclePlate || '—'}
                            </span>{' '}
                            · {lastTrip.exitTime || lastTrip.entryTime}
                          </div>
                        ) : (
                          !attendance && (
                            <div className="text-[11px] text-slate-500">لا توجد حركات مسجلة بعد</div>
                          )
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Footer Action */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/60">
                  <span className="text-[10px] font-bold text-slate-400">
                    مشاوير اليوم: <span className="text-white font-mono">{tripsToday}</span>
                  </span>

                  {active ? (
                    <button
                      type="button"
                      onClick={() => onOpenReturn(active)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-extrabold flex items-center gap-1 cursor-pointer transition"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>تسجيل دخول</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        onQuickExit({
                          driverName: driver.name,
                          vehiclePlate: driver.defaultCar,
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-500/35 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>خروج</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
