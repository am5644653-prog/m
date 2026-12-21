import { useMemo, useState } from 'react';
import {
  Baby,
  Briefcase,
  Building2,
  CarFront,
  DoorClosed,
  Home,
  Image as ImageIcon,
  LogOut,
  Phone,
  Plane,
  Search,
  User,
  Users,
  X,
} from 'lucide-react';
import type { ResidentLog, ResidentMovementType } from '../types';
import {
  ALL_RESIDENT_PORTRAITS,
  CAMPUS_HOUSING_UNITS,
  HOUSING_BUILDING_LABELS,
  HOUSING_BUILDINGS,
  HOUSING_TOTALS,
  loadResidentPhotoOverrides,
  saveResidentPhotoOverrides,
  type HousingBuilding,
  type HousingUnit,
  type PhotoOverridesMap,
} from '../lib/defaultResidents';
import { normalizeArabicName } from '../lib/defaultWorkers';

interface HousingDirectoryViewProps {
  canEdit: boolean;
  activeLogs: ResidentLog[];
  onQuickMovement: (prefill: {
    residentName: string;
    buildingApt: string;
    movementType: ResidentMovementType;
  }) => void;
  onRegisterVehicle: (prefill: { fullName: string; unitOrDept: string }) => void;
}

type BuildingFilter = 'all' | HousingBuilding | 'vacant';

