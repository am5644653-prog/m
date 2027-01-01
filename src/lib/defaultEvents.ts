import { ORG_ID, type SchoolEvent } from '../types';

export const WORKERS_PARTY_POSTER_URL = '/assets/aistudio/1791110375343_872b53bd.jpg';

/**
 * Default school events & parties schedule supplied by Schutz Security Control Room.
 * Bundled locally to avoid mount-time Firestore writes; edits, cancellations, or deletions
 * are saved as Firestore overrides in `school_events/{id}` using the same deterministic IDs.
 */
export const DEFAULT_SCHOOL_EVENTS: SchoolEvent[] = [
  {
    id: 'evt_open_house_20260902',
    orgId: ORG_ID,
    title: 'Open House',
    dayLabel: 'الاربعاء',
    startDate: '2026-09-02',
    endDate: '',
    startTime: '12:00',
    endTime: '18:00',
    audience: 'جميع المراحل',
    location: '',
    driveLinks: [],
    posterUrl: '',
    notes: '',
    status: 'scheduled',
    reminderDaysBefore: 30,
    isDeleted: false,
    recordedByUid: 'system',
    recordedByName: 'جدول المدرسة المعتمد',
  },
  {
    id: 'evt_barbecue_20261001',
    orgId: ORG_ID,
    title: 'Barbecue',
    dayLabel: 'الخميس',
    startDate: '2026-10-01',
    endDate: '',
    startTime: '15:00',
    endTime: '18:00',
    audience: 'مدرسين + أولياء أمور + طلبه',
    location: '',
    driveLinks: [
      'https://drive.google.com/drive/folders/1mwgTEKiQELan3mDey-7foQQOgOJDZMCx?usp=drive_link',
    ],
    posterUrl: '',
    notes: 'ممنوع دخول الطلبه أقل من Gr8 بدون ولي أمر',
    status: 'scheduled',
    reminderDaysBefore: 30,
    isDeleted: false,
    recordedByUid: 'system',
    recordedByName: 'جدول المدرسة المعتمد',
  },
  {
    id: 'evt_workers_party_20261008',
    orgId: ORG_ID,
    title: 'حفله العمال',
    dayLabel: 'الخميس',
    startDate: '2026-10-08',
    endDate: '',
    startTime: '15:00',
    endTime: '17:00',
    audience: 'السادة العاملين وأسرهم',
    location: 'المسرح',
    driveLinks: [],
    posterUrl: WORKERS_PARTY_POSTER_URL,
    notes:
      'حفله خاصه بالعمال لتوزيع هدايا العام الدراسي الجديد — بدعوة من مجموعة طلاب الانتراكت تحت إشراف إدارة المدرسة',
    status: 'scheduled',
    reminderDaysBefore: 30,
    isDeleted: false,
    recordedByUid: 'system',
    recordedByName: 'جدول المدرسة المعتمد',
  },
  {
    id: 'evt_open_house_20261013',
    orgId: ORG_ID,
    title: 'Open House',
    dayLabel: 'الثلاثاء',
    startDate: '2026-10-13',
    endDate: '',
    startTime: '08:00',
    endTime: '15:30',
    audience: 'جميع المراحل',
    location: '',
    driveLinks: [],
    posterUrl: '',
    notes: '',
    status: 'scheduled',
    reminderDaysBefore: 30,
    isDeleted: false,
    recordedByUid: 'system',
    recordedByName: 'جدول المدرسة المعتمد',
  },
  {
    id: 'evt_halloween_20261029',
    orgId: ORG_ID,
    title: 'حفله الهالويين',
    dayLabel: 'الخميس',
    startDate: '2026-10-29',
    endDate: '',
    startTime: '17:00',
    endTime: '20:00',
    audience: 'مدرسين + أولياء أمور + طلبه',
    location: '',
    driveLinks: [
      'https://drive.google.com/drive/folders/1eV_ccJDU7rGQha1rYz7GnrRFR8SfuaXS?usp=drive_link',
    ],
    posterUrl: '',
    notes: '',
    status: 'scheduled',
    reminderDaysBefore: 30,
    isDeleted: false,
    recordedByUid: 'system',
    recordedByName: 'جدول المدرسة المعتمد',
  },
  {
    id: 'evt_mun_20261119',
    orgId: ORG_ID,
    title: 'MUN',
    dayLabel: 'الخميس - الجمعه - السبت',
    startDate: '2026-11-19',
    endDate: '2026-11-21',
    startTime: '08:30',
    endTime: '17:30',
    audience: 'طلبه + طلبه خارجيين',
    location: '',
    driveLinks: [
      'https://drive.google.com/drive/folders/1ATkyJrGIfLtOph6ZsITLQHWhW907hp10?usp=drive_link',
    ],
    posterUrl: '',
    notes: '',
    status: 'scheduled',
    reminderDaysBefore: 30,
    isDeleted: false,
    recordedByUid: 'system',
    recordedByName: 'جدول المدرسة المعتمد',
  },
  {
    id: 'evt_thanksgiving_20261124',
    orgId: ORG_ID,
    title: 'Thanks Giving',
    dayLabel: 'الثلاثاء',
    startDate: '2026-11-24',
    endDate: '',
    startTime: '17:00',
    endTime: '19:00',
    audience: 'المقييمين',
    location: 'المسرح',
    driveLinks: [],
    posterUrl: '',
    notes: '',
    status: 'scheduled',
    reminderDaysBefore: 30,
    isDeleted: false,
    recordedByUid: 'system',
    recordedByName: 'جدول المدرسة المعتمد',
  },
  {
    id: 'evt_bookfair_20261128',
    orgId: ORG_ID,
    title: 'Bookfair',
    dayLabel: 'السبت إلى الخميس',
    startDate: '2026-11-28',
    endDate: '2026-12-03',
    startTime: '07:45',
    endTime: '16:00',
    audience: 'طلبه المدرسه + طلاب خارجيين',
    location: '',
    driveLinks: [
      'https://drive.google.com/drive/folders/1uo4dUFbNTWW7TcF0gXwmztmUycuotCiC?usp=drive_link',
      'https://drive.google.com/drive/folders/1ocCCb5L0eefa0r-SYwer6KKLGbVi-y2O?usp=drive_link',
    ],
    posterUrl: '',
    notes: '',
    status: 'scheduled',
    reminderDaysBefore: 30,
    isDeleted: false,
    recordedByUid: 'system',
    recordedByName: 'جدول المدرسة المعتمد',
  },
  {
    id: 'evt_greener_schutz_20261207',
    orgId: ORG_ID,
    title: 'GREENER SCHUTZ',
    dayLabel: 'الاثنين',
    startDate: '2026-12-07',
    endDate: '',
    startTime: '11:00',
    endTime: '12:15',
    audience: 'مبني الحضانه',
    location: 'مبني الحضانه',
    driveLinks: [
      'https://drive.google.com/drive/folders/13mMICAicda_i-AbQ5nySv9HZb9gz1uyX?usp=drive_link',
    ],
    posterUrl: '',
    notes: 'تبع مدام نيروز',
    status: 'scheduled',
    reminderDaysBefore: 30,
    isDeleted: false,
    recordedByUid: 'system',
    recordedByName: 'جدول المدرسة المعتمد',
  },
  {
    id: 'evt_gont_talant_20261210',
    orgId: ORG_ID,
    title: 'Gont Talant',
    dayLabel: 'الخميس',
    startDate: '2026-12-10',
    endDate: '',
    startTime: '18:00',
    endTime: '20:00',
    audience: 'طلبه + أولياء أمور',
    location: '',
    driveLinks: [],
    posterUrl: '',
    notes: 'لاغي',
    status: 'cancelled',
    reminderDaysBefore: 30,
    isDeleted: false,
    recordedByUid: 'system',
    recordedByName: 'جدول المدرسة المعتمد',
  },
  {
    id: 'evt_christmas_bazaar_20261212',
    orgId: ORG_ID,
    title: 'Christmas Bazaar',
    dayLabel: 'السبت',
    startDate: '2026-12-12',
    endDate: '',
    startTime: '12:00',
    endTime: '16:00',
    audience: 'مدرسين + أولياء أمور + طلبه',
    location: '',
    driveLinks: [
      'https://drive.google.com/drive/folders/1kl_IMljXa_8_Z6i6Z7mDy51jtXmvvn3B?usp=drive_link',
    ],
    posterUrl: '',
    notes: 'PTA',
    status: 'scheduled',
    reminderDaysBefore: 30,
    isDeleted: false,
    recordedByUid: 'system',
    recordedByName: 'جدول المدرسة المعتمد',
  },
  {
    id: 'evt_lamia_play_20261217',
    orgId: ORG_ID,
    title: 'مسرحيه لمياء عزيز',
    dayLabel: 'الخميس',
    startDate: '2026-12-17',
    endDate: '',
    startTime: '08:45',
    endTime: '09:30',
    audience: 'طلبه',
    location: 'المسرح',
    driveLinks: [
      'https://drive.google.com/drive/folders/1UfXC1aVpulrqUxAv12tOvPcW6pTnwz0J?usp=drive_link',
    ],
    posterUrl: '',
    notes: '',
    status: 'scheduled',
    reminderDaysBefore: 30,
    isDeleted: false,
    recordedByUid: 'system',
    recordedByName: 'جدول المدرسة المعتمد',
  },
  {
    id: 'evt_reshape_20261218',
    orgId: ORG_ID,
    title: 'ريشيب',
    dayLabel: 'الجمعه',
    startDate: '2026-12-18',
    endDate: '',
    startTime: '10:00',
    endTime: '17:00',
    audience: 'أشتركات من خارج المدرسه',
    location: '',
    driveLinks: [
      'https://drive.google.com/drive/folders/1FoAcXSwTuhcPFWlVpqATXUXUu7c8f_QD?usp=drive_link',
      'https://drive.google.com/drive/folders/1Xzy-ZhwxfVnq-yUsuxRXPrL4Erkag3Cc?usp=drive_link',
    ],
    posterUrl: '',
    notes: '',
    status: 'scheduled',
    reminderDaysBefore: 30,
    isDeleted: false,
    recordedByUid: 'system',
    recordedByName: 'جدول المدرسة المعتمد',
  },
  {
    id: 'evt_reshape_20261219',
    orgId: ORG_ID,
    title: 'ريشيب',
    dayLabel: 'السبت',
    startDate: '2026-12-19',
    endDate: '',
    startTime: '15:30',
    endTime: '21:00',
    audience: 'المنظمين فقط',
    location: '',
    driveLinks: [],
    posterUrl: '',
    notes: '',
    status: 'scheduled',
    reminderDaysBefore: 30,
    isDeleted: false,
    recordedByUid: 'system',
    recordedByName: 'جدول المدرسة المعتمد',
  },
];

