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
  | 'permits_gates'
  | 'keys_patrols'
  | 'forms_print'
  | 'archive'
  | 'admin';

export type MemberRole = 'admin' | 'supervisor' | 'guard';
export type AttendanceRoleType = 'teacher' | 'staff' | 'admin' | 'maintenance' | 'driver';
export type PermitCategory = 'worker' | 'visitor' | 'vehicle' | 'exit_permit';
export type PermitStatus = 'inside' | 'exited' | 'cancelled';
export type KeyStatus = 'available' | 'checked_out' | 'maintenance';
export type KeyAction = 'checkout' | 'return';
export type PatrolResult = 'normal' | 'issue' | 'resolved';
export type IncidentSeverity = 'low' | 'medium' | 'high';
export type IncidentStatus = 'open' | 'resolved';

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

export const SEVERITY_LABELS: Record<IncidentSeverity, string> = {
  low: 'منخفضة',
  medium: 'متوسطة',
  high: 'عاجلة',
};

export function clampStr(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}