export function HousingDirectoryView({
  canEdit,
  activeLogs,
  onQuickMovement,
  onRegisterVehicle,
}: HousingDirectoryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [buildingFilter, setBuildingFilter] = useState<BuildingFilter>('all');
  const [photoOverrides, setPhotoOverrides] = useState<PhotoOverridesMap>(() =>
    loadResidentPhotoOverrides(),
  );
  const [selectedUnit, setSelectedUnit] = useState<HousingUnit | null>(null);
  const [editingSlot, setEditingSlot] = useState<'primary' | 'spouse' | null>(null);

  const getPhoto = (unit: HousingUnit, slot: 'primary' | 'spouse'): string | undefined => {
    const key = `${unit.id}:${slot}`;
    if (key in photoOverrides) {
      return photoOverrides[key] || undefined;
    }
    return slot === 'primary' ? unit.primaryPhoto : unit.spousePhoto;
  };

  const setPhoto = (unit: HousingUnit, slot: 'primary' | 'spouse', url: string) => {
    const key = `${unit.id}:${slot}`;
    const next: PhotoOverridesMap = { ...photoOverrides, [key]: url };
    setPhotoOverrides(next);
    saveResidentPhotoOverrides(next);
    setEditingSlot(null);
  };

  const filteredUnits = useMemo(() => {
    const q = normalizeArabicName(searchQuery.trim().toLowerCase());
    return CAMPUS_HOUSING_UNITS.filter((unit) => {
      if (buildingFilter === 'vacant' && unit.unitType !== 'vacant') return false;
      if (
        buildingFilter !== 'all' &&
        buildingFilter !== 'vacant' &&
        unit.building !== buildingFilter
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        unit.building,
        HOUSING_BUILDING_LABELS[unit.building].ar,
        unit.aptNo,
        unit.extNo,
        unit.primaryName,
        unit.spouseName || '',
        unit.childrenNames.join(' '),
        unit.note || '',
      ]
        .join(' ')
        .toLowerCase();
      return normalizeArabicName(haystack).includes(q);
    });
  }, [searchQuery, buildingFilter]);

  const groupedByBuilding = useMemo(() => {
    const map = new Map<HousingBuilding, HousingUnit[]>();
    HOUSING_BUILDINGS.forEach((b) => map.set(b, []));
    filteredUnits.forEach((unit) => {
      const list = map.get(unit.building);
      if (list) list.push(unit);
    });
    return Array.from(map.entries()).filter(([, units]) => units.length > 0);
  }, [filteredUnits]);

  const filterChips: Array<{ id: BuildingFilter; label: string }> = [
    { id: 'all', label: `الكل (${CAMPUS_HOUSING_UNITS.length})` },
    { id: 'ROY', label: 'ROY (1–13)' },
    { id: 'High School Building', label: 'الثانوي (14–17)' },
    { id: "IN Front of Roy's Building", label: 'أمام روي (18–21)' },
    { id: 'Walters', label: 'Walters (22–27)' },
    { id: 'vacant', label: 'شاغرة' },
  ];

  const renderAvatar = (url: string | undefined, name: string, sizeClass = 'w-12 h-12') => {
    if (url) {
      return (
        <img
          src={url}
          alt={name}
          className={`${sizeClass} rounded-xl object-cover object-top border border-slate-700/80 bg-slate-900 shrink-0`}
        />
      );
    }
    return (
      <div
        className={`${sizeClass} rounded-xl bg-slate-800/80 border border-slate-700 flex items-center justify-center text-slate-400 shrink-0`}
      >
        <User className="w-5 h-5" />
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Totals Summary Bar matching user table (19 / 11 / 13 / 43) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="glass-panel rounded-2xl p-3.5 border border-teal-500/25 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center shrink-0">
            <User className="w-5 h-5 text-teal-300" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400">مقيم رئيسي</p>
            <p className="text-xl font-black text-white">{HOUSING_TOTALS.primary}</p>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-3.5 border border-sky-500/25 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5 text-sky-300" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400">زوج / زوجة</p>
            <p className="text-xl font-black text-white">{HOUSING_TOTALS.spouses}</p>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-3.5 border border-amber-500/25 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
            <Baby className="w-5 h-5 text-amber-300" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400">أطفال</p>
            <p className="text-xl font-black text-white">{HOUSING_TOTALS.children}</p>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-3.5 border border-emerald-500/30 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center shrink-0">
            <Home className="w-5 h-5 text-emerald-300" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400">إجمالي المقيمين</p>
            <p className="text-xl font-black text-emerald-300">{HOUSING_TOTALS.total}</p>
          </div>
        </div>
      </div>

      {/* Search + Building Filters */}
      <div className="glass-panel rounded-3xl p-4 border border-slate-800 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-lg">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث بالاسم، رقم الشقة (22-W1)، التحويلة (121)، اسم الطفل، أو المبنى..."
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
            اضغط على أي شقة لعرض الصور كاملة أو تسجيل سيارة لها
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {filterChips.map((chip) => {
            const active = buildingFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setBuildingFilter(chip.id)}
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

      {/* Building Sections */}
      {groupedByBuilding.length === 0 ? (
        <div className="glass-panel rounded-3xl py-10 text-center border border-dashed border-slate-800">
          <Building2 className="w-8 h-8 text-slate-600 mx-auto mb-2" />
          <p className="text-xs font-bold text-slate-400">لا توجد وحدات مطابقة لنتيجة البحث.</p>
        </div>
      ) : (
        groupedByBuilding.map(([building, units]) => {
          const meta = HOUSING_BUILDING_LABELS[building];
          return (
            <section key={building} className="space-y-3">
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center">
                    <Building2 className="w-4 h-4 text-sky-300" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-white">{meta.ar}</h3>
                    <p className="text-[11px] text-slate-400 font-semibold" dir="ltr">
                      {meta.en}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-slate-300 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-lg">
                  {units.length} وحدة
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {units.map((unit) => {
                  const primaryPhoto = getPhoto(unit, 'primary');
                  const spousePhoto = getPhoto(unit, 'spouse');

                  return (
                    <div
                      key={unit.id}
                      onClick={() => {
                        setSelectedUnit(unit);
                        setEditingSlot(null);
                      }}
                      className={`glass-panel rounded-2xl p-3.5 border transition cursor-pointer flex flex-col gap-3 ${
                        unit.unitType === 'vacant'
                          ? 'border-slate-800/70 bg-slate-950/40 opacity-75 hover:opacity-100'
                          : unit.unitType === 'office'
                            ? 'border-amber-500/30 hover:border-amber-400/60'
                            : unit.unitType === 'linked'
                              ? 'border-slate-700/70 hover:border-teal-500/40'
                              : 'border-slate-800 hover:border-teal-400/50'
                      }`}
                    >
                      {/* Unit Header */}
                      <div className="flex items-center justify-between gap-2 border-b border-slate-800/70 pb-2">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-lg bg-sky-500/15 border border-sky-500/30 text-sky-200 font-mono text-xs font-black">
                            Apt {unit.aptNo}
                          </span>
                          {unit.extNo && (
                            <span
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700 text-teal-300 font-mono text-[11px] font-bold"
                              dir="ltr"
                            >
                              <Phone className="w-3 h-3" />
                              {unit.extNo}
                            </span>
                          )}
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                            unit.unitType === 'vacant'
                              ? 'bg-slate-800 text-slate-400 border-slate-700'
                              : unit.unitType === 'office'
                                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                : unit.unitType === 'linked'
                                  ? 'bg-slate-800/80 text-sky-300 border-slate-700'
                                  : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          }`}
                        >
                          {unit.unitType === 'vacant'
                            ? 'شاغرة'
                            : unit.unitType === 'office'
                              ? 'مكتب'
                              : unit.unitType === 'linked'
                                ? `تابعة لـ ${unit.linkedToApt}`
                                : 'مسكونة'}
                        </span>
                      </div>

                      {/* Body */}
                      {unit.unitType === 'vacant' ? (
                        <div className="flex items-center gap-2 text-slate-500 text-xs py-2">
                          <DoorClosed className="w-4 h-4" />
                          <span>وحدة شاغرة حالياً</span>
                        </div>
                      ) : unit.unitType === 'office' ? (
                        <div className="flex items-center gap-2.5 text-amber-200 py-1.5">
                          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
                            <Briefcase className="w-5 h-5 text-amber-300" />
                          </div>
                          <div>
                            <p className="text-sm font-black text-white" dir="ltr">
                              {unit.primaryName}
                            </p>
                            <p className="text-[11px] text-amber-300/80">{unit.note}</p>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {/* Primary + Spouse */}
                          <div className="flex items-start gap-2.5">
                            {unit.unitType !== 'linked' &&
                              renderAvatar(primaryPhoto, unit.primaryName)}
                            {unit.spouseName &&
                              unit.unitType !== 'linked' &&
                              renderAvatar(spousePhoto, unit.spouseName)}
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <p className="text-xs sm:text-sm font-extrabold text-white leading-snug" dir="ltr">
                                {unit.primaryName}
                              </p>
                              {unit.spouseName && (
                                <p className="text-xs font-semibold text-sky-300 leading-snug" dir="ltr">
                                  &amp; {unit.spouseName}
                                </p>
                              )}
                              {unit.note && (
                                <p className="text-[11px] text-slate-400">{unit.note}</p>
                              )}
                            </div>
                          </div>

                          {/* Children */}
                          {unit.childrenCount > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800/60">
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-md">
                                <Baby className="w-3 h-3" />
                                <span>{unit.childrenCount} أطفال</span>
                              </span>
                              {unit.childrenNames.map((child) => (
                                <span
                                  key={child}
                                  className="text-[11px] font-semibold text-slate-200 bg-slate-900 border border-slate-700 px-2 py-0.5 rounded-md"
                                  dir="ltr"
                                >
                                  {child}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Live Exit / Travel Status + Quick Buttons */}
                          {unit.unitType === 'occupied' && (() => {
                            const names = [unit.primaryName, unit.spouseName]
                              .filter(Boolean)
                              .map((n) => (n as string).toLowerCase());
                            const matchedActive = activeLogs.find(
                              (l) =>
                                l.status === 'out' &&
                                names.some((n) => l.residentName.toLowerCase().includes(n) || n.includes(l.residentName.toLowerCase())),
                            );
                            const fullName = [unit.primaryName, unit.spouseName]
                              .filter(Boolean)
                              .join(' & ');
                            const buildingApt = `${unit.building} - Apt ${unit.aptNo}${
                              unit.extNo ? ` (Ext ${unit.extNo})` : ''
                            }`;

                            return (
                              <div
                                className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/60"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {matchedActive ? (
                                  <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                                      matchedActive.movementType === 'travel'
                                        ? 'bg-sky-500/20 text-sky-200 border-sky-400/40'
                                        : 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                                    }`}
                                  >
                                    {matchedActive.movementType === 'travel' ? (
                                      <Plane className="w-3 h-3" />
                                    ) : (
                                      <LogOut className="w-3 h-3" />
                                    )}
                                    <span>
                                      {matchedActive.movementType === 'travel'
                                        ? 'مسافر الآن'
                                        : 'خارج الحرم'}
                                    </span>
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-bold text-emerald-400/90">
                                    بالداخل
                                  </span>
                                )}
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onQuickMovement({
                                        residentName: unit.primaryName || fullName,
                                        buildingApt,
                                        movementType: 'exit',
                                      })
                                    }
                                    className="px-2 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-500/35 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                                  >
                                    <LogOut className="w-3 h-3" />
                                    <span>خروج</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onQuickMovement({
                                        residentName: unit.primaryName || fullName,
                                        buildingApt,
                                        movementType: 'travel',
                                      })
                                    }
                                    className="px-2 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 border border-sky-500/35 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                                  >
                                    <Plane className="w-3 h-3" />
                                    <span>سفر</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })
      )}

      {/* Unit Detail & Photo Lightbox Modal */}
      {selectedUnit && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4"
          onClick={() => {
            setSelectedUnit(null);
            setEditingSlot(null);
          }}
        >
          <div
            dir="rtl"
            className="glass-panel rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 border border-teal-500/35 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base sm:text-lg font-black text-white">
                    {HOUSING_BUILDING_LABELS[selectedUnit.building].ar} — Apt {selectedUnit.aptNo}
                  </h3>
                  {selectedUnit.extNo && (
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-900 border border-teal-500/40 text-teal-300 font-mono text-xs font-bold"
                      dir="ltr"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      Ext: {selectedUnit.extNo}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5" dir="ltr">
                  {HOUSING_BUILDING_LABELS[selectedUnit.building].en}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedUnit(null);
                  setEditingSlot(null);
                }}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedUnit.unitType === 'vacant' ? (
              <p className="text-sm text-slate-400 py-6 text-center">هذه الوحدة شاغرة حالياً.</p>
            ) : selectedUnit.unitType === 'office' ? (
              <div className="py-4 space-y-2 text-center">
                <Briefcase className="w-10 h-10 text-amber-300 mx-auto" />
                <p className="text-base font-black text-white" dir="ltr">
                  {selectedUnit.primaryName}
                </p>
                {selectedUnit.extNo && (
                  <p className="text-xs text-teal-300 font-mono">تحويلة: {selectedUnit.extNo}</p>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {/* Photos */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 flex flex-col items-center gap-2.5">
                    {renderAvatar(
                      getPhoto(selectedUnit, 'primary'),
                      selectedUnit.primaryName,
                      'w-36 h-44',
                    )}
                    <p className="text-sm font-black text-white text-center" dir="ltr">
                      {selectedUnit.primaryName}
                    </p>
                    {canEdit && selectedUnit.unitType === 'occupied' && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingSlot(editingSlot === 'primary' ? null : 'primary')
                        }
                        className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-teal-300 flex items-center gap-1 cursor-pointer"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>تغيير الصورة</span>
                      </button>
                    )}
                  </div>

                  {selectedUnit.spouseName && (
                    <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 flex flex-col items-center gap-2.5">
                      {renderAvatar(
                        getPhoto(selectedUnit, 'spouse'),
                        selectedUnit.spouseName,
                        'w-36 h-44',
                      )}
                      <p className="text-sm font-black text-sky-300 text-center" dir="ltr">
                        {selectedUnit.spouseName}
                      </p>
                      {canEdit && selectedUnit.unitType === 'occupied' && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingSlot(editingSlot === 'spouse' ? null : 'spouse')
                          }
                          className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-sky-300 flex items-center gap-1 cursor-pointer"
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                          <span>تغيير الصورة</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Inline Photo Picker for Admin/Supervisor */}
                {canEdit && editingSlot && (
                  <div className="rounded-2xl bg-slate-950 border border-teal-500/35 p-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-teal-300">
                        اختر الصورة المناسبة لـ{' '}
                        {editingSlot === 'primary'
                          ? selectedUnit.primaryName
                          : selectedUnit.spouseName}
                      </p>
                      <button
                        type="button"
                        onClick={() => setPhoto(selectedUnit, editingSlot, '')}
                        className="text-[11px] font-bold text-rose-300 hover:text-rose-200 cursor-pointer"
                      >
                        إزالة الصورة
                      </button>
                    </div>
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-56 overflow-y-auto p-1">
                      {ALL_RESIDENT_PORTRAITS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPhoto(selectedUnit, editingSlot, opt.url)}
                          className="group flex flex-col items-center gap-1 p-1 rounded-xl bg-slate-900 hover:bg-teal-500/20 border border-slate-800 hover:border-teal-400 cursor-pointer"
                          title={opt.label}
                        >
                          <img
                            src={opt.url}
                            alt={opt.label}
                            className="w-full aspect-square object-cover object-top rounded-lg"
                          />
                          <span className="text-[9px] text-slate-400 group-hover:text-white truncate w-full text-center">
                            {opt.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedUnit.photoNeedsReview && (
                  <p className="text-[11px] text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2">
                    ملاحظة: يمكن للمشرف/المدير مراجعة أو تبديل الصورة من زر «تغيير الصورة» بالأعلى لضمان تطابق الوجه مع الاسم بدقة.
                  </p>
                )}

                {/* Children */}
                {selectedUnit.childrenCount > 0 && (
                  <div className="rounded-2xl bg-slate-950/60 border border-slate-800 p-3 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
                      <Baby className="w-4 h-4" />
                      الأطفال ({selectedUnit.childrenCount}):
                    </span>
                    {selectedUnit.childrenNames.map((child) => (
                      <span
                        key={child}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-white"
                        dir="ltr"
                      >
                        {child}
                      </span>
                    ))}
                  </div>
                )}

                {/* Quick Actions: Exit / Travel / Vehicle */}
                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      const buildingApt = `${selectedUnit.building} - Apt ${selectedUnit.aptNo}${
                        selectedUnit.extNo ? ` (Ext ${selectedUnit.extNo})` : ''
                      }`;
                      setSelectedUnit(null);
                      onQuickMovement({
                        residentName: selectedUnit.primaryName,
                        buildingApt,
                        movementType: 'exit',
                      });
                    }}
                    className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>تسجيل خروج</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const buildingApt = `${selectedUnit.building} - Apt ${selectedUnit.aptNo}${
                        selectedUnit.extNo ? ` (Ext ${selectedUnit.extNo})` : ''
                      }`;
                      setSelectedUnit(null);
                      onQuickMovement({
                        residentName: selectedUnit.primaryName,
                        buildingApt,
                        movementType: 'travel',
                      });
                    }}
                    className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plane className="w-4 h-4" />
                    <span>سفر المقيم</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const fullName = [selectedUnit.primaryName, selectedUnit.spouseName]
                        .filter(Boolean)
                        .join(' & ');
                      const unitOrDept = `${selectedUnit.building} - Apt ${selectedUnit.aptNo}${
                        selectedUnit.extNo ? ` (Ext ${selectedUnit.extNo})` : ''
                      }`;
                      setSelectedUnit(null);
                      onRegisterVehicle({ fullName, unitOrDept });
                    }}
                    className="px-3.5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                  >
                    <CarFront className="w-4 h-4" />
                    <span>تسجيل سيارة / ملصق</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
