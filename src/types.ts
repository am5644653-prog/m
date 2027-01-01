import type { Timestamp } from 'firebase/firestore';

export const ORG_ID = 'schutz-alex' as const;
export const CONTROL_ROOM_EMAIL = 'am5644653@gmail.com';
export const SECURITY_DIRECTOR_EMAIL = 'ssherif@schutzschool.org.eg';
export const BOOTSTRAPPED_ADMIN_EMAILS = [
  CONTROL_ROOM_EMAIL,
  SECURITY_DIRECTOR_EMAIL,
] as const;

export const VALIDATION = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  dateKeyPattern: /^\d{4}-\d{2}-\d{2}$/,
  monthKeyPattern: /^\d{4}-\d{2}$/,
  timePattern: /^([01]\d|2[0-3]):[0-5]\d$/,
  usernamePattern: /^[a-zA-Z0-9._-]+$/,
  maxName: 120,
  maxDepartment: 80,
  maxGate: 100,
  maxShift: 100,
  maxPhone: 32,
  maxNotes: 400,
  maxOvertimeReason: 300,
  maxEarlyReason: 300,
  maxExitPermitReason: 300,
  maxPurpose: 200,
  maxDescription: 800,
  maxActionTaken: 500,
  maxKeyCode: 32,
  maxShortNotes: 300,
  maxIdNumber: 40,
  maxPlate: 40,
  maxBadge: 30,
  maxEmail: 180,
  maxGates: 10,
  maxShifts: 6,
} as const;

export type AppTab =
  | 'dashboard'
  | 'attendance'
  | 'security_service'
  | 'permits_gates'
  | 'vehicles'
  | 'residents'
  | 'students'
  | 'fire_alarms'
  | 'events'
  | 'keys_patrols'
  | 'handover'
  | 'forms_print'
  | 'archive'
  | 'activity_log'
  | 'app_download'
  | 'admin';

export type MemberRole = 'admin' | 'supervisor' | 'guard';
export type AttendanceRoleType = 'teacher' | 'staff' | 'admin' | 'maintenance' | 'driver';
export type PermitCategory = 'worker' | 'visitor' | 'vehicle' | 'exit_permit';
export type PermitStatus = 'inside' | 'exited' | 'cancelled';
export type KeyStatus = 'available' | 'checked_out' | 'maintenance';
export type KeyAction = 'checkout' | 'return';
export type PatrolResult = 'normal' | 'issue' | 'resolved';
export type GateCondition = 'normal' | 'warning' | 'issue';
export type GateCustodyType = 'money' | 'package' | 'documents' | 'tools' | 'other';
export type IncidentSeverity = 'low' | 'medium' | 'high' | 'critical';
export type IncidentStatus = 'open' | 'resolved';
export type ResidentType = 'resident' | 'staff_vehicle' | 'parent' | 'other';
export type ResidentStatus = 'active' | 'inactive';
export type ResidentMovementType = 'exit' | 'travel';
export type ResidentLogStatus = 'out' | 'returned';
export type SecurityServiceUnit = 'company_security' | 'police_service';
export type SecurityShiftStatus = 'on_duty' | 'completed';
export type SosAlertCategory = 'security' | 'medical' | 'fire' | 'assist';
export type SosAlertStatus = 'active' | 'acknowledged' | 'resolved';
export type GateInstructionPriority = 'info' | 'important' | 'urgent';
export type GateInstructionTarget = 'all' | 'main_gate' | 'nursery_gate' | 'workers_gate' | 'garage_gate';

