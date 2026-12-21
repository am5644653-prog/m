import type { Timestamp } from 'firebase/firestore';
import type {
  AttendanceRecord,
  GateCustody,
  GateHandover,
  GatePermit,
  IncidentReport,
  KeyLog,
  OfficialReport,
  PatrolRound,
  ResidentLog,
  SecurityShift,
  StudentOverrideDoc,
} from '../types';
import { OFFICIAL_REPORT_LABELS, PERMIT_CATEGORY_LABELS } from '../types';

export type ActivityCategory =
  | 'attendance'
  | 'student'
  | 'permit_visitor'
  | 'permit_worker'
  | 'vehicle'
  | 'keys'
  | 'patrol'
  | 'handover'
  | 'custody'
  | 'incident'
  | 'security_shift'
  | 'resident'
  | 'report';

export interface ActivityLogEntry {
  id: string;
  category: ActivityCategory;
  operatorName: string;
  gate: string;
  dateKey: string;
  timeStr: string;
  sortKey: number;
  summaryAr: string;
  summaryEn: string;
  detailAr: string;
  detailEn: string;
}

export const ACTIVITY_CATEGORY_LABELS: Record<
  ActivityCategory,
  { ar: string; en: string; badgeClass: string }
> = {
  attendance: {
    ar: 'حضور موظفين',
    en: 'Attendance',
    badgeClass: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
  },
  student: {
    ar: 'الطلاب',
    en: 'Students',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  },
  permit_visitor: {
    ar: 'زوار',
    en: 'Visitors',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
  permit_worker: {
    ar: 'عمال',
    en: 'Workers',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  vehicle: {
    ar: 'السيارات',
    en: 'Vehicles',
    badgeClass: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  },
  keys: {
    ar: 'المفاتيح',
    en: 'Keys',
    badgeClass: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30',
  },
  patrol: {
    ar: 'جولة تفقد',
    en: 'Patrol',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  },
  handover: {
    ar: 'أحوال البوابة',
    en: 'Gate Status',
    badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  },
  custody: {
    ar: 'عهدة / أمانات',
    en: 'Custody',
    badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  },
  incident: {
    ar: 'بلاغ',
    en: 'Incident',
    badgeClass: 'bg-red-500/15 text-red-300 border-red-500/30',
  },
  security_shift: {
    ar: 'الأمن والشرطة',
    en: 'Security / Police',
    badgeClass: 'bg-teal-500/15 text-teal-200 border-teal-400/30',
  },
  resident: {
    ar: 'المقيمين',
    en: 'Residents',
    badgeClass: 'bg-pink-500/15 text-pink-300 border-pink-500/30',
  },
  report: {
    ar: 'محضر رسمي',
    en: 'Report',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  },
};

function toMillis(ts: Timestamp | null | undefined, dateKey: string, timeStr: string): number {
  if (ts && typeof ts.toMillis === 'function') {
    return ts.toMillis();
  }
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(dateKey) ? dateKey : '1970-01-01';
  const safeTime = /^\d{2}:\d{2}$/.test(timeStr) ? timeStr : '00:00';
  const parsed = Date.parse(`${safeDate}T${safeTime}:00`);
  return Number.isFinite(parsed) ? parsed : 0;
}

export interface ActivityLogInput {
  attendance?: AttendanceRecord[];
  permits?: GatePermit[];
  keyLogs?: KeyLog[];
  patrols?: PatrolRound[];
  handovers?: GateHandover[];
  gateCustodies?: GateCustody[];
  incidents?: IncidentReport[];
  securityShifts?: SecurityShift[];
  residentLogs?: ResidentLog[];
  officialReports?: OfficialReport[];
  studentOverrides?: StudentOverrideDoc[];
}

export function buildActivityLogEntries({
  attendance = [],
  permits = [],
  keyLogs = [],
  patrols = [],
  handovers = [],
  gateCustodies = [],
  incidents = [],
  securityShifts = [],
  residentLogs = [],
  officialReports = [],
  studentOverrides = [],
}: ActivityLogInput): ActivityLogEntry[] {
  const entries: ActivityLogEntry[] = [];

  for (const a of attendance) {
    const timeStr = a.status === 'out' && a.checkOutTime ? a.checkOutTime : a.checkInTime;
    entries.push({
      id: `att_${a.id}`,
      category: 'attendance',
      operatorName: a.recordedByName || 'غير محدد',
      gate: a.gate || 'البوابة الرئيسية',
      dateKey: a.dateKey,
      timeStr,
      sortKey: toMillis(a.updatedAt || a.createdAt, a.dateKey, timeStr),
      summaryAr: `${a.status === 'out' ? 'انصراف' : 'حضور'}: ${a.personName}`,
      summaryEn: `${a.status === 'out' ? 'Check-out' : 'Check-in'}: ${a.personName}`,
      detailAr: a.department + (a.isLate ? ` · تأخير ${a.lateMinutes} د` : ''),
      detailEn: a.department + (a.isLate ? ` · Late ${a.lateMinutes}m` : ''),
    });
  }

  for (const p of permits) {
    const isStudent =
      p.category === 'exit_permit' &&
      (p.badgeNumber.startsWith('STU-') || p.idNumber.startsWith('stu_'));
    const category: ActivityCategory = isStudent
      ? 'student'
      : p.category === 'vehicle'
        ? 'vehicle'
        : p.category === 'worker'
          ? 'permit_worker'
          : 'permit_visitor';
    const timeStr = p.status === 'exited' && p.exitTime ? p.exitTime : p.entryTime;
    const actionAr = isStudent
      ? p.purpose || 'حركة طالب'
      : p.category === 'vehicle'
        ? p.status === 'exited'
          ? 'عودة سيارة'
          : 'خروج سيارة'
        : p.status === 'exited'
          ? `خروج ${PERMIT_CATEGORY_LABELS[p.category]}`
          : `دخول ${PERMIT_CATEGORY_LABELS[p.category]}`;
    const actionEn = isStudent
      ? 'Student Movement'
      : p.category === 'vehicle'
        ? p.status === 'exited'
          ? 'Vehicle Returned'
          : 'Vehicle Out'
        : p.status === 'exited'
          ? 'Exit'
          : 'Entry';
    entries.push({
      id: `prm_${p.id}`,
      category,
      operatorName: p.recordedByName || 'غير محدد',
      gate: p.gate || 'البوابة الرئيسية',
      dateKey: p.dateKey,
      timeStr,
      sortKey: toMillis(p.updatedAt || p.createdAt, p.dateKey, timeStr),
      summaryAr: `${actionAr}: ${p.fullName}`,
      summaryEn: `${actionEn}: ${p.fullName}`,
      detailAr: [p.vehiclePlate, p.companyOrRelation, p.purpose].filter(Boolean).slice(0, 2).join(' · '),
      detailEn: [p.vehiclePlate, p.companyOrRelation, p.purpose].filter(Boolean).slice(0, 2).join(' · '),
    });
  }

  for (const k of keyLogs) {
    entries.push({
      id: `key_${k.id}`,
      category: 'keys',
      operatorName: k.recordedByName || 'غير محدد',
      gate: k.gate || 'بوابة العمال',
      dateKey: k.dateKey,
      timeStr: k.timeStr,
      sortKey: toMillis(k.createdAt, k.dateKey, k.timeStr),
      summaryAr: `${k.action === 'checkout' ? 'صرف مفتاح' : 'استرجاع مفتاح'} ${k.keyCode} — ${k.roomName}`,
      summaryEn: `${k.action === 'checkout' ? 'Key Out' : 'Key Returned'} ${k.keyCode} — ${k.roomName}`,
      detailAr: k.holderName ? `المستلم: ${k.holderName}` : '',
      detailEn: k.holderName ? `Holder: ${k.holderName}` : '',
    });
  }

  for (const pt of patrols) {
    entries.push({
      id: `pat_${pt.id}`,
      category: 'patrol',
      operatorName: pt.inspectorName || 'غير محدد',
      gate: pt.gate || pt.zone,
      dateKey: pt.dateKey,
      timeStr: pt.timeStr,
      sortKey: toMillis(pt.updatedAt || pt.createdAt, pt.dateKey, pt.timeStr),
      summaryAr: `جولة تفقد: ${pt.checkpoint}`,
      summaryEn: `Patrol: ${pt.checkpoint}`,
      detailAr: `${pt.zone}${pt.notes ? ` · ${pt.notes}` : ''}`,
      detailEn: `${pt.zone}${pt.notes ? ` · ${pt.notes}` : ''}`,
    });
  }

  for (const h of handovers) {
    const timeStr = h.status === 'ended' && h.endTime ? h.endTime : h.timeStr;
    const dateKey = h.status === 'ended' && h.endDateKey ? h.endDateKey : h.dateKey;
    entries.push({
      id: `hnd_${h.id}`,
      category: 'handover',
      operatorName: h.recordedByName || h.handedOverBy || 'غير محدد',
      gate: h.gate,
      dateKey,
      timeStr,
      sortKey: toMillis(h.updatedAt || h.createdAt, dateKey, timeStr),
      summaryAr: `أحوال البوابة: ${h.handedOverBy} → ${h.receivedBy}`,
      summaryEn: `Gate Handover: ${h.handedOverBy} → ${h.receivedBy}`,
      detailAr: h.statusDetails.slice(0, 90),
      detailEn: h.statusDetails.slice(0, 90),
    });
  }

  for (const c of gateCustodies) {
    const timeStr = c.status === 'handed_over' && c.deliveredTime ? c.deliveredTime : c.receivedTime;
    const dateKey = c.status === 'handed_over' && c.deliveredDateKey ? c.deliveredDateKey : c.dateKey;
    entries.push({
      id: `cst_${c.id}`,
      category: 'custody',
      operatorName: c.recordedByName || 'غير محدد',
      gate: c.gate,
      dateKey,
      timeStr,
      sortKey: toMillis(c.updatedAt || c.createdAt, dateKey, timeStr),
      summaryAr: `${c.status === 'handed_over' ? 'تسليم عهدة' : 'استلام عهدة'}: ${c.description}`,
      summaryEn: `${c.status === 'handed_over' ? 'Custody Delivered' : 'Custody Received'}: ${c.description}`,
      detailAr: c.status === 'handed_over' && c.deliveredTo ? `إلى: ${c.deliveredTo}` : c.fromPerson ? `من: ${c.fromPerson}` : '',
      detailEn: c.status === 'handed_over' && c.deliveredTo ? `To: ${c.deliveredTo}` : c.fromPerson ? `From: ${c.fromPerson}` : '',
    });
  }

  for (const inc of incidents) {
    entries.push({
      id: `inc_${inc.id}`,
      category: 'incident',
      operatorName: inc.recordedByName || 'غير محدد',
      gate: inc.zone,
      dateKey: inc.dateKey,
      timeStr: inc.timeStr,
      sortKey: toMillis(inc.updatedAt || inc.createdAt, inc.dateKey, inc.timeStr),
      summaryAr: `بلاغ: ${inc.title}`,
      summaryEn: `Incident: ${inc.title}`,
      detailAr: inc.status === 'resolved' ? 'تمت المعالجة' : inc.description.slice(0, 80),
      detailEn: inc.status === 'resolved' ? 'Resolved' : inc.description.slice(0, 80),
    });
  }

  for (const s of securityShifts) {
    const timeStr = s.status === 'completed' && s.endTime ? s.endTime : s.startTime;
    const dateKey = s.status === 'completed' && s.endDateKey ? s.endDateKey : s.dateKey;
    const unitAr = s.unit === 'police_service' ? 'خدمة الشرطة' : 'أمن الشركة';
    const unitEn = s.unit === 'police_service' ? 'Police Service' : 'Company Security';
    entries.push({
      id: `sec_${s.id}`,
      category: 'security_shift',
      operatorName: s.recordedByName || 'غير محدد',
      gate: s.postOrGate,
      dateKey,
      timeStr,
      sortKey: toMillis(s.updatedAt || s.createdAt, dateKey, timeStr),
      summaryAr: `${unitAr} (${s.status === 'completed' ? 'إنهاء خدمة' : 'بدء خدمة'}): ${s.personName}`,
      summaryEn: `${unitEn} (${s.status === 'completed' ? 'Shift End' : 'Shift Start'}): ${s.personName}`,
      detailAr: s.notes || s.shiftLabel,
      detailEn: s.notes || s.shiftLabel,
    });
  }

  for (const r of residentLogs) {
    const timeStr = r.status === 'returned' && r.returnTime ? r.returnTime : r.exitTime;
    const dateKey = r.status === 'returned' && r.returnDateKey ? r.returnDateKey : r.dateKey;
    entries.push({
      id: `res_${r.id}`,
      category: 'resident',
      operatorName: r.recordedByName || 'غير محدد',
      gate: r.buildingApt || 'شقق الإقامة',
      dateKey,
      timeStr,
      sortKey: toMillis(r.updatedAt || r.createdAt, dateKey, timeStr),
      summaryAr: `${r.status === 'returned' ? 'عودة مقيم' : r.movementType === 'travel' ? 'سفر مقيم' : 'خروج مقيم'}: ${r.residentName}`,
      summaryEn: `${r.status === 'returned' ? 'Resident Returned' : r.movementType === 'travel' ? 'Resident Travel' : 'Resident Exit'}: ${r.residentName}`,
      detailAr: r.destination || r.notes,
      detailEn: r.destination || r.notes,
    });
  }

  for (const rep of officialReports) {
    entries.push({
      id: `rep_${rep.id}`,
      category: 'report',
      operatorName: rep.recordedByName || rep.officerName || 'غير محدد',
      gate: 'بوابة العمال',
      dateKey: rep.dateKey,
      timeStr: rep.docTime || '00:00',
      sortKey: toMillis(rep.updatedAt || rep.createdAt, rep.dateKey, rep.docTime || '00:00'),
      summaryAr: `${OFFICIAL_REPORT_LABELS[rep.reportType]}${rep.docNumber ? ` #${rep.docNumber}` : ''}`,
      summaryEn: `Official Report${rep.docNumber ? ` #${rep.docNumber}` : ''}`,
      detailAr: [rep.partyPrimary, rep.detailPrimary].filter(Boolean).join(' · '),
      detailEn: [rep.partyPrimary, rep.detailPrimary].filter(Boolean).join(' · '),
    });
  }

  for (const stu of studentOverrides) {
    const dt = stu.updatedAt?.toDate?.();
    const dateKey = dt ? dt.toISOString().slice(0, 10) : '';
    const timeStr = dt
      ? dt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Cairo' })
      : '';
    entries.push({
      id: `stu_${stu.id}`,
      category: 'student',
      operatorName: stu.updatedByName || 'غير محدد',
      gate: stu.gate || 'البوابة الرئيسية',
      dateKey,
      timeStr,
      sortKey: toMillis(stu.updatedAt || stu.createdAt, dateKey, timeStr),
      summaryAr: `${stu.isCustom ? 'إضافة طالب' : 'تعديل بيانات طالب'}: ${stu.name}`,
      summaryEn: `${stu.isCustom ? 'Added Student' : 'Updated Student'}: ${stu.name}`,
      detailAr: stu.grade,
      detailEn: stu.grade,
    });
  }

  entries.sort((a, b) => b.sortKey - a.sortKey);
  return entries;
}
