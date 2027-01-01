const CAIRO_TZ = 'Africa/Cairo';

export function getCairoParts(date: Date = new Date()): {
  year: string;
  month: string;
  day: string;
  hour: string;
  minute: string;
  second: string;
  dateKey: string;
  monthKey: string;
  timeStr: string;
  clockStr: string;
  displayDateAr: string;
} {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: CAIRO_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const pick = (type: string) => parts.find((p) => p.type === type)?.value || '00';

  const year = pick('year');
  const month = pick('month');
  const day = pick('day');
  const rawHour = pick('hour');
  const hour = rawHour === '24' ? '00' : rawHour;
  const minute = pick('minute');
  const second = pick('second');

  const displayDateAr = new Intl.DateTimeFormat('ar-EG', {
    timeZone: CAIRO_TZ,
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);

  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    dateKey: `${year}-${month}-${day}`,
    monthKey: `${year}-${month}`,
    timeStr: `${hour}:${minute}`,
    clockStr: `${hour}:${minute}:${second}`,
    displayDateAr,
  };
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function computeLateMinutes(checkInTime: string, threshold: string): number {
  let diff = timeToMinutes(checkInTime) - timeToMinutes(threshold);
  if (diff < -720) diff += 1440;
  return diff > 0 ? diff : 0;
}

export function computeEarlyMinutes(checkInTime: string, threshold: string): number {
  let diff = timeToMinutes(threshold) - timeToMinutes(checkInTime);
  if (diff < -720) diff += 1440;
  return diff > 0 ? diff : 0;
}

/** Extracts the first valid 24-hour HH:MM start time from a shift label like "الوردية الصباحية (07:00 - 15:00)" or "07:30". */
export function extractShiftStartTime(shift?: string): string | null {
  if (!shift) return null;
  const match = shift.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (!match) return null;
  return `${match[1].padStart(2, '0')}:${match[2]}`;
}

export function computeDurationHours(
  dateKey: string,
  entryTime: string,
  nowParts: { dateKey: string; timeStr: string },
  exitTime?: string,
  endDateKey?: string,
): number {
  const hasExplicitExit = Boolean(exitTime && exitTime.length === 5);
  const resolvedEndTime = hasExplicitExit ? (exitTime as string) : nowParts.timeStr;
  const resolvedEndDate = hasExplicitExit ? (endDateKey && endDateKey.length === 10 ? endDateKey : dateKey) : nowParts.dateKey;

  if (dateKey === resolvedEndDate) {
    const diff = timeToMinutes(resolvedEndTime) - timeToMinutes(entryTime);
    return diff > 0 ? diff / 60 : 0;
  }

  const startDate = new Date(`${dateKey}T${entryTime}:00`);
  const endDate = new Date(`${resolvedEndDate}T${resolvedEndTime}:00`);
  const diffMs = endDate.getTime() - startDate.getTime();
  return diffMs > 0 ? diffMs / (1000 * 60 * 60) : 0;
}

export function formatDurationAr(hoursFloat: number): string {
  const totalMins = Math.max(0, Math.round(hoursFloat * 60));
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h === 0) return `${m} د`;
  if (m === 0) return `${h} س`;
  return `${h} س ${m} د`;
}

export function formatMonthAr(monthKey: string): string {
  const [y, m] = monthKey.split('-').map((n) => parseInt(n, 10));
  if (!y || !m) return monthKey;
  const d = new Date(Date.UTC(y, m - 1, 15));
  return new Intl.DateTimeFormat('ar-EG', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d);
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const sanitized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${sanitized.replace(/"/g, '""')}"`;
}

export function downloadCsv(filename: string, headers: string[], rows: Array<Array<unknown>>): void {
  const bom = '\uFEFF';
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob([bom + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