export interface MemberDoc {
  uid: string;
  email: string;
  displayName: string;
  role: MemberRole;
  gate: string;
  shift: string;
  phone: string;
  active: boolean;
  createdByUid: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type ControlRoomAccessRole = 'control_room' | 'admin';
export type ControlRoomAccessMode = 'any_google' | 'allowlist_only';

export interface ControlRoomAccessDoc {
  id: string;
  email: string;
  displayName: string;
  role: ControlRoomAccessRole;
  active: boolean;
  createdByUid: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CampusSettings {
  orgId: typeof ORG_ID;
  schoolNameAr: string;
  schoolNameEn: string;
  lateThreshold: string;
  workerOvertimeHours: number;
  whatsappNumber: string;
  emergencyPhone: string;
  gates: string[];
  shifts: string[];
  controlRoomAccessMode?: ControlRoomAccessMode;
  controlRoomCanEditTime?: boolean;
  controlRoomCanBroadcast?: boolean;
  controlRoomCanManageSos?: boolean;
  companySecurityNames?: Record<string, string>;
  updatedByUid: string;
  updatedAt?: Timestamp | null;
}

export interface AttendanceRecord {
  id: string;
  orgId: typeof ORG_ID;
  personName: string;
  department: string;
  roleType: AttendanceRoleType;
  dateKey: string;
  monthKey: string;
  checkInTime: string;
  checkOutTime: string;
  isLate: boolean;
  lateMinutes: number;
  gate: string;
  notes: string;
  overtimeMinutes?: number;
  overtimeReason?: string;
  earlyReason?: string;
  exitPermitTime?: string;
  exitReturnTime?: string;
  exitPermitReason?: string;
  status: 'in' | 'out';
  recordedByUid: string;
  recordedByName: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface GatePermit {
  id: string;
  orgId: typeof ORG_ID;
  category: PermitCategory;
  fullName: string;
  companyOrRelation: string;
  idNumber: string;
  phone: string;
  vehiclePlate: string;
  purpose: string;
  hostOrDepartment: string;
  gate: string;
  dateKey: string;
  monthKey: string;
  entryTime: string;
  exitTime: string;
  expectedHours: number;
  badgeNumber: string;
  status: PermitStatus;
  notes: string;
  idCardFrontUrl?: string;
  idCardBackUrl?: string;
  recordedByUid: string;
  recordedByName: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SecurityKey {
  id: string;
  orgId: typeof ORG_ID;
  keyCode: string;
  roomName: string;
  building: string;
  totalCopies: number;
  status: KeyStatus;
  currentHolder: string;
  holderDepartment: string;
  holderPhone: string;
  checkedOutAt: string;
  lastGate: string;
  notes: string;
  updatedByUid: string;
  updatedAt?: Timestamp | null;
}

export interface KeyLog {
  id: string;
  orgId: typeof ORG_ID;
  keyId: string;
  keyCode: string;
  roomName: string;
  action: KeyAction;
  holderName: string;
  holderDepartment: string;
  gate: string;
  dateKey: string;
  monthKey: string;
  timeStr: string;
  notes: string;
  recordedByUid: string;
  recordedByName: string;
  createdAt?: Timestamp | null;
}

export interface PatrolRound {
  id: string;
  orgId: typeof ORG_ID;
  checkpoint: string;
  zone: string;
  inspectorName: string;
  gate: string;
  dateKey: string;
  monthKey: string;
  timeStr: string;
  result: PatrolResult;
  notes: string;
  recordedByUid: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface GateHandover {
  id: string;
  orgId: typeof ORG_ID;
  gate: string;
  shift: string;
  dateKey: string;
  monthKey: string;
  timeStr: string;
  gateCondition: GateCondition;
  statusDetails: string;
  handedOverBy: string;
  receivedBy: string;
  custodyItems: string;
  status?: 'active' | 'ended';
  endDateKey?: string;
  endTime?: string;
  durationNote?: string;
  reportedIncidentId?: string;
  recordedByUid: string;
  recordedByName: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface GateCustody {
  id: string;
  orgId: typeof ORG_ID;
  custodyType: GateCustodyType;
  description: string;
  gate: string;
  fromPerson: string;
  dateKey: string;
  monthKey: string;
  receivedTime: string;
  status: 'held' | 'handed_over';
  deliveredTo: string;
  deliveredDateKey: string;
  deliveredTime: string;
  notes: string;
  deliveredNotes: string;
  recordedByUid: string;
  recordedByName: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface TeamProfile {
  id: string;
  orgId: typeof ORG_ID;
  fullName: string;
  username: string;
  roleLabel: string;
  gate: string;
  shift: string;
  phone: string;
  active: boolean;
  createdByUid: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface IncidentReport {
  id: string;
  orgId: typeof ORG_ID;
  title: string;
  severity: IncidentSeverity;
  zone: string;
  dateKey: string;
  monthKey: string;
  timeStr: string;
  description: string;
  actionTaken: string;
  status: IncidentStatus;
  photoUrls?: string[];
  recordedByUid: string;
  recordedByName: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type AttendanceGroup = 'staff' | 'worker';

export interface RosterPerson {
  id: string;
  orgId: typeof ORG_ID;
  fullName: string;
  department: string;
  group: AttendanceGroup;
  roleType: AttendanceRoleType;
  phone: string;
  shift?: string;
  active: boolean;
  createdByUid: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface RegularVisitor {
  id: string;
  orgId: typeof ORG_ID;
  fullName: string;
  role: string;
  purpose: string;
  phone: string;
  active: boolean;
  createdByUid: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ResidentRecord {
  id: string;
  orgId: typeof ORG_ID;
  fullName: string;
  residentType: ResidentType;
  unitOrDept: string;
  phone: string;
  vehiclePlate: string;
  vehicleModel: string;
  vehicleColor: string;
  stickerNumber: string;
  status: ResidentStatus;
  notes: string;
  recordedByUid: string;
  recordedByName: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ResidentLog {
  id: string;
  orgId: typeof ORG_ID;
  residentName: string;
  buildingApt: string;
  movementType: ResidentMovementType;
  dateKey: string;
  monthKey: string;
  exitTime: string;
  returnDateKey: string;
  returnTime: string;
  destination: string;
  status: ResidentLogStatus;
  notes: string;
  recordedByUid: string;
  recordedByName: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SecurityShift {
  id: string;
  orgId: typeof ORG_ID;
  unit: SecurityServiceUnit;
  personName: string;
  postOrGate: string;
  shiftLabel: string;
  dateKey: string;
  monthKey: string;
  startTime: string;
  endDateKey: string;
  endTime: string;
  durationMinutes: number;
  status: SecurityShiftStatus;
  notes: string;
  recordedByUid: string;
  recordedByName: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface StudentOverrideDoc {
  id: string;
  orgId: typeof ORG_ID;
  name: string;
  grade: string;
  photoUrl: string;
  gate: string;
  gateTags: Array<'main' | 'gate2' | 'bus' | 'resident'>;
  drivers: Array<{ name: string; phone: string; photoUrl: string }>;
  notes: string[];
  isCustom: boolean;
  updatedByUid: string;
  updatedByName: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type OfficialReportType =
  | 'warehouse_receipt'
  | 'personal_exit_permit'
  | 'items_exit_report'
  | 'items_receipt_report';

export interface OfficialReportItem {
  code: string;
  name: string;
  spec: string;
  unit: string;
  qty: string;
  notes: string;
}

export interface OfficialReport {
  id: string;
  orgId: typeof ORG_ID;
  reportType: OfficialReportType;
  docNumber: string;
  docDate: string;
  docDay: string;
  docTime: string;
  dateKey: string;
  monthKey: string;
  officerName: string;
  partyPrimary: string;
  partySecondary: string;
  partyTertiary: string;
  detailPrimary: string;
  detailSecondary: string;
  detailTertiary: string;
  notes: string;
  items: OfficialReportItem[];
  recordedByUid: string;
  recordedByName: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export const OFFICIAL_REPORT_LABELS: Record<OfficialReportType, string> = {
  warehouse_receipt: 'محضر استلام مخازن',
  personal_exit_permit: 'إذن انصراف شخصي',
  items_exit_report: 'محضر خروج أصناف ومعدات',
  items_receipt_report: 'محضر استلام أصناف ومعدات',
};

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  text: string;
}

export interface ActiveOperator {
  name: string;
  roleLabel: string;
  gate: string;
  shift: string;
}

export type StationId =
  | 'main_gate'
  | 'nursery_gate'
  | 'workers_gate'
  | 'garage_gate'
  | 'control_room';

export const STATION_GATE_LABELS: Record<StationId, string> = {
  main_gate: 'البوابة الرئيسية',
  nursery_gate: 'بوابة الحضانة 2',
  workers_gate: 'بوابة العمال',
  garage_gate: 'بوابة الجراج',
  control_room: 'غرفة التحكم',
};

export interface GateSession {
  name: string;
  stationId: StationId;
  enteredAt: string;
}

export const DEFAULT_SETTINGS: Omit<CampusSettings, 'updatedByUid' | 'updatedAt'> = {
  orgId: ORG_ID,
  schoolNameAr: 'مدرسة شودس الأمريكية - الإسكندرية',
  schoolNameEn: 'Schutz American School',
  lateThreshold: '08:00',
  workerOvertimeHours: 4,
  whatsappNumber: '',
  emergencyPhone: '',
  gates: ['البوابة الرئيسية', 'بوابة 1 (المشاة)', 'بوابة 2 (السيارات)', 'بوابة الباصات'],
  shifts: ['الوردية الصباحية (07:00 - 15:00)', 'الوردية المسائية (15:00 - 23:00)', 'الوردية الليلية (23:00 - 07:00)'],
  controlRoomAccessMode: 'any_google',
  controlRoomCanEditTime: true,
  controlRoomCanBroadcast: true,
  controlRoomCanManageSos: true,
};

export const ROLE_TYPE_LABELS: Record<AttendanceRoleType, string> = {
  teacher: 'معلم / هيئة تدريس',
  staff: 'موظف إداري',
  admin: 'إدارة عليا',
  maintenance: 'عامل / صيانة ونظافة',
  driver: 'سائق / حركة',
};

export const ATTENDANCE_GROUP_LABELS: Record<AttendanceGroup, string> = {
  staff: 'موظفون ومعلمون',
  worker: 'عمال وصيانة وسائقون',
};

export const GROUP_ROLE_TYPES: Record<AttendanceGroup, AttendanceRoleType[]> = {
  staff: ['teacher', 'staff', 'admin'],
  worker: ['maintenance', 'driver'],
};

export function isWorkerRoleType(roleType: AttendanceRoleType): boolean {
  return roleType === 'maintenance' || roleType === 'driver';
}

export const PERMIT_CATEGORY_LABELS: Record<PermitCategory, string> = {
  worker: 'عامل / مقاول',
  visitor: 'زائر',
  vehicle: 'مركبة / سيارة',
  exit_permit: 'تصريح خروج',
};

export const PERMIT_STATUS_LABELS: Record<PermitStatus, string> = {
  inside: 'بالداخل',
  exited: 'غادر',
  cancelled: 'ملغي',
};

export const KEY_STATUS_LABELS: Record<KeyStatus, string> = {
  available: 'متاح بالغرفة',
  checked_out: 'مصروف (عهدة)',
  maintenance: 'قيد الصيانة',
};

export const PATROL_RESULT_LABELS: Record<PatrolResult, string> = {
  normal: 'آمن / سليم',
  issue: 'ملاحظة أمنية',
  resolved: 'تمت المعالجة',
};

export const GATE_CONDITION_LABELS: Record<GateCondition, string> = {
  normal: 'سليمة وهادئة',
  warning: 'تحتاج متابعة',
  issue: 'عطل / مشكلة',
};

export const GATE_CUSTODY_TYPE_LABELS: Record<GateCustodyType, string> = {
  money: 'مبلغ مالي',
  package: 'أمانة / طرد',
  documents: 'مستندات / أوراق',
  tools: 'مفاتيح / أدوات',
  other: 'أخرى',
};

export const SEVERITY_LABELS: Record<IncidentSeverity, string> = {
  low: 'منخفضة',
  medium: 'متوسطة',
  high: 'عاجلة',
  critical: 'قصوى',
};

export const RESIDENT_TYPE_LABELS: Record<ResidentType, string> = {
  resident: 'مقيم',
  staff_vehicle: 'موظف / مدرس',
  parent: 'ولي أمر',
  other: 'أخرى',
};

export const RESIDENT_STATUS_LABELS: Record<ResidentStatus, string> = {
  active: 'نشط',
  inactive: 'غير نشط',
};

export const RESIDENT_MOVEMENT_LABELS: Record<ResidentMovementType, string> = {
  exit: 'خروج',
  travel: 'سفر مقيم',
};

export const RESIDENT_LOG_STATUS_LABELS: Record<ResidentLogStatus, string> = {
  out: 'بالخارج',
  returned: 'عاد للحرم',
};

export const SECURITY_UNIT_LABELS: Record<SecurityServiceUnit, string> = {
  company_security: 'أمن الشركة',
  police_service: 'خدمة الشرطة',
};

export const SECURITY_SHIFT_STATUS_LABELS: Record<SecurityShiftStatus, string> = {
  on_duty: 'في الخدمة الآن',
  completed: 'منتهي',
};

export interface SosAlert {
  id: string;
  orgId: typeof ORG_ID;
  category: SosAlertCategory;
  gate: string;
  guardName: string;
  note: string;
  dateKey: string;
  monthKey: string;
  timeStr: string;
  status: SosAlertStatus;
  acknowledgedBy: string;
  resolvedBy: string;
  resolvedTime: string;
  recordedByUid: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export const SOS_CATEGORY_LABELS: Record<SosAlertCategory, { ar: string; en: string }> = {
  security: { ar: 'طارئ أمني', en: 'Security Emergency' },
  medical: { ar: 'طارئ طبي / إسعاف', en: 'Medical Emergency' },
  fire: { ar: 'حريق / إخلاء', en: 'Fire / Evacuation' },
  assist: { ar: 'مساعدة فورية', en: 'Immediate Assist' },
};

export const SOS_STATUS_LABELS: Record<SosAlertStatus, { ar: string; en: string }> = {
  active: { ar: 'نشط — يحتاج استجابة', en: 'Active — Needs Response' },
  acknowledged: { ar: 'جاري التعامل', en: 'In Progress' },
  resolved: { ar: 'تمت المعالجة', en: 'Resolved' },
};

export interface GateInstruction {
  id: string;
  orgId: typeof ORG_ID;
  title: string;
  message: string;
  priority: GateInstructionPriority;
  targetGate: GateInstructionTarget;
  active: boolean;
  pinned: boolean;
  dateKey: string;
  timeStr: string;
  authorName: string;
  createdByUid: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export const INSTRUCTION_PRIORITY_LABELS: Record<GateInstructionPriority, { ar: string; en: string }> = {
  info: { ar: 'توجيه عام', en: 'General' },
  important: { ar: 'هام', en: 'Important' },
  urgent: { ar: 'عاجل وفوري', en: 'Urgent' },
};

export const INSTRUCTION_TARGET_LABELS: Record<GateInstructionTarget, { ar: string; en: string }> = {
  all: { ar: 'كل البوابات', en: 'All Gates' },
  main_gate: { ar: 'البوابة الرئيسية', en: 'Main Gate' },
  nursery_gate: { ar: 'بوابة الحضانة 2', en: 'Nursery Gate 2' },
  workers_gate: { ar: 'بوابة العمال', en: 'Workers Gate' },
  garage_gate: { ar: 'بوابة الجراج', en: 'Garage Gate' },
};

export type FireAlarmStatus = 'active' | 'false_alarm' | 'resolved';
export type FireAlarmCause =
  | 'real_fire'
  | 'smoke_steam'
  | 'dust'
  | 'maintenance_test'
  | 'call_point_pressed'
  | 'fault'
  | 'other';

export interface FireAlarmRecord {
  id: string;
  orgId: typeof ORG_ID;
  loop: 1 | 2 | 3 | 4;
  detectorNo: string;
  zoneAr: string;
  zoneEn: string;
  floorAr: string;
  placeAr: string;
  placeEn: string;
  placeNumber: string;
  isCallPoint: boolean;
  dateKey: string;
  monthKey: string;
  timeStr: string;
  status: FireAlarmStatus;
  cause: FireAlarmCause;
  actionTaken: string;
  notes: string;
  resolvedBy: string;
  resolvedTime: string;
  recordedByUid: string;
  recordedByName: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export const FIRE_ALARM_STATUS_LABELS: Record<FireAlarmStatus, string> = {
  active: 'إنذار نشط — قيد الفحص',
  false_alarm: 'إنذار كاذب',
  resolved: 'تمت المعالجة والإعادة',
};

export const FIRE_ALARM_CAUSE_LABELS: Record<FireAlarmCause, string> = {
  real_fire: 'حريق فعلي / دخان',
  smoke_steam: 'بخار / دخان مطبخ أو فرن',
  dust: 'غبار / أعمال صيانة',
  maintenance_test: 'اختبار دوري / صيانة',
  call_point_pressed: 'ضغط كاسر زجاج يدوي',
  fault: 'عطل فني بالكاشف / اللوب',
  other: 'سبب آخر / غير محدد',
};

export type SchoolEventStatus = 'scheduled' | 'cancelled' | 'completed';

export interface SchoolEvent {
  id: string;
  orgId: typeof ORG_ID;
  title: string;
  dayLabel: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  audience: string;
  location: string;
  driveLinks: string[];
  posterUrl: string;
  notes: string;
  status: SchoolEventStatus;
  reminderDaysBefore: number;
  isDeleted: boolean;
  recordedByUid: string;
  recordedByName: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export const EVENT_STATUS_LABELS: Record<SchoolEventStatus, string> = {
  scheduled: 'مجدولة',
  completed: 'منتهية / تمت',
  cancelled: 'ملغاة',
};

export function clampStr(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}
