import { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  Briefcase,
  CarFront,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  LogIn,
  LogOut,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Tag,
  Trash2,
  UserX,
  X,
} from 'lucide-react';
import {
  RESIDENT_STATUS_LABELS,
  RESIDENT_TYPE_LABELS,
  type ActiveOperator,
  type AttendanceRecord,
  type CampusSettings,
  type GatePermit,
  type PermitCategory,
  type ResidentRecord,
  type ResidentStatus,
  type ResidentType,
} from '../types';
import type { ResidentFormPayload } from './ResidentsTab';
import {
  FleetDirectoryView,
  SCHOOL_FLEET_DRIVERS,
  SCHOOL_FLEET_VEHICLES,
} from './FleetDirectoryView';
import { normalizeArabicName } from '../lib/defaultWorkers';
import { downloadCsv } from '../lib/time';
import {
  findCheckedInPeopleForVehicleTrip,
  findTodayAttendanceForPerson,
} from '../lib/smartLinks';

interface VehiclesTabProps {
  todayKey: string;
  nowTimeStr: string;
  settings: CampusSettings;
  operator: ActiveOperator;
  isAdmin: boolean;
  canEdit: boolean;
  canEditTime: boolean;
  permits: GatePermit[];
  residents: ResidentRecord[];
  todayAttendance?: AttendanceRecord[];
  initialVehiclePrefill?: {
    fullName: string;
    unitOrDept: string;
    subTab?: 'traffic' | 'registry';
  } | null;
  onClearPrefill?: () => void;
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
  ) => Promise<void>;
  onCancelPermit: (permit: GatePermit) => Promise<void>;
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
  ) => Promise<void>;
  onDeletePermit: (permit: GatePermit) => void;
  onAddResident: (payload: ResidentFormPayload) => Promise<void>;
  onUpdateResident: (
    resident: ResidentRecord,
    next: ResidentFormPayload & { status: ResidentStatus },
  ) => Promise<void>;
  onToggleStatus: (resident: ResidentRecord) => Promise<void>;
  onDeleteResident: (resident: ResidentRecord) => void;
}

type VehiclesSubTab = 'directory' | 'traffic' | 'registry';
type TrafficFilter = 'all' | 'today' | 'inside' | 'exited' | 'cancelled';
type RegistryFilter = 'all' | 'with_vehicle' | ResidentType | 'inactive';

const EMPTY_REGISTRY_FORM: ResidentFormPayload = {
  fullName: '',
  residentType: 'resident',
  unitOrDept: '',
  phone: '',
  vehiclePlate: '',
  vehicleModel: '',
  vehicleColor: '',
  stickerNumber: '',
  notes: '',
};

const VEHICLE_STATUS_LABELS: Record<GatePermit['status'], string> = {
  inside: 'بالخارج (في مشوار)',
  exited: 'عادت للحرم',
  cancelled: 'ملغاة',
};

const FLEET_DRIVERS = SCHOOL_FLEET_DRIVERS;
const FLEET_VEHICLES = SCHOOL_FLEET_VEHICLES;

const PASSENGER_PRESETS = [
  'رشا+الطلبة',
  'صفاء+الطلبة',
  'علا+الطلبة',
  'ا/ نوفل',
  'ا/ عاطف',
  'ماركو',
  'ميتش',
  'اناليز وابنتها',
  'مايكل+ميلسا',
];

const RETURN_PRESETS = [
  'بمفرده',
  'رشا+الطلبة',
  'صفاء+الطلبة',
  'علا+الطلبة',
  'ا/ نوفل+احمد جابر قياده',
  'عاد بها احمد جابر+ ماركو',
];

const PARKING_LOCATIONS = ['داخل المدرسة', 'بوابة العمال', 'بوابة 2'] as const;

const MISSION_PRESETS = [
  'المشتريات',
  'HR',
  'بنك / مالية',
  'صيانة',
  'إدارة',
  'توصيل طلبة',
] as const;

const getParkingBadgeClass = (loc: string) => {
  if (loc === 'داخل المدرسة') return 'bg-teal-500/15 text-teal-300 border-teal-500/35';
  if (loc === 'بوابة العمال') return 'bg-amber-500/15 text-amber-300 border-amber-500/35';
  if (loc === 'بوابة 2') return 'bg-sky-500/15 text-sky-300 border-sky-500/35';
  return 'bg-slate-800/80 text-slate-200 border-slate-700';
};

const getMissionBadgeClass = (mission: string) => {
  if (mission === 'المشتريات') return 'bg-violet-500/15 text-violet-300 border-violet-500/35';
  if (mission === 'HR') return 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/35';
  if (mission === 'بنك / مالية') return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35';
  if (mission === 'صيانة') return 'bg-orange-500/15 text-orange-300 border-orange-500/35';
  if (mission === 'توصيل طلبة') return 'bg-sky-500/15 text-sky-300 border-sky-500/35';
  return 'bg-indigo-500/15 text-indigo-200 border-indigo-500/30';
};

const displayPassengerField = (val: string) => {
  const trimmed = val.trim();
  if (!trimmed || trimmed === '-' || trimmed === 'دخول سيارة' || trimmed === '—') {
    return '';
  }
  return trimmed;
};

const TYPE_BADGE_STYLES: Record<ResidentType, string> = {
  resident: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
  staff_vehicle: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  parent: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  other: 'bg-slate-700/60 text-slate-200 border-slate-600/50',
};