export const DEFAULT_EVENT_IDS = new Set(DEFAULT_SCHOOL_EVENTS.map((e) => e.id));

const ARABIC_WEEKDAYS = [
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

function parseDateKeyUtc(dateKey: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!m) return NaN;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

export function getArabicWeekday(dateKey: string): string {
  const ms = parseDateKeyUtc(dateKey);
  if (!Number.isFinite(ms)) return '';
  return ARABIC_WEEKDAYS[new Date(ms).getUTCDay()] || '';
}

/**
 * Positive = days in the future, 0 = today, negative = days in the past.
 */
export function getDaysUntilDate(targetDateKey: string, todayDateKey: string): number {
  const targetMs = parseDateKeyUtc(targetDateKey);
  const todayMs = parseDateKeyUtc(todayDateKey);
  if (!Number.isFinite(targetMs) || !Number.isFinite(todayMs)) return NaN;
  return Math.round((targetMs - todayMs) / 86_400_000);
}

/**
 * Returns whether an event is currently ongoing (between startDate and endDate inclusive).
 */
export function isEventOngoingToday(event: SchoolEvent, todayKey: string): boolean {
  const end = event.endDate || event.startDate;
  return event.startDate <= todayKey && end >= todayKey;
}

/**
 * Returns whether an event has completely ended before todayKey.
 */
export function isEventPast(event: SchoolEvent, todayKey: string): boolean {
  const end = event.endDate || event.startDate;
  return end < todayKey;
}

export function formatEventDateRange(event: SchoolEvent): string {
  if (!event.endDate || event.endDate === event.startDate) {
    return event.startDate;
  }
  return `${event.startDate} → ${event.endDate}`;
}

export function formatCountdownLabel(daysUntil: number, ongoing: boolean): string {
  if (ongoing) return 'جارية اليوم';
  if (daysUntil === 0) return 'اليوم';
  if (daysUntil === 1) return 'غداً';
  if (daysUntil === 2) return 'بعد يومين';
  if (daysUntil > 2 && daysUntil <= 10) return `بعد ${daysUntil} أيام`;
  if (daysUntil > 10) return `بعد ${daysUntil} يوماً`;
  const past = Math.abs(daysUntil);
  if (past === 1) return 'أمس';
  if (past === 2) return 'منذ يومين';
  if (past <= 10) return `منذ ${past} أيام`;
  return `منذ ${past} يوماً`;
}

/**
 * Merges bundled default events with Firestore override/custom documents.
 * Entries marked `isDeleted: true` are hidden cleanly.
 */
export function mergeSchoolEvents(overrides: SchoolEvent[]): SchoolEvent[] {
  const map = new Map<string, SchoolEvent>();
  for (const def of DEFAULT_SCHOOL_EVENTS) {
    map.set(def.id, def);
  }
  for (const ov of overrides) {
    map.set(ov.id, ov);
  }
  return Array.from(map.values())
    .filter((e) => !e.isDeleted)
    .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.startTime.localeCompare(b.startTime));
}

export interface EventReminderItem {
  event: SchoolEvent;
  daysUntil: number;
  ongoing: boolean;
}

/**
 * Returns active scheduled events that are either ongoing today or inside their reminder window
 * (`daysUntil <= event.reminderDaysBefore`).
 */
export function getUpcomingReminders(
  events: SchoolEvent[],
  todayKey: string,
): EventReminderItem[] {
  return events
    .filter((e) => e.status === 'scheduled' && !e.isDeleted)
    .map((e) => {
      const daysUntil = getDaysUntilDate(e.startDate, todayKey);
      const ongoing = isEventOngoingToday(e, todayKey);
      return { event: e, daysUntil, ongoing };
    })
    .filter((item) => {
      if (item.ongoing) return true;
      if (!Number.isFinite(item.daysUntil) || item.daysUntil < 0) return false;
      const win = Number.isFinite(item.event.reminderDaysBefore)
        ? item.event.reminderDaysBefore
        : 30;
      return item.daysUntil <= win;
    })
    .sort((a, b) => {
      if (a.ongoing !== b.ongoing) return a.ongoing ? -1 : 1;
      return a.daysUntil - b.daysUntil;
    });
}