export function VehiclesTab({
  todayKey,
  nowTimeStr,
  settings,
  operator,
  isAdmin,
  canEdit,
  canEditTime,
  permits,
  residents,
  todayAttendance = [],
  initialVehiclePrefill,
  onClearPrefill,
  onCreatePermit,
  onMarkExited,
  onCancelPermit,
  onUpdatePermitTimes,
  onDeletePermit,
  onAddResident,
  onUpdateResident,
  onToggleStatus,
  onDeleteResident,
}: VehiclesTabProps) {
  const [subTab, setSubTab] = useState<VehiclesSubTab>('directory');

  // --- Traffic (category === 'vehicle') state: matches user's 6-column sheet ---
  // Driver Name | Vehicle No. | Exit Time (entryTime) | Entry/Return Time (exitTime) | Departure Passengers (purpose) | Return Notes (notes)
  const [driverName, setDriverName] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [exitOutTime, setExitOutTime] = useState('');
  const [returnInTime, setReturnInTime] = useState('');
  const [outPassengers, setOutPassengers] = useState('');
  const [returnNotes, setReturnNotes] = useState('');
  const [parkingLocation, setParkingLocation] = useState('');
  const [mission, setMission] = useState('');
  const [gate, setGate] = useState(operator.gate || settings.gates[0] || 'البوابة الرئيسية');
  const [showDriverSuggestions, setShowDriverSuggestions] = useState(false);
  const [submittingTraffic, setSubmittingTraffic] = useState(false);
  const [trafficSearch, setTrafficSearch] = useState('');
  const [trafficFilter, setTrafficFilter] = useState<TrafficFilter>('all');
  const [parkingFilter, setParkingFilter] = useState<string>('all');
  const [missionFilter, setMissionFilter] = useState<string>('all');
  const [copiedSheet, setCopiedSheet] = useState(false);

  // Return modal (تسجيل دخول / عودة السيارة)
  const [returnPermit, setReturnPermit] = useState<GatePermit | null>(null);
  const [modalReturnTime, setModalReturnTime] = useState('');
  const [modalReturnNotes, setModalReturnNotes] = useState('');
  const [modalParkingLocation, setModalParkingLocation] = useState('داخل المدرسة');
  const [modalMission, setModalMission] = useState('');
  const [savingReturn, setSavingReturn] = useState(false);

  // Time edit modal
  const [editPermit, setEditPermit] = useState<GatePermit | null>(null);
  const [editEntryTime, setEditEntryTime] = useState('');
  const [editExitTime, setEditExitTime] = useState('');
  const [editStatus, setEditStatus] = useState<GatePermit['status']>('inside');
  const [editNotes, setEditNotes] = useState('');
  const [editParkingLocation, setEditParkingLocation] = useState('');
  const [editMission, setEditMission] = useState('');
  const [savingTime, setSavingTime] = useState(false);

  // --- Registry (Firestore residents / stickers) state ---
  const [regForm, setRegForm] = useState<ResidentFormPayload>(EMPTY_REGISTRY_FORM);
  const [savingReg, setSavingReg] = useState(false);
  const [regSearch, setRegSearch] = useState('');
  const [regFilter, setRegFilter] = useState<RegistryFilter>('all');
  const [editingReg, setEditingReg] = useState<ResidentRecord | null>(null);
  const [editRegForm, setEditRegForm] = useState<ResidentFormPayload & { status: ResidentStatus }>({
    ...EMPTY_REGISTRY_FORM,
    status: 'active',
  });
  const [updatingReg, setUpdatingReg] = useState(false);

  useEffect(() => {
    if (initialVehiclePrefill) {
      setSubTab(initialVehiclePrefill.subTab || 'registry');
      setRegForm((f) => ({
        ...f,
        fullName: initialVehiclePrefill.fullName,
        unitOrDept: initialVehiclePrefill.unitOrDept,
        residentType: 'resident',
      }));
      onClearPrefill?.();
    }
  }, [initialVehiclePrefill, onClearPrefill]);

  const vehiclePermits = useMemo(
    () => permits.filter((p) => p.category === 'vehicle'),
    [permits],
  );

  const insideVehicles = useMemo(
    () => vehiclePermits.filter((p) => p.status === 'inside'),
    [vehiclePermits],
  );

  const todayMovementsCount = useMemo(
    () => vehiclePermits.filter((p) => p.dateKey === todayKey).length,
    [vehiclePermits, todayKey],
  );

  const registeredWithPlate = useMemo(
    () => residents.filter((r) => Boolean(r.vehiclePlate.trim())),
    [residents],
  );

  // Checked-in staff today (non-drivers shown as quick mission companion chips)
  const checkedInStaffToday = useMemo(
    () =>
      todayAttendance.filter(
        (a) =>
          a.status === 'in' &&
          !FLEET_DRIVERS.some((d) =>
            normalizeArabicName(d.name.toLowerCase()).includes(
              normalizeArabicName(a.personName.toLowerCase()).split(/\s+/).slice(0, 2).join(' '),
            ),
          ),
      ),
    [todayAttendance],
  );

  // Live preview of which checked-in people will auto-receive a mission in Attendance
  const autoMatchedMissionPeople = useMemo(
    () =>
      findCheckedInPeopleForVehicleTrip(
        { driverName, passengersText: outPassengers },
        todayAttendance,
      ),
    [driverName, outPassengers, todayAttendance],
  );

  // Combine fleet drivers with registered vehicle owners for fast autocomplete
  const driverSuggestions = useMemo(() => {
    const q = normalizeArabicName(driverName.trim().toLowerCase());
    const combined: Array<{ key: string; name: string; plate: string; tag: string }> = [
      ...FLEET_DRIVERS.map((d) => ({
        key: `fleet-${d.name}`,
        name: d.name,
        plate: d.defaultCar,
        tag: 'سائق مدرسة',
      })),
      ...registeredWithPlate
        .filter((r) => !FLEET_DRIVERS.some((d) => d.name === r.fullName))
        .map((r) => ({
          key: `res-${r.id}`,
          name: r.fullName,
          plate: r.vehiclePlate,
          tag: r.stickerNumber ? `ملصق ${r.stickerNumber}` : RESIDENT_TYPE_LABELS[r.residentType],
        })),
    ];
    if (!q) return combined.slice(0, 10);
    return combined
      .filter((item) =>
        normalizeArabicName(`${item.name} ${item.plate} ${item.tag}`.toLowerCase()).includes(q),
      )
      .slice(0, 10);
  }, [driverName, registeredWithPlate]);

  const filteredTraffic = useMemo(() => {
    const q = normalizeArabicName(trafficSearch.trim().toLowerCase());
    return vehiclePermits.filter((p) => {
      if (trafficFilter === 'today' && p.dateKey !== todayKey) return false;
      if (
        (trafficFilter === 'inside' ||
          trafficFilter === 'exited' ||
          trafficFilter === 'cancelled') &&
        p.status !== trafficFilter
      ) {
        return false;
      }
      if (parkingFilter !== 'all' && p.hostOrDepartment.trim() !== parkingFilter) {
        return false;
      }
      if (missionFilter !== 'all' && p.companyOrRelation.trim() !== missionFilter) {
        return false;
      }
      if (!q) return true;
      return normalizeArabicName(
        `${p.fullName} ${p.vehiclePlate} ${p.purpose} ${p.notes} ${p.hostOrDepartment} ${p.companyOrRelation} ${p.gate} ${p.dateKey}`.toLowerCase(),
      ).includes(q);
    });
  }, [vehiclePermits, trafficFilter, parkingFilter, missionFilter, trafficSearch, todayKey]);

  const filteredRegistry = useMemo(() => {
    const q = normalizeArabicName(regSearch.trim().toLowerCase());
    return residents.filter((r) => {
      if (regFilter === 'with_vehicle' && !r.vehiclePlate.trim()) return false;
      if (regFilter === 'inactive' && r.status !== 'inactive') return false;
      if (
        (regFilter === 'resident' ||
          regFilter === 'staff_vehicle' ||
          regFilter === 'parent' ||
          regFilter === 'other') &&
        r.residentType !== regFilter
      ) {
        return false;
      }
      if (!q) return true;
      return normalizeArabicName(
        `${r.fullName} ${r.unitOrDept} ${r.phone} ${r.vehiclePlate} ${r.vehicleModel} ${r.vehicleColor} ${r.stickerNumber} ${r.notes}`.toLowerCase(),
      ).includes(q);
    });
  }, [residents, regSearch, regFilter]);

  const handleCreateVehicleMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!driverName.trim() && !vehiclePlate.trim()) return;
    setSubmittingTraffic(true);
    try {
      const cleanReturn =
        canEditTime && /^\d{2}:\d{2}$/.test(returnInTime) ? returnInTime : '';
      await onCreatePermit({
        category: 'vehicle',
        fullName: (driverName.trim() || `سيارة ${vehiclePlate.trim()}`).slice(0, 120),
        companyOrRelation: mission.trim().slice(0, 120),
        idNumber: '',
        phone: '',
        vehiclePlate: vehiclePlate.trim(),
        purpose: (outPassengers.trim() || '-').slice(0, 200),
        hostOrDepartment: parkingLocation.trim(),
        gate,
        entryTime: canEditTime && /^\d{2}:\d{2}$/.test(exitOutTime) ? exitOutTime : nowTimeStr,
        ...(cleanReturn ? { exitTime: cleanReturn } : {}),
        expectedHours: settings.workerOvertimeHours || 4,
        badgeNumber: '',
        notes: returnNotes.trim(),
      });
      setDriverName('');
      setVehiclePlate('');
      setExitOutTime('');
      setReturnInTime('');
      setOutPassengers('');
      setReturnNotes('');
      setParkingLocation('');
      setMission('');
    } finally {
      setSubmittingTraffic(false);
    }
  };

  const openReturnModal = (p: GatePermit) => {
    setReturnPermit(p);
    setModalReturnTime(nowTimeStr);
    setModalReturnNotes(p.notes || '');
    setModalParkingLocation(p.hostOrDepartment || 'داخل المدرسة');
    setModalMission(p.companyOrRelation || '');
  };

  const handleConfirmReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnPermit) return;
    setSavingReturn(true);
    try {
      await onMarkExited(returnPermit, {
        exitTime: canEditTime && /^\d{2}:\d{2}$/.test(modalReturnTime) ? modalReturnTime : nowTimeStr,
        notes: modalReturnNotes.trim(),
        hostOrDepartment: modalParkingLocation.trim(),
        companyOrRelation: modalMission.trim(),
      });
      setReturnPermit(null);
    } finally {
      setSavingReturn(false);
    }
  };

  const handleQuickEnterFromRegistry = async (r: ResidentRecord) => {
    await onCreatePermit({
      category: 'vehicle',
      fullName: r.fullName,
      companyOrRelation: [r.vehicleModel, r.vehicleColor].filter(Boolean).join(' - '),
      idNumber: '',
      phone: r.phone,
      vehiclePlate: r.vehiclePlate,
      purpose: r.stickerNumber ? `سيارة مسجلة (ملصق ${r.stickerNumber})` : 'سيارة مسجلة',
      hostOrDepartment: r.unitOrDept,
      gate: operator.gate || settings.gates[0] || 'البوابة الرئيسية',
      entryTime: nowTimeStr,
      expectedHours: settings.workerOvertimeHours || 4,
      badgeNumber: r.stickerNumber.slice(0, 30),
      notes: r.notes,
    });
    setSubTab('traffic');
  };

  const handleSaveTrafficTime = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editPermit) return;
    setSavingTime(true);
    try {
      await onUpdatePermitTimes(editPermit, {
        entryTime: editEntryTime,
        exitTime: editExitTime,
        status: editStatus,
        notes: editNotes,
        hostOrDepartment: editParkingLocation.trim(),
        companyOrRelation: editMission.trim(),
      });
      setEditPermit(null);
    } finally {
      setSavingTime(false);
    }
  };

  const handleAddRegistry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (regForm.fullName.trim().length < 2) return;
    setSavingReg(true);
    try {
      await onAddResident({
        fullName: regForm.fullName.trim(),
        residentType: regForm.residentType,
        unitOrDept: regForm.unitOrDept.trim(),
        phone: regForm.phone.trim(),
        vehiclePlate: regForm.vehiclePlate.trim(),
        vehicleModel: regForm.vehicleModel.trim(),
        vehicleColor: regForm.vehicleColor.trim(),
        stickerNumber: regForm.stickerNumber.trim(),
        notes: regForm.notes.trim(),
      });
      setRegForm(EMPTY_REGISTRY_FORM);
    } finally {
      setSavingReg(false);
    }
  };

  const handleSaveEditRegistry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReg || editRegForm.fullName.trim().length < 2) return;
    setUpdatingReg(true);
    try {
      await onUpdateResident(editingReg, {
        ...editRegForm,
        fullName: editRegForm.fullName.trim(),
        unitOrDept: editRegForm.unitOrDept.trim(),
        phone: editRegForm.phone.trim(),
        vehiclePlate: editRegForm.vehiclePlate.trim(),
        vehicleModel: editRegForm.vehicleModel.trim(),
        vehicleColor: editRegForm.vehicleColor.trim(),
        stickerNumber: editRegForm.stickerNumber.trim(),
        notes: editRegForm.notes.trim(),
      });
      setEditingReg(null);
    } finally {
      setUpdatingReg(false);
    }
  };

  const exportTrafficCsv = () => {
    downloadCsv(
      `schutz-vehicle-movements-${todayKey}.csv`,
      [
        'التاريخ',
        'اسم السائق',
        'رقم السيارة',
        'وقت الخروج',
        'وقت الدخول',
        'مكان الانتظار',
        'المأمورية',
        'المرافقون (خروج)',
        'العودة / الملاحظات',
        'الحالة',
      ],
      filteredTraffic.map((p) => [
        p.dateKey,
        p.fullName,
        p.vehiclePlate,
        p.entryTime,
        p.exitTime || '',
        p.hostOrDepartment || '',
        p.companyOrRelation || '',
        displayPassengerField(p.purpose),
        p.notes,
        VEHICLE_STATUS_LABELS[p.status],
      ]),
    );
  };

  const handleCopySheet = async () => {
    const lines = filteredTraffic.map((p) =>
      [
        p.fullName,
        p.vehiclePlate,
        p.entryTime,
        p.exitTime || '',
        p.hostOrDepartment || '',
        p.companyOrRelation || '',
        displayPassengerField(p.purpose),
        p.notes,
      ].join('\t'),
    );
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedSheet(true);
      setTimeout(() => setCopiedSheet(false), 2000);
    } catch {
      // Clipboard blocked in restricted browser contexts
    }
  };

  const exportRegistryCsv = () => {
    downloadCsv(
      `schutz-registered-vehicles-${todayKey}.csv`,
      ['الاسم', 'الصفة', 'المبنى / القسم', 'الهاتف', 'رقم اللوحة', 'الموديل', 'اللون', 'رقم الملصق', 'الحالة', 'ملاحظات'],
      filteredRegistry.map((r) => [
        r.fullName,
        RESIDENT_TYPE_LABELS[r.residentType],
        r.unitOrDept,
        r.phone,
        r.vehiclePlate,
        r.vehicleModel,
        r.vehicleColor,
        r.stickerNumber,
        RESIDENT_STATUS_LABELS[r.status],
        r.notes,
      ]),
    );
  };

  return (
    <div className="space-y-5">
      {/* Clean Sub-tab Switcher mirroring ResidentsTab */}
      <div className="glass-panel rounded-2xl p-1.5 border border-slate-800 inline-flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
        <button
          type="button"
          onClick={() => setSubTab('directory')}
          className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            subTab === 'directory'
              ? 'bg-teal-500 text-slate-950 shadow'
              : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
          }`}
        >
          <CarFront className="w-4 h-4" />
          <span>دليل السيارات والسائقين ({FLEET_VEHICLES.length} / {FLEET_DRIVERS.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('traffic')}
          className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            subTab === 'traffic'
              ? 'bg-sky-500 text-slate-950 shadow'
              : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
          }`}
        >
          <LogOut className="w-4 h-4" />
          <span>حركة خروج ودخول السيارات</span>
          {insideVehicles.length > 0 && (
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                subTab === 'traffic'
                  ? 'bg-slate-950/20 text-slate-950'
                  : 'bg-amber-500/20 text-amber-300'
              }`}
            >
              {insideVehicles.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setSubTab('registry')}
          className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            subTab === 'registry'
              ? 'bg-amber-500 text-slate-950 shadow'
              : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
          }`}
        >
          <Tag className="w-4 h-4" />
          <span>سجل السيارات والملصقات ({residents.length})</span>
        </button>
      </div>

      {subTab === 'directory' ? (
        <FleetDirectoryView
          vehiclePermits={vehiclePermits}
          todayKey={todayKey}
          todayAttendance={todayAttendance}
          onQuickExit={(prefill) => {
            if (prefill.driverName !== undefined) setDriverName(prefill.driverName);
            if (prefill.vehiclePlate !== undefined) setVehiclePlate(prefill.vehiclePlate);
            setExitOutTime(nowTimeStr);
            setSubTab('traffic');
          }}
          onOpenReturn={(permit) => openReturnModal(permit)}
        />
      ) : subTab === 'traffic' ? (
        <div className="space-y-5">
          {/* Live Stats mirroring ResidentMovementView */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="glass-panel rounded-2xl p-4 border border-amber-500/30 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
                <LogOut className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-slate-400">سيارات بالخارج الآن</p>
                <p className="text-2xl font-black text-white">{insideVehicles.length}</p>
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-4 border border-sky-500/30 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5 text-sky-300" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-slate-400">حركات اليوم</p>
                <p className="text-2xl font-black text-sky-300">{todayMovementsCount}</p>
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-4 border border-emerald-500/25 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5 text-emerald-300" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-slate-400">عادت للحرم</p>
                <p className="text-2xl font-black text-emerald-300">
                  {vehiclePermits.filter((p) => p.status === 'exited').length}
                </p>
              </div>
            </div>
          </div>

          {/* Log Vehicle Movement Form */}
          <form
            onSubmit={handleCreateVehicleMovement}
            className="glass-panel rounded-3xl p-4 sm:p-5 border border-sky-500/30 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center">
                  <LogOut className="w-5 h-5 text-sky-300" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-black text-white">
                    تسجيل حركة سيارة (خروج / عودة)
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    نفس ترتيب الكشف اليومي: السائق، رقم السيارة، وقت الخروج، وقت الدخول، المرافقون، العودة/الملاحظات
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-slate-400">البوابة:</span>
                <select
                  value={gate}
                  onChange={(e) => setGate(e.target.value)}
                  className="bg-slate-950/90 border border-slate-700 focus:border-sky-400 rounded-lg px-2 py-1 text-[11px] text-white outline-none"
                >
                  {settings.gates.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick Vehicle Number Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold text-slate-400 ml-1">سيارات المدرسة:</span>
              {FLEET_VEHICLES.map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setVehiclePlate(num)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black font-mono border transition cursor-pointer ${
                    vehiclePlate === num
                      ? 'bg-sky-500 text-slate-950 border-sky-400'
                      : 'bg-slate-950/70 text-sky-300 border-slate-700 hover:border-sky-400/60'
                  }`}
                >
                  {num}
                </button>
              ))}
              <span className="text-[10px] font-bold text-slate-400 mr-2 ml-1">السائقون:</span>
              {FLEET_DRIVERS.map((d) => {
                const att = findTodayAttendanceForPerson(d.name, todayAttendance);
                const isReady = att?.status === 'in';
                return (
                  <button
                    key={d.order}
                    type="button"
                    onClick={() => {
                      setDriverName(d.name);
                      if (!vehiclePlate) setVehiclePlate(d.defaultCar);
                    }}
                    title={isReady ? `حاضر وجاهز للعمل من ${att.checkInTime}` : 'لم يسجل حضور الآن'}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer inline-flex items-center gap-1.5 ${
                      driverName === d.name
                        ? 'bg-teal-500 text-slate-950 border-teal-400'
                        : isReady
                          ? 'bg-emerald-950/50 text-emerald-200 border-emerald-500/45 hover:border-emerald-400'
                          : 'bg-slate-950/70 text-teal-200 border-slate-700 hover:border-teal-400/60'
                    }`}
                  >
                    {isReady && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          driverName === d.name ? 'bg-slate-950' : 'bg-emerald-400 animate-pulse'
                        }`}
                      />
                    )}
                    <span>{d.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Exact 6 fields matching the user's sheet */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              {/* 1. اسم السائق */}
              <div className="relative">
                <label className="block text-[11px] font-bold text-sky-300 mb-1">
                  اسم السائق <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={driverName}
                  onFocus={() => setShowDriverSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowDriverSuggestions(false), 180)}
                  onChange={(e) => {
                    setDriverName(e.target.value);
                    setShowDriverSuggestions(true);
                  }}
                  placeholder="مثال: رامي فوزي شحاته"
                  className="w-full bg-slate-950/90 border border-sky-500/40 focus:border-sky-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
                {showDriverSuggestions && driverSuggestions.length > 0 && (
                  <div className="absolute z-30 right-0 left-0 mt-1 max-h-56 overflow-y-auto rounded-2xl bg-slate-950 border border-sky-500/40 shadow-2xl divide-y divide-slate-800/70">
                    {driverSuggestions.map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setDriverName(item.name);
                          if (item.plate) setVehiclePlate(item.plate);
                          setShowDriverSuggestions(false);
                        }}
                        className="w-full px-3 py-2 text-right hover:bg-sky-500/15 flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{item.name}</div>
                          <div className="text-[10px] text-slate-400 truncate">{item.tag}</div>
                        </div>
                        {item.plate && (
                          <span className="shrink-0 text-[11px] font-black text-sky-300 font-mono bg-sky-500/10 px-2 py-0.5 rounded-md">
                            {item.plate}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 2. رقم السيارة */}
              <div>
                <label className="block text-[11px] font-bold text-sky-300 mb-1">
                  رقم السيارة <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={vehiclePlate}
                  onChange={(e) => setVehiclePlate(e.target.value)}
                  placeholder="مثال: 1321"
                  className="w-full bg-slate-950/90 border border-sky-500/40 focus:border-sky-400 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
                />
              </div>

              {/* 3. وقت الخروج */}
              <div>
                <label className="block text-[11px] font-bold text-amber-300 mb-1">
                  وقت الخروج
                </label>
                <input
                  type="time"
                  value={canEditTime ? exitOutTime || nowTimeStr : nowTimeStr}
                  disabled={!canEditTime}
                  onChange={(e) => setExitOutTime(e.target.value)}
                  className="w-full bg-slate-950/90 border border-slate-700 disabled:opacity-60 focus:border-amber-400 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
                />
              </div>

              {/* 4. وقت الدخول (العودة) */}
              <div>
                <label className="block text-[11px] font-bold text-emerald-300 mb-1">
                  وقت الدخول (اختياري)
                </label>
                <input
                  type="time"
                  value={canEditTime ? returnInTime : ''}
                  disabled={!canEditTime}
                  onChange={(e) => setReturnInTime(e.target.value)}
                  className="w-full bg-slate-950/90 border border-slate-700 disabled:opacity-50 focus:border-emerald-400 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
                />
              </div>

              {/* 5. المرافقون عند الخروج */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  المرافقون (خروج)
                </label>
                <input
                  type="text"
                  maxLength={200}
                  value={outPassengers}
                  onChange={(e) => setOutPassengers(e.target.value)}
                  placeholder="مثال: ا/ نوفل، ماركو"
                  className="w-full bg-slate-950/90 border border-slate-700 focus:border-sky-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              {/* 6. العودة / الملاحظات */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  العودة / الملاحظات
                </label>
                <input
                  type="text"
                  maxLength={400}
                  value={returnNotes}
                  onChange={(e) => setReturnNotes(e.target.value)}
                  placeholder="مثال: رشا+الطلبة، بمفرده"
                  className="w-full bg-slate-950/90 border border-slate-700 focus:border-sky-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>
            </div>

            {/* Parking / Waiting Location & Mission / Errand selectors */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-2.5">
              <div className="flex flex-wrap items-center gap-2 bg-slate-950/50 border border-slate-800/80 rounded-2xl px-3 py-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-teal-300 shrink-0">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>مكان الانتظار:</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {PARKING_LOCATIONS.map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => setParkingLocation(parkingLocation === loc ? '' : loc)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                        parkingLocation === loc
                          ? 'bg-teal-500 text-slate-950 border-teal-400'
                          : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-teal-400/60'
                      }`}
                    >
                      {loc}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  maxLength={120}
                  value={parkingLocation}
                  onChange={(e) => setParkingLocation(e.target.value)}
                  placeholder="أو مكان آخر..."
                  className="flex-1 min-w-[130px] bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-lg px-2.5 py-1 text-xs text-white outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 bg-slate-950/50 border border-slate-800/80 rounded-2xl px-3 py-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-violet-300 shrink-0">
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>المأمورية:</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {MISSION_PRESETS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMission(mission === m ? '' : m)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                        mission === m
                          ? 'bg-violet-500 text-white border-violet-400'
                          : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-violet-400/60'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  maxLength={120}
                  value={mission}
                  onChange={(e) => setMission(e.target.value)}
                  placeholder="أو اكتب المأمورية..."
                  className="flex-1 min-w-[130px] bg-slate-950/90 border border-slate-700 focus:border-violet-400 rounded-lg px-2.5 py-1 text-xs text-white outline-none"
                />
              </div>
            </div>

            {/* Smart link: checked-in staff chips & auto-mission notice */}
            {(checkedInStaffToday.length > 0 || autoMatchedMissionPeople.length > 0) && (
              <div className="rounded-2xl bg-emerald-950/20 border border-emerald-500/25 px-3 py-2 space-y-1.5">
                {checkedInStaffToday.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold text-emerald-300">
                      موظفون حاضرون الآن (إضافة كمأمورية):
                    </span>
                    {checkedInStaffToday.slice(0, 12).map((emp) => {
                      const alreadyIn = outPassengers.includes(emp.personName);
                      return (
                        <button
                          key={emp.id}
                          type="button"
                          onClick={() => {
                            if (alreadyIn) return;
                            setOutPassengers((prev) =>
                              prev.trim() ? `${prev.trim()}+${emp.personName}` : emp.personName,
                            );
                          }}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition cursor-pointer ${
                            alreadyIn
                              ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                              : 'bg-slate-900/90 text-emerald-200 border-emerald-500/30 hover:border-emerald-400'
                          }`}
                        >
                          {emp.personName}
                        </button>
                      );
                    })}
                  </div>
                )}
                {autoMatchedMissionPeople.length > 0 && (
                  <p className="text-[10px] text-emerald-200/90 font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span>
                      سيتم ربط الحركة تلقائياً كـ «مأمورية» في الحضور والانصراف لـ:{' '}
                      <strong className="text-white">
                        {autoMatchedMissionPeople.map((p) => p.personName).join('، ')}
                      </strong>
                    </span>
                  </p>
                )}
              </div>
            )}

            {/* Quick Companion Chips & Submit */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold text-slate-500">اختصار مرافقين:</span>
                {PASSENGER_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setOutPassengers(preset)}
                    className="px-2 py-0.5 rounded-md bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-[10px] text-slate-300 cursor-pointer transition"
                  >
                    {preset}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setReturnNotes('بمفرده')}
                  className="px-2 py-0.5 rounded-md bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-[10px] text-emerald-300 cursor-pointer transition"
                >
                  عودة: بمفرده
                </button>
              </div>

              <button
                type="submit"
                disabled={submittingTraffic || (!driverName.trim() && !vehiclePlate.trim())}
                className="shrink-0 py-2.5 px-5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <LogOut className="w-4 h-4" />
                <span>
                  {submittingTraffic
                    ? 'جاري التسجيل...'
                    : canEditTime && /^\d{2}:\d{2}$/.test(returnInTime)
                      ? 'تسجيل خروج وعودة'
                      : 'تسجيل خروج سيارة'}
                </span>
              </button>
            </div>
          </form>

          {/* Active Outside Vehicles Cards mirroring ResidentMovementView */}
          {insideVehicles.length > 0 && (
            <div className="glass-panel rounded-3xl p-4 sm:p-5 border border-amber-500/30 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-black text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-300" />
                  <span>سيارات بالخارج حالياً ({insideVehicles.length})</span>
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {insideVehicles.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-2xl p-3.5 border bg-amber-950/25 border-amber-500/35 flex flex-col gap-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-black text-white truncate">{p.fullName}</p>
                        <p className="text-[11px] text-slate-300 font-mono">
                          خروج: {p.dateKey} — {p.entryTime}
                        </p>
                      </div>
                      {p.vehiclePlate && (
                        <span className="shrink-0 inline-block px-2.5 py-0.5 rounded-lg bg-white text-slate-950 font-mono font-black text-xs border border-slate-300">
                          {p.vehiclePlate}
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] text-slate-300 space-y-1">
                      {p.hostOrDepartment && (
                        <p className="flex items-center gap-1 text-teal-300 font-bold">
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <span>{p.hostOrDepartment}</span>
                        </p>
                      )}
                      {p.companyOrRelation && (
                        <p className="flex items-center gap-1 text-violet-300 font-bold">
                          <Briefcase className="w-3.5 h-3.5 shrink-0" />
                          <span>{p.companyOrRelation}</span>
                        </p>
                      )}
                      {displayPassengerField(p.purpose) && (
                        <p className="text-slate-200">
                          المرافقون: {displayPassengerField(p.purpose)}
                        </p>
                      )}
                      {p.notes && <p className="text-slate-400">{p.notes}</p>}
                    </div>

                    <button
                      type="button"
                      onClick={() => openReturnModal(p)}
                      className="w-full py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>تسجيل دخول (عودة) السيارة</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Traffic Table */}
          <div className="glass-panel rounded-3xl p-4 sm:p-5 border border-slate-800 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: `الكل (${vehiclePermits.length})` },
                    { id: 'today', label: `اليوم (${todayMovementsCount})` },
                    { id: 'inside', label: `بالخارج (${insideVehicles.length})` },
                    { id: 'exited', label: 'عادت للحرم' },
                    { id: 'cancelled', label: 'ملغاة' },
                  ] as Array<{ id: TrafficFilter; label: string }>
                ).map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setTrafficFilter(chip.id)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                      trafficFilter === chip.id
                        ? 'bg-sky-500/20 text-sky-200 border-sky-400/50'
                        : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:text-white'
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={parkingFilter}
                  onChange={(e) => setParkingFilter(e.target.value)}
                  aria-label="تصفية حسب مكان الانتظار"
                  className="bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl px-2.5 py-1.5 text-xs text-slate-200 outline-none"
                >
                  <option value="all">كل أماكن الانتظار</option>
                  {PARKING_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
                <select
                  value={missionFilter}
                  onChange={(e) => setMissionFilter(e.target.value)}
                  aria-label="تصفية حسب المأمورية"
                  className="bg-slate-950/90 border border-slate-700 focus:border-violet-400 rounded-xl px-2.5 py-1.5 text-xs text-slate-200 outline-none"
                >
                  <option value="all">كل المأموريات</option>
                  {MISSION_PRESETS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <div className="relative flex-1 sm:flex-none">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={trafficSearch}
                    onChange={(e) => setTrafficSearch(e.target.value)}
                    placeholder="بحث بالسائق، السيارة، المأمورية، الانتظار..."
                    className="w-full sm:w-60 bg-slate-950/90 border border-slate-700 focus:border-sky-400 rounded-xl pr-8 pl-3 py-1.5 text-xs text-white outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopySheet()}
                  disabled={filteredTraffic.length === 0}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-sky-300 border border-sky-500/30 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  title="نسخ الأعمدة بنفس ترتيب الجدول للصق في Excel أو WhatsApp"
                >
                  {copiedSheet ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedSheet ? 'تم النسخ' : 'نسخ الجدول'}</span>
                </button>
                <button
                  type="button"
                  onClick={exportTrafficCsv}
                  disabled={filteredTraffic.length === 0}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV ({filteredTraffic.length})</span>
                </button>
              </div>
            </div>

            {filteredTraffic.length === 0 ? (
              <div className="py-10 text-center rounded-2xl bg-slate-950/40 border border-dashed border-slate-800">
                <CarFront className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-400">
                  لا توجد حركات سيارات مطابقة للتصفية الحالية.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-800">
                <table className="w-full text-xs text-right min-w-[1020px]">
                  <thead className="bg-slate-950/90 text-slate-300 border-b border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3 font-bold">اسم السائق</th>
                      <th className="py-2.5 px-3 font-bold text-center">رقم السيارة</th>
                      <th className="py-2.5 px-3 font-bold text-center">وقت الخروج</th>
                      <th className="py-2.5 px-3 font-bold text-center">وقت الدخول</th>
                      <th className="py-2.5 px-3 font-bold text-center">مكان الانتظار</th>
                      <th className="py-2.5 px-3 font-bold text-center">المأمورية</th>
                      <th className="py-2.5 px-3 font-bold">المرافقون (خروج)</th>
                      <th className="py-2.5 px-3 font-bold">العودة / الملاحظات</th>
                      <th className="py-2.5 px-3 font-bold text-center">الحالة</th>
                      <th className="py-2.5 px-3 font-bold text-center">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {filteredTraffic.map((p) => {
                      const outText = displayPassengerField(p.purpose);
                      const parkLoc = p.hostOrDepartment?.trim() || '';
                      const missionVal = p.companyOrRelation?.trim() || '';
                      return (
                        <tr key={p.id} className="hover:bg-slate-800/35 transition">
                          <td className="py-2.5 px-3">
                            <div className="font-extrabold text-white">{p.fullName}</div>
                            <div className="text-[10px] text-slate-500 font-mono">{p.dateKey}</div>
                          </td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            {p.vehiclePlate ? (
                              <span className="inline-block px-2.5 py-1 rounded-lg bg-white text-slate-950 font-mono font-black text-xs border border-slate-300 shadow-sm min-w-[60px]">
                                {p.vehiclePlate}
                              </span>
                            ) : (
                              <span className="text-slate-500">—</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap font-mono font-bold text-amber-300">
                            {p.entryTime || '—'}
                          </td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap font-mono font-bold text-emerald-300">
                            {p.exitTime || '—'}
                          </td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            {parkLoc ? (
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-bold ${getParkingBadgeClass(parkLoc)}`}
                              >
                                <MapPin className="w-2.5 h-2.5" />
                                <span>{parkLoc}</span>
                              </span>
                            ) : (
                              <span className="text-slate-600">—</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            {missionVal ? (
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-bold ${getMissionBadgeClass(missionVal)}`}
                              >
                                <Briefcase className="w-2.5 h-2.5" />
                                <span>{missionVal}</span>
                              </span>
                            ) : (
                              <span className="text-slate-600">—</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-slate-200 max-w-[180px]">
                            {outText || <span className="text-slate-600">—</span>}
                          </td>
                          <td className="py-2.5 px-3 text-slate-200 max-w-[220px]">
                            {p.notes || <span className="text-slate-600">—</span>}
                          </td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-lg border text-[10px] font-bold ${
                                p.status === 'inside'
                                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                                  : p.status === 'exited'
                                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                    : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                              }`}
                            >
                              {p.status === 'inside'
                                ? 'بالخارج'
                                : p.status === 'exited'
                                  ? 'عادت'
                                  : 'ملغاة'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <div className="flex items-center justify-center gap-1.5">
                              {p.status === 'inside' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openReturnModal(p)}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/35 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                                  >
                                    <LogIn className="w-3 h-3" />
                                    <span>دخول</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void onCancelPermit(p)}
                                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-amber-500/20 text-amber-300 border border-slate-700 cursor-pointer"
                                    title="إلغاء"
                                  >
                                    <Ban className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                              {canEditTime && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditPermit(p);
                                    setEditEntryTime(p.entryTime);
                                    setEditExitTime(p.exitTime || '');
                                    setEditStatus(p.status);
                                    setEditNotes(p.notes || '');
                                    setEditParkingLocation(p.hostOrDepartment || '');
                                    setEditMission(p.companyOrRelation || '');
                                  }}
                                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-sky-500/20 text-sky-300 border border-slate-700 cursor-pointer"
                                  title="تعديل التوقيت / الملاحظات"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => onDeletePermit(p)}
                                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-rose-300 border border-slate-700 cursor-pointer"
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
        </div>
      ) : (
        /* Registered Vehicles & Stickers CRUD */
        <div className="space-y-5">
          <form
            onSubmit={handleAddRegistry}
            className="glass-panel rounded-3xl p-4 sm:p-5 border border-slate-800 space-y-4"
          >
            <div className="flex items-center gap-2.5 border-b border-slate-800/80 pb-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
                <Plus className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-black text-white">
                  تسجيل سيارة مصرح لها / ملصق دائم
                </h2>
                <p className="text-[11px] text-slate-400">
                  السيارات المحفوظة هنا تظهر تلقائياً في البحث عند تسجيل دخول سيارة بالبوابة
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  اسم المالك / السائق <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={regForm.fullName}
                  onChange={(e) => setRegForm((f) => ({ ...f, fullName: e.target.value }))}
                  placeholder="مثال: أحمد محمود"
                  className="w-full bg-slate-950/90 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">الصفة</label>
                <select
                  value={regForm.residentType}
                  onChange={(e) =>
                    setRegForm((f) => ({ ...f, residentType: e.target.value as ResidentType }))
                  }
                  className="w-full bg-slate-950/90 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                >
                  {(Object.keys(RESIDENT_TYPE_LABELS) as ResidentType[]).map((key) => (
                    <option key={key} value={key}>
                      {RESIDENT_TYPE_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  المبنى / الشقة / القسم
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={regForm.unitOrDept}
                  onChange={(e) => setRegForm((f) => ({ ...f, unitOrDept: e.target.value }))}
                  placeholder="مثال: ROY - Apt 6"
                  className="w-full bg-slate-950/90 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">رقم الهاتف</label>
                <input
                  type="tel"
                  dir="ltr"
                  maxLength={32}
                  value={regForm.phone}
                  onChange={(e) => setRegForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="01XXXXXXXXX"
                  className="w-full bg-slate-950/90 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white text-right outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-sky-300 mb-1">رقم اللوحة</label>
                <input
                  type="text"
                  maxLength={40}
                  value={regForm.vehiclePlate}
                  onChange={(e) => setRegForm((f) => ({ ...f, vehiclePlate: e.target.value }))}
                  placeholder="مثال: س ج د 1234"
                  className="w-full bg-slate-950/90 border border-sky-500/40 focus:border-sky-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  نوع / موديل السيارة
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={regForm.vehicleModel}
                  onChange={(e) => setRegForm((f) => ({ ...f, vehicleModel: e.target.value }))}
                  placeholder="مثال: تويوتا كورولا"
                  className="w-full bg-slate-950/90 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">لون السيارة</label>
                <input
                  type="text"
                  maxLength={40}
                  value={regForm.vehicleColor}
                  onChange={(e) => setRegForm((f) => ({ ...f, vehicleColor: e.target.value }))}
                  placeholder="مثال: فضي"
                  className="w-full bg-slate-950/90 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-amber-300 mb-1">
                  رقم الملصق (Sticker)
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={regForm.stickerNumber}
                  onChange={(e) => setRegForm((f) => ({ ...f, stickerNumber: e.target.value }))}
                  placeholder="مثال: A-104"
                  className="w-full bg-slate-950/90 border border-amber-500/40 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-[11px] font-bold text-slate-300 mb-1">ملاحظات</label>
                <input
                  type="text"
                  maxLength={400}
                  value={regForm.notes}
                  onChange={(e) => setRegForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="تصريح وقوف دائم / سيارة إضافية / تعليمات خاصة..."
                  className="w-full bg-slate-950/90 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={savingReg || regForm.fullName.trim().length < 2}
                  className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>{savingReg ? 'جاري الحفظ...' : 'إضافة للسجل'}</span>
                </button>
              </div>
            </div>
          </form>

          <div className="glass-panel rounded-3xl p-4 sm:p-5 border border-slate-800 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={regSearch}
                  onChange={(e) => setRegSearch(e.target.value)}
                  placeholder="ابحث بالاسم، رقم اللوحة، الهاتف، الملصق..."
                  className="w-full bg-slate-950/90 border border-slate-700 focus:border-amber-400 rounded-xl pr-9 pl-8 py-2 text-xs text-white outline-none"
                />
                {regSearch && (
                  <button
                    type="button"
                    onClick={() => setRegSearch('')}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                    aria-label="مسح البحث"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={exportRegistryCsv}
                disabled={filteredRegistry.length === 0}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>تصدير CSV ({filteredRegistry.length})</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `الكل (${residents.length})` },
                  { id: 'with_vehicle', label: `بسيارة (${registeredWithPlate.length})` },
                  { id: 'resident', label: 'مقيم' },
                  { id: 'staff_vehicle', label: 'موظف / مدرس' },
                  { id: 'parent', label: 'ولي أمر' },
                  { id: 'inactive', label: 'غير نشط' },
                ] as Array<{ id: RegistryFilter; label: string }>
              ).map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setRegFilter(chip.id)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                    regFilter === chip.id
                      ? 'bg-amber-500/20 text-amber-200 border-amber-400/50'
                      : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {filteredRegistry.length === 0 ? (
              <div className="py-10 text-center rounded-2xl bg-slate-950/40 border border-dashed border-slate-800">
                <CarFront className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-400">
                  لا توجد سيارات مسجلة مطابقة للبحث أو التصفية الحالية.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-800">
                <table className="w-full text-xs text-right min-w-[860px]">
                  <thead className="bg-slate-950/90 text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3 font-bold">المالك / السائق</th>
                      <th className="py-2.5 px-3 font-bold">الصفة</th>
                      <th className="py-2.5 px-3 font-bold">المبنى / القسم</th>
                      <th className="py-2.5 px-3 font-bold">الهاتف</th>
                      <th className="py-2.5 px-3 font-bold">رقم اللوحة</th>
                      <th className="py-2.5 px-3 font-bold">السيارة</th>
                      <th className="py-2.5 px-3 font-bold">الملصق</th>
                      <th className="py-2.5 px-3 font-bold">الحالة</th>
                      <th className="py-2.5 px-3 font-bold text-center">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {filteredRegistry.map((r) => (
                      <tr
                        key={r.id}
                        className={`transition ${
                          r.status === 'inactive'
                            ? 'bg-slate-950/50 opacity-70 hover:opacity-100'
                            : 'hover:bg-slate-800/35'
                        }`}
                      >
                        <td className="py-2.5 px-3">
                          <div className="font-extrabold text-white">{r.fullName}</div>
                          {r.notes && (
                            <div className="text-[10px] text-slate-400 mt-0.5 max-w-[180px] truncate" title={r.notes}>
                              {r.notes}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-lg border text-[11px] font-bold ${
                              TYPE_BADGE_STYLES[r.residentType]
                            }`}
                          >
                            {RESIDENT_TYPE_LABELS[r.residentType]}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-300">{r.unitOrDept || '—'}</td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {r.phone ? (
                            <a
                              href={`tel:${r.phone}`}
                              className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200 font-mono text-[11px]"
                              dir="ltr"
                            >
                              <Phone className="w-3 h-3 shrink-0" />
                              <span>{r.phone}</span>
                            </a>
                          ) : (
                            <span className="text-slate-500">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {r.vehiclePlate ? (
                            <span className="inline-flex flex-col items-center justify-center rounded-md border-2 border-slate-200 bg-white text-slate-950 overflow-hidden shadow-sm min-w-[84px]">
                              <span className="w-full h-1.5 bg-sky-600" />
                              <span className="px-2 py-0.5 text-[11px] font-black tracking-wider">
                                {r.vehiclePlate}
                              </span>
                            </span>
                          ) : (
                            <span className="text-slate-500">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-slate-200">
                          {r.vehicleModel || r.vehicleColor ? (
                            <div>
                              <div className="font-bold">{r.vehicleModel || '—'}</div>
                              {r.vehicleColor && (
                                <div className="text-[10px] text-slate-400">اللون: {r.vehicleColor}</div>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-500">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {r.stickerNumber ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-200 font-mono text-[11px] font-bold">
                              <Tag className="w-3 h-3" />
                              {r.stickerNumber}
                            </span>
                          ) : (
                            <span className="text-slate-500">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {canEdit ? (
                            <button
                              type="button"
                              onClick={() => void onToggleStatus(r)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                                r.status === 'active'
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                                  : 'bg-rose-500/15 text-rose-300 border-rose-500/35'
                              }`}
                            >
                              {r.status === 'active' ? (
                                <CheckCircle2 className="w-3 h-3" />
                              ) : (
                                <UserX className="w-3 h-3" />
                              )}
                              <span>{RESIDENT_STATUS_LABELS[r.status]}</span>
                            </button>
                          ) : (
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
                                r.status === 'active'
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                                  : 'bg-rose-500/15 text-rose-300 border-rose-500/35'
                              }`}
                            >
                              {RESIDENT_STATUS_LABELS[r.status]}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1.5">
                            {r.status === 'active' && (
                              <button
                                type="button"
                                onClick={() => void handleQuickEnterFromRegistry(r)}
                                className="px-2 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-500/35 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                                title="تسجيل دخول سريع للسيارة"
                              >
                                <LogIn className="w-3 h-3" />
                                <span>دخول</span>
                              </button>
                            )}
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingReg(r);
                                  setEditRegForm({
                                    fullName: r.fullName,
                                    residentType: r.residentType,
                                    unitOrDept: r.unitOrDept,
                                    phone: r.phone,
                                    vehiclePlate: r.vehiclePlate,
                                    vehicleModel: r.vehicleModel,
                                    vehicleColor: r.vehicleColor,
                                    stickerNumber: r.stickerNumber,
                                    status: r.status,
                                    notes: r.notes,
                                  });
                                }}
                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-sky-500/20 text-sky-300 border border-slate-700 cursor-pointer"
                                title="تعديل"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => onDeleteResident(r)}
                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-rose-300 border border-slate-700 cursor-pointer"
                                title="حذف"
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

      {/* Return (تسجيل دخول / عودة السيارة) Modal */}
      {returnPermit && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
          onClick={() => setReturnPermit(null)}
        >
          <div
            dir="rtl"
            className="glass-panel rounded-3xl max-w-md w-full p-5 border border-emerald-500/35 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-black text-white">تسجيل دخول (عودة) السيارة</h3>
                <p className="text-[11px] text-slate-400">
                  {returnPermit.fullName}
                  {returnPermit.vehiclePlate ? ` · سيارة ${returnPermit.vehiclePlate}` : ''}
                  {` · خروج ${returnPermit.entryTime}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReturnPermit(null)}
                className="p-1.5 rounded-xl bg-slate-800 text-slate-300 cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmReturn} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-emerald-300 mb-1">
                  وقت الدخول (العودة)
                </label>
                <input
                  type="time"
                  value={canEditTime ? modalReturnTime : nowTimeStr}
                  disabled={!canEditTime}
                  onChange={(e) => setModalReturnTime(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 disabled:opacity-60 rounded-xl px-3 py-2 text-xs font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-teal-300 mb-1 flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  <span>مكان الانتظار</span>
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {PARKING_LOCATIONS.map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => setModalParkingLocation(loc)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                        modalParkingLocation === loc
                          ? 'bg-teal-500 text-slate-950 border-teal-400'
                          : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-teal-400/60'
                      }`}
                    >
                      {loc}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  maxLength={120}
                  value={modalParkingLocation}
                  onChange={(e) => setModalParkingLocation(e.target.value)}
                  placeholder="مثال: داخل المدرسة، بوابة العمال، بوابة 2..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-violet-300 mb-1 flex items-center gap-1">
                  <Briefcase className="w-3 h-3" />
                  <span>المأمورية</span>
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {MISSION_PRESETS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setModalMission(modalMission === m ? '' : m)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                        modalMission === m
                          ? 'bg-violet-500 text-white border-violet-400'
                          : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-violet-400/60'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  maxLength={120}
                  value={modalMission}
                  onChange={(e) => setModalMission(e.target.value)}
                  placeholder="مثال: المشتريات، HR، بنك / مالية..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  العودة / الملاحظات
                </label>
                <input
                  type="text"
                  maxLength={400}
                  value={modalReturnNotes}
                  onChange={(e) => setModalReturnNotes(e.target.value)}
                  placeholder="مثال: رشا+الطلبة، بمفرده، عاد بها..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {displayPassengerField(returnPermit.purpose) && (
                    <button
                      type="button"
                      onClick={() => setModalReturnNotes(displayPassengerField(returnPermit.purpose))}
                      className="px-2 py-0.5 rounded-md bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-[10px] font-bold text-sky-300 cursor-pointer"
                    >
                      نفس المرافقين
                    </button>
                  )}
                  {RETURN_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setModalReturnNotes(preset)}
                      className="px-2 py-0.5 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] text-slate-300 cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReturnPermit(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={savingReturn}
                  className="px-5 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold cursor-pointer flex items-center gap-1.5"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{savingReturn ? 'جاري الحفظ...' : 'حفظ الدخول'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Traffic Time Edit Modal */}
      {editPermit && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
          onClick={() => setEditPermit(null)}
        >
          <div
            dir="rtl"
            className="glass-panel rounded-3xl max-w-md w-full p-5 border border-sky-500/35 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-black text-white">تعديل حركة السيارة</h3>
              <button
                type="button"
                onClick={() => setEditPermit(null)}
                className="p-1.5 rounded-xl bg-slate-800 text-slate-300 cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveTrafficTime} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-amber-300 mb-1">وقت الخروج</label>
                  <input
                    type="time"
                    value={editEntryTime}
                    onChange={(e) => setEditEntryTime(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-emerald-300 mb-1">وقت الدخول (العودة)</label>
                  <input
                    type="time"
                    value={editExitTime}
                    onChange={(e) => setEditExitTime(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">الحالة</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as GatePermit['status'])}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value="inside">بالخارج (في مشوار)</option>
                  <option value="exited">عادت للحرم</option>
                  <option value="cancelled">ملغاة</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-teal-300 mb-1 flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  <span>مكان الانتظار</span>
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {PARKING_LOCATIONS.map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => setEditParkingLocation(loc)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                        editParkingLocation === loc
                          ? 'bg-teal-500 text-slate-950 border-teal-400'
                          : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-teal-400/60'
                      }`}
                    >
                      {loc}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  maxLength={120}
                  value={editParkingLocation}
                  onChange={(e) => setEditParkingLocation(e.target.value)}
                  placeholder="مثال: داخل المدرسة، بوابة العمال، بوابة 2..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-violet-300 mb-1 flex items-center gap-1">
                  <Briefcase className="w-3 h-3" />
                  <span>المأمورية</span>
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {MISSION_PRESETS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setEditMission(editMission === m ? '' : m)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                        editMission === m
                          ? 'bg-violet-500 text-white border-violet-400'
                          : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-violet-400/60'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  maxLength={120}
                  value={editMission}
                  onChange={(e) => setEditMission(e.target.value)}
                  placeholder="مثال: المشتريات، HR، بنك / مالية..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">العودة / الملاحظات</label>
                <input
                  type="text"
                  maxLength={400}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditPermit(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={savingTime}
                  className="px-5 py-2 rounded-xl bg-sky-500 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  {savingTime ? 'جاري الحفظ...' : 'حفظ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Registered Vehicle Modal */}
      {editingReg && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
          onClick={() => setEditingReg(null)}
        >
          <div
            dir="rtl"
            className="glass-panel rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-5 border border-amber-500/35 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-black text-white">تعديل بيانات السيارة المسجلة</h3>
              <button
                type="button"
                onClick={() => setEditingReg(null)}
                className="p-1.5 rounded-xl bg-slate-800 text-slate-300 cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEditRegistry} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-300 mb-1">الاسم الكامل *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={editRegForm.fullName}
                  onChange={(e) => setEditRegForm((f) => ({ ...f, fullName: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">الصفة</label>
                <select
                  value={editRegForm.residentType}
                  onChange={(e) => setEditRegForm((f) => ({ ...f, residentType: e.target.value as ResidentType }))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                >
                  {(Object.keys(RESIDENT_TYPE_LABELS) as ResidentType[]).map((key) => (
                    <option key={key} value={key}>{RESIDENT_TYPE_LABELS[key]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">الحالة</label>
                <select
                  value={editRegForm.status}
                  onChange={(e) => setEditRegForm((f) => ({ ...f, status: e.target.value as ResidentStatus }))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value="active">نشط</option>
                  <option value="inactive">غير نشط</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">المبنى / القسم</label>
                <input
                  type="text"
                  maxLength={120}
                  value={editRegForm.unitOrDept}
                  onChange={(e) => setEditRegForm((f) => ({ ...f, unitOrDept: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">الهاتف</label>
                <input
                  type="tel"
                  dir="ltr"
                  maxLength={32}
                  value={editRegForm.phone}
                  onChange={(e) => setEditRegForm((f) => ({ ...f, phone: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white text-right"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-sky-300 mb-1">رقم اللوحة</label>
                <input
                  type="text"
                  maxLength={40}
                  value={editRegForm.vehiclePlate}
                  onChange={(e) => setEditRegForm((f) => ({ ...f, vehiclePlate: e.target.value }))}
                  className="w-full bg-slate-950 border border-sky-500/40 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">الموديل</label>
                <input
                  type="text"
                  maxLength={80}
                  value={editRegForm.vehicleModel}
                  onChange={(e) => setEditRegForm((f) => ({ ...f, vehicleModel: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">اللون</label>
                <input
                  type="text"
                  maxLength={40}
                  value={editRegForm.vehicleColor}
                  onChange={(e) => setEditRegForm((f) => ({ ...f, vehicleColor: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-amber-300 mb-1">رقم الملصق</label>
                <input
                  type="text"
                  maxLength={40}
                  value={editRegForm.stickerNumber}
                  onChange={(e) => setEditRegForm((f) => ({ ...f, stickerNumber: e.target.value }))}
                  className="w-full bg-slate-950 border border-amber-500/40 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-300 mb-1">ملاحظات</label>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={editRegForm.notes}
                  onChange={(e) => setEditRegForm((f) => ({ ...f, notes: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white resize-none"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingReg(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={updatingReg || editRegForm.fullName.trim().length < 2}
                  className="px-5 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  {updatingReg ? 'جاري الحفظ...' : 'حفظ التعديلات'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
