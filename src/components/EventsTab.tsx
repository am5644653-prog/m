import { useMemo, useState } from 'react';
import {
  BellRing,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  FolderOpen,
  Image as ImageIcon,
  MapPin,
  PartyPopper,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  EVENT_STATUS_LABELS,
  type SchoolEvent,
  type SchoolEventStatus,
} from '../types';
import {
  formatCountdownLabel,
  formatEventDateRange,
  getArabicWeekday,
  getDaysUntilDate,
  getUpcomingReminders,
  isEventOngoingToday,
  isEventPast,
} from '../lib/defaultEvents';
import { matchesSmartQuery, normalizeSearchText, tokenizeQuery } from '../lib/smartCloudSearch';

export interface SchoolEventPayload {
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
}

interface EventsTabProps {
  events: SchoolEvent[];
  todayKey: string;
  isAdmin: boolean;
  canEdit: boolean;
  schoolNameAr: string;
  schoolNameEn: string;
  operatorName: string;
  onSaveEvent: (id: string | null, payload: SchoolEventPayload) => Promise<void>;
  onQuickStatus: (event: SchoolEvent, status: SchoolEventStatus) => Promise<void>;
  onDeleteEvent: (event: SchoolEvent) => Promise<void>;
}

type FilterMode = 'all' | 'upcoming' | 'reminders' | 'past' | 'cancelled';

const REMINDER_PRESETS = [
  { days: 0, label: 'نفس اليوم' },
  { days: 3, label: 'قبل 3 أيام' },
  { days: 7, label: 'قبل أسبوع' },
  { days: 14, label: 'قبل أسبوعين' },
  { days: 30, label: 'قبل شهر (30)' },
  { days: 60, label: 'قبل شهرين' },
];

const STATUS_BADGE_CLASSES: Record<SchoolEventStatus, string> = {
  scheduled: 'bg-teal-500/15 text-teal-200 border-teal-500/35',
  completed: 'bg-emerald-500/15 text-emerald-200 border-emerald-500/35',
  cancelled: 'bg-rose-500/20 text-rose-200 border-rose-500/40',
};

function isSafeLink(raw: string): boolean {
  const s = (raw || '').trim();
  if (!s) return false;
  if (s.startsWith('/assets/')) return true;
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function EventsTab({
  events,
  todayKey,
  isAdmin,
  canEdit,
  schoolNameAr,
  schoolNameEn,
  operatorName,
  onSaveEvent,
  onQuickStatus,
  onDeleteEvent,
}: EventsTabProps) {
  const hasUpcoming = useMemo(
    () =>
      events.some(
        (e) =>
          e.status === 'scheduled' &&
          (isEventOngoingToday(e, todayKey) || getDaysUntilDate(e.startDate, todayKey) >= 0),
      ),
    [events, todayKey],
  );

  const [filterMode, setFilterMode] = useState<FilterMode>(() => (hasUpcoming ? 'upcoming' : 'all'));
  const [searchQuery, setSearchQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [previewPoster, setPreviewPoster] = useState<{ url: string; title: string } | null>(null);
  const [printOpen, setPrintOpen] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [dayLabel, setDayLabel] = useState('');
  const [startDate, setStartDate] = useState(todayKey);
  const [endDate, setEndDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('14:00');
  const [audience, setAudience] = useState('');
  const [location, setLocation] = useState('');
  const [driveLinksText, setDriveLinksText] = useState('');
  const [posterUrl, setPosterUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<SchoolEventStatus>('scheduled');
  const [reminderDaysBefore, setReminderDaysBefore] = useState<number>(30);
  const [formError, setFormError] = useState('');

  const reminders = useMemo(() => getUpcomingReminders(events, todayKey), [events, todayKey]);
  const reminderIdSet = useMemo(() => new Set(reminders.map((r) => r.event.id)), [reminders]);

  const counts = useMemo(() => {
    let upcoming = 0;
    let past = 0;
    let cancelled = 0;
    for (const e of events) {
      if (e.status === 'cancelled') {
        cancelled += 1;
      } else if (isEventOngoingToday(e, todayKey) || getDaysUntilDate(e.startDate, todayKey) >= 0) {
        upcoming += 1;
      } else {
        past += 1;
      }
    }
    return { total: events.length, upcoming, reminders: reminders.length, past, cancelled };
  }, [events, todayKey, reminders.length]);

  const filteredEvents = useMemo(() => {
    const tokens = tokenizeQuery(searchQuery);
    return events.filter((e) => {
      if (filterMode === 'upcoming') {
        if (e.status === 'cancelled') return false;
        if (!isEventOngoingToday(e, todayKey) && getDaysUntilDate(e.startDate, todayKey) < 0) {
          return false;
        }
      } else if (filterMode === 'reminders') {
        if (!reminderIdSet.has(e.id)) return false;
      } else if (filterMode === 'past') {
        if (e.status === 'cancelled') return false;
        if (!isEventPast(e, todayKey)) return false;
      } else if (filterMode === 'cancelled') {
        if (e.status !== 'cancelled') return false;
      }
      if (tokens.length === 0) return true;
      const blob = normalizeSearchText(
        [
          e.title,
          e.dayLabel,
          e.startDate,
          e.endDate,
          e.startTime,
          e.endTime,
          e.audience,
          e.location,
          e.notes,
          EVENT_STATUS_LABELS[e.status],
        ].join(' '),
      );
      return matchesSmartQuery(blob, tokens);
    });
  }, [events, filterMode, searchQuery, todayKey, reminderIdSet]);

  const openCreateForm = () => {
    setEditingId(null);
    setTitle('');
    // Default to 1 month from today so the user sees how reminders work immediately
    const dt = new Date(`${todayKey}T12:00:00Z`);
    dt.setUTCMonth(dt.getUTCMonth() + 1);
    const nextMonth = Number.isFinite(dt.getTime()) ? dt.toISOString().slice(0, 10) : todayKey;
    setStartDate(nextMonth);
    setEndDate('');
    setDayLabel(getArabicWeekday(nextMonth));
    setStartTime('10:00');
    setEndTime('14:00');
    setAudience('');
    setLocation('');
    setDriveLinksText('');
    setPosterUrl('');
    setNotes('');
    setStatus('scheduled');
    setReminderDaysBefore(30);
    setFormError('');
    setFormOpen(true);
  };

  const openEditForm = (event: SchoolEvent) => {
    setEditingId(event.id);
    setTitle(event.title);
    setDayLabel(event.dayLabel);
    setStartDate(event.startDate);
    setEndDate(event.endDate || '');
    setStartTime(event.startTime || '');
    setEndTime(event.endTime || '');
    setAudience(event.audience || '');
    setLocation(event.location || '');
    setDriveLinksText((event.driveLinks || []).join('\n'));
    setPosterUrl(event.posterUrl || '');
    setNotes(event.notes || '');
    setStatus(event.status);
    setReminderDaysBefore(
      Number.isFinite(event.reminderDaysBefore) ? event.reminderDaysBefore : 30,
    );
    setFormError('');
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setFormError('من فضلك أدخل اسم الحفلة أو الإيفنت.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      setFormError('من فضلك اختر تاريخ بدء صحيح.');
      return;
    }
    if (endDate && !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
      setFormError('تاريخ الانتهاء غير صحيح.');
      return;
    }
    if (endDate && endDate < startDate) {
      setFormError('تاريخ الانتهاء يجب أن يكون بعد أو يساوي تاريخ البدء.');
      return;
    }

    const driveLinks = driveLinksText
      .split(/\s+|\n+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && isSafeLink(s))
      .slice(0, 5);

    const safePoster = posterUrl.trim();
    if (safePoster && !isSafeLink(safePoster)) {
      setFormError('رابط صورة الإعلان غير صالح (استخدم رابط https:// أو اتركه فارغاً).');
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      await onSaveEvent(editingId, {
        title: cleanTitle,
        dayLabel: dayLabel.trim() || getArabicWeekday(startDate),
        startDate,
        endDate: endDate.trim(),
        startTime: startTime.trim(),
        endTime: endTime.trim(),
        audience: audience.trim(),
        location: location.trim(),
        driveLinks,
        posterUrl: safePoster,
        notes: notes.trim(),
        status,
        reminderDaysBefore: Math.max(0, Math.min(365, Math.round(reminderDaysBefore || 0))),
      });
      setFormOpen(false);
      // If user added a future event, show upcoming filter so they see the countdown right away
      if (!editingId && getDaysUntilDate(startDate, todayKey) >= 0) {
        setFilterMode('upcoming');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4" dir="rtl">
      {/* Header & Primary Actions */}
      <div className="glass-panel rounded-3xl p-4 sm:p-5 border border-violet-500/30 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-violet-500/15 border border-violet-500/35 flex items-center justify-center shrink-0">
            <PartyPopper className="w-6 h-6 text-violet-300" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-white">الحفلات والإيفنتات</h1>
            <p className="text-xs text-slate-400 mt-0.5">
              جدول فعاليات المدرسة مع تذكير تلقائي قبل الموعد (افتراضياً قبل شهر) وروابط Google Drive
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPrintOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4 text-teal-300" />
            <span>طباعة الجدول (A4)</span>
          </button>
          <button
            type="button"
            onClick={openCreateForm}
            className="px-4 py-2 rounded-xl bg-violet-500 hover:bg-violet-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shadow-lg shadow-violet-500/20"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة حفلة / إيفنت</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="glass-panel rounded-2xl p-3 border border-slate-800">
          <div className="text-[11px] font-bold text-slate-400">إجمالي الفعاليات</div>
          <div className="text-2xl font-black text-white mt-0.5 font-mono">{counts.total}</div>
        </div>
        <div className="glass-panel rounded-2xl p-3 border border-amber-500/30 bg-amber-500/5">
          <div className="text-[11px] font-bold text-amber-300 inline-flex items-center gap-1">
            <BellRing className="w-3.5 h-3.5" />
            <span>تذكيرات نشطة الآن</span>
          </div>
          <div className="text-2xl font-black text-amber-200 mt-0.5 font-mono">{counts.reminders}</div>
        </div>
        <div className="glass-panel rounded-2xl p-3 border border-teal-500/30 bg-teal-500/5">
          <div className="text-[11px] font-bold text-teal-300">القادمة</div>
          <div className="text-2xl font-black text-teal-200 mt-0.5 font-mono">{counts.upcoming}</div>
        </div>
        <div className="glass-panel rounded-2xl p-3 border border-rose-500/25 bg-rose-500/5">
          <div className="text-[11px] font-bold text-rose-300">ملغاة / سابقة</div>
          <div className="text-2xl font-black text-slate-200 mt-0.5 font-mono">
            {counts.cancelled} <span className="text-sm text-slate-400">/ {counts.past}</span>
          </div>
        </div>
      </div>

      {/* Active Reminders Spotlight */}
      {reminders.length > 0 && (
        <div className="rounded-3xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-black text-amber-200">
            <BellRing className="w-4 h-4 text-amber-300 animate-pulse" />
            <span>تذكيرات قادمة ضمن فترة التنبيه ({reminders.length})</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {reminders.map(({ event, daysUntil, ongoing }) => (
              <div
                key={`rem_${event.id}`}
                className="rounded-2xl bg-slate-950/75 border border-amber-500/30 p-3 flex items-start justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-black text-white">{event.title}</span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-amber-400 text-slate-950">
                      {formatCountdownLabel(daysUntil, ongoing)}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-300 flex flex-wrap gap-x-2.5 gap-y-0.5">
                    <span className="font-mono" dir="ltr">
                      {formatEventDateRange(event)}
                    </span>
                    {event.startTime && (
                      <span className="font-mono" dir="ltr">
                        {event.startTime}
                        {event.endTime ? `–${event.endTime}` : ''}
                      </span>
                    )}
                    {event.location && <span>• {event.location}</span>}
                  </div>
                  {event.notes && (
                    <p className="text-[11px] text-amber-200/90 leading-snug">{event.notes}</p>
                  )}
                </div>
                {event.posterUrl && isSafeLink(event.posterUrl) && (
                  <button
                    type="button"
                    onClick={() => setPreviewPoster({ url: event.posterUrl, title: event.title })}
                    className="shrink-0 w-12 h-12 rounded-xl overflow-hidden border border-slate-700 cursor-pointer"
                    title="عرض صورة الإعلان"
                  >
                    <img
                      src={event.posterUrl}
                      alt={event.title}
                      className="w-full h-full object-cover"
                    />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters & Search */}
      <div className="glass-panel rounded-2xl p-3 border border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `الكل (${counts.total})` },
              { id: 'upcoming', label: `القادمة (${counts.upcoming})` },
              { id: 'reminders', label: `التذكيرات (${counts.reminders})` },
              { id: 'past', label: `السابقة (${counts.past})` },
              { id: 'cancelled', label: `الملغاة (${counts.cancelled})` },
            ] as Array<{ id: FilterMode; label: string }>
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterMode(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                filterMode === f.id
                  ? 'bg-violet-500 text-slate-950'
                  : 'bg-slate-900/70 text-slate-300 hover:bg-slate-800 border border-slate-800'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث باسم الحفلة، التاريخ، الجمهور..."
            className="w-full bg-slate-950 border border-slate-700 focus:border-violet-400 rounded-xl pr-9 pl-3 py-1.5 text-xs text-white outline-none"
          />
        </div>
      </div>

      {/* Events List */}
      {filteredEvents.length === 0 ? (
        <div className="glass-panel rounded-3xl p-8 border border-slate-800 text-center space-y-2">
          <Calendar className="w-10 h-10 text-slate-600 mx-auto" />
          <p className="text-sm font-bold text-slate-300">لا توجد فعاليات مطابقة لهذا التصنيف حالياً</p>
          <p className="text-xs text-slate-500">
            يمكنك عرض «الكل» لمراجعة الـ 14 حفلة المسجّلة أو الضغط على «إضافة حفلة / إيفنت» لجدولة موعد قادم.
          </p>
          {filterMode !== 'all' && (
            <button
              type="button"
              onClick={() => {
                setFilterMode('all');
                setSearchQuery('');
              }}
              className="mt-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white cursor-pointer"
            >
              عرض كل الفعاليات ({counts.total})
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredEvents.map((event) => {
            const daysUntil = getDaysUntilDate(event.startDate, todayKey);
            const ongoing = isEventOngoingToday(event, todayKey);
            const inReminder = reminderIdSet.has(event.id);
            const safeDriveLinks = (event.driveLinks || []).filter(isSafeLink);
            const hasPoster = Boolean(event.posterUrl && isSafeLink(event.posterUrl));

            return (
              <div
                key={event.id}
                className={`glass-panel rounded-3xl p-4 border transition flex flex-col justify-between gap-3 ${
                  event.status === 'cancelled'
                    ? 'border-rose-500/30 bg-rose-950/15 opacity-85'
                    : inReminder
                      ? 'border-amber-500/45 bg-amber-500/5'
                      : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3
                        className={`text-base font-black ${
                          event.status === 'cancelled' ? 'line-through text-rose-200' : 'text-white'
                        }`}
                      >
                        {event.title}
                      </h3>
                      <span
                        className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border ${STATUS_BADGE_CLASSES[event.status]}`}
                      >
                        {EVENT_STATUS_LABELS[event.status]}
                      </span>
                      {event.status === 'scheduled' && Number.isFinite(daysUntil) && (
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${
                            ongoing || (daysUntil >= 0 && daysUntil <= 3)
                              ? 'bg-amber-400 text-slate-950'
                              : inReminder
                                ? 'bg-violet-400 text-slate-950'
                                : daysUntil > 0
                                  ? 'bg-sky-500/15 text-sky-200 border border-sky-500/30'
                                  : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {formatCountdownLabel(daysUntil, ongoing)}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-300">
                      <div className="inline-flex items-center gap-1.5">
                        <CalendarDays className="w-3.5 h-3.5 text-violet-300 shrink-0" />
                        <span>{event.dayLabel || getArabicWeekday(event.startDate)}</span>
                        <span className="font-mono text-slate-100" dir="ltr">
                          {formatEventDateRange(event)}
                        </span>
                      </div>
                      {(event.startTime || event.endTime) && (
                        <div className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-teal-300 shrink-0" />
                          <span className="font-mono text-slate-100" dir="ltr">
                            {event.startTime || '--:--'}
                            {event.endTime ? ` → ${event.endTime}` : ''}
                          </span>
                        </div>
                      )}
                      {event.audience && (
                        <div className="inline-flex items-center gap-1.5 sm:col-span-2">
                          <Users className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                          <span>{event.audience}</span>
                        </div>
                      )}
                      {event.location && (
                        <div className="inline-flex items-center gap-1.5 sm:col-span-2">
                          <MapPin className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                          <span>{event.location}</span>
                        </div>
                      )}
                    </div>

                    <div className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                      <BellRing className="w-3 h-3 text-amber-300" />
                      <span>
                        التذكير:{' '}
                        {event.reminderDaysBefore === 0
                          ? 'في نفس اليوم'
                          : `قبل ${event.reminderDaysBefore} يوم`}
                      </span>
                    </div>

                    {event.notes && (
                      <div className="rounded-xl bg-slate-950/75 border border-slate-800 px-3 py-2 text-xs text-amber-100/90 leading-relaxed">
                        {event.notes}
                      </div>
                    )}
                  </div>

                  {hasPoster && (
                    <button
                      type="button"
                      onClick={() => setPreviewPoster({ url: event.posterUrl, title: event.title })}
                      className="shrink-0 group relative w-20 h-28 rounded-2xl overflow-hidden border border-slate-700 hover:border-violet-400 transition cursor-pointer bg-slate-950"
                      title="عرض صورة الإعلان بالحجم الكامل"
                    >
                      <img
                        src={event.posterUrl}
                        alt={event.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition"
                      />
                      <span className="absolute inset-x-0 bottom-0 bg-slate-950/80 text-[10px] font-bold text-white py-0.5 text-center inline-flex items-center justify-center gap-0.5">
                        <ImageIcon className="w-2.5 h-2.5" />
                        <span>الإعلان</span>
                      </span>
                    </button>
                  )}
                </div>

                {/* Links & Actions Footer */}
                <div className="pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {safeDriveLinks.map((url, idx) => (
                      <a
                        key={`${event.id}_drv_${idx}`}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 border border-sky-500/30 text-[11px] font-bold inline-flex items-center gap-1"
                      >
                        <FolderOpen className="w-3 h-3" />
                        <span>
                          {safeDriveLinks.length > 1 ? `مجلد Drive ${idx + 1}` : 'مجلد Drive'}
                        </span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    ))}
                  </div>

                  {canEdit && (
                    <div className="flex items-center gap-1">
                      {event.status === 'scheduled' && (
                        <>
                          <button
                            type="button"
                            onClick={() => void onQuickStatus(event, 'completed')}
                            className="p-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 cursor-pointer"
                            title="تعيين كمنتهية"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void onQuickStatus(event, 'cancelled')}
                            className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 cursor-pointer"
                            title="إلغاء الحفلة"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                      {event.status !== 'scheduled' && (
                        <button
                          type="button"
                          onClick={() => void onQuickStatus(event, 'scheduled')}
                          className="p-1.5 rounded-lg bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 cursor-pointer"
                          title="إعادة للجدولة"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditForm(event)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                        title="تعديل"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => void onDeleteEvent(event)}
                          className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 cursor-pointer"
                          title="حذف"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      {formOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
          onClick={() => setFormOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            dir="rtl"
            className="glass-panel rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-5 border border-violet-500/35 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-base font-black text-white flex items-center gap-2">
                <PartyPopper className="w-5 h-5 text-violet-300" />
                <span>{editingId ? 'تعديل حفلة / إيفنت' : 'إضافة حفلة أو إيفنت جديد'}</span>
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="rounded-xl bg-red-500/15 border border-red-500/35 px-3 py-2 text-xs font-bold text-red-200">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  اسم الحفلة / الإيفنت *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: Open House أو حفل التخرج..."
                  className="w-full bg-slate-950 border border-slate-700 focus:border-violet-400 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">تاريخ البدء *</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    const val = e.target.value;
                    setStartDate(val);
                    if (!dayLabel || Object.values(['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']).includes(dayLabel)) {
                      setDayLabel(getArabicWeekday(val));
                    }
                  }}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-violet-400 rounded-xl px-3 py-2 text-sm text-white font-mono outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  تاريخ الانتهاء (اختياري)
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-violet-400 rounded-xl px-3 py-2 text-sm text-white font-mono outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">اليوم</label>
                <input
                  type="text"
                  value={dayLabel}
                  onChange={(e) => setDayLabel(e.target.value)}
                  placeholder="مثال: الخميس أو الخميس - السبت"
                  className="w-full bg-slate-950 border border-slate-700 focus:border-violet-400 rounded-xl px-3 py-2 text-sm text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">الحالة</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as SchoolEventStatus)}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-violet-400 rounded-xl px-3 py-2 text-sm text-white outline-none"
                >
                  <option value="scheduled">مجدولة</option>
                  <option value="completed">منتهية / تمت</option>
                  <option value="cancelled">ملغاة</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">من الساعة</label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-violet-400 rounded-xl px-3 py-2 text-sm text-white font-mono outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">إلى الساعة</label>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-violet-400 rounded-xl px-3 py-2 text-sm text-white font-mono outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  الفئة / الجمهور
                </label>
                <input
                  type="text"
                  value={audience}
                  onChange={(e) => setAudience(e.target.value)}
                  placeholder="مدرسين + أولياء أمور + طلبة..."
                  className="w-full bg-slate-950 border border-slate-700 focus:border-violet-400 rounded-xl px-3 py-2 text-sm text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">المكان</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="المسرح، مبنى الحضانة، الملعب..."
                  className="w-full bg-slate-950 border border-slate-700 focus:border-violet-400 rounded-xl px-3 py-2 text-sm text-white outline-none"
                />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="block text-xs font-bold text-amber-200 flex items-center gap-1.5">
                  <BellRing className="w-3.5 h-3.5" />
                  <span>التذكير قبل الموعد بـ (عدد الأيام)</span>
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {REMINDER_PRESETS.map((p) => (
                    <button
                      key={p.days}
                      type="button"
                      onClick={() => setReminderDaysBefore(p.days)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                        reminderDaysBefore === p.days
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={0}
                    max={365}
                    value={reminderDaysBefore}
                    onChange={(e) => setReminderDaysBefore(Number(e.target.value) || 0)}
                    className="w-20 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-lg px-2 py-1 text-xs text-white font-mono outline-none"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  روابط Google Drive (رابط في كل سطر — حتى 5 روابط)
                </label>
                <textarea
                  rows={2}
                  dir="ltr"
                  value={driveLinksText}
                  onChange={(e) => setDriveLinksText(e.target.value)}
                  placeholder="https://drive.google.com/drive/folders/..."
                  className="w-full bg-slate-950 border border-slate-700 focus:border-violet-400 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  رابط صورة الإعلان / البوستر (اختياري)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={posterUrl}
                  onChange={(e) => setPosterUrl(e.target.value)}
                  placeholder="https://... أو /assets/..."
                  className="w-full bg-slate-950 border border-slate-700 focus:border-violet-400 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  ملاحظات أمنية / تعليمات الدخول
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="مثال: ممنوع دخول الطلبة أقل من Gr8 بدون ولي أمر..."
                  className="w-full bg-slate-950 border border-slate-700 focus:border-violet-400 rounded-xl px-3 py-2 text-sm text-white outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-violet-500 hover:bg-violet-400 disabled:opacity-60 text-slate-950 text-xs font-black cursor-pointer"
              >
                {saving ? 'جاري الحفظ...' : editingId ? 'حفظ التعديلات' : 'حفظ الحفلة والتذكير'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Poster Lightbox */}
      {previewPoster && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-sm p-4"
          onClick={() => setPreviewPoster(null)}
        >
          <div
            className="max-w-2xl w-full max-h-[90vh] flex flex-col gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between text-white">
              <span className="font-black text-sm">{previewPoster.title}</span>
              <button
                type="button"
                onClick={() => setPreviewPoster(null)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewPoster.url}
              alt={previewPoster.title}
              className="w-full max-h-[82vh] object-contain rounded-2xl border border-slate-700 bg-slate-900"
            />
          </div>
        </div>
      )}

      {/* Iframe-Safe A4 Print Preview */}
      {printOpen && (
        <div
          id="print-sheet-wrapper"
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm overflow-y-auto p-4"
          onClick={() => setPrintOpen(false)}
        >
          <div className="max-w-4xl mx-auto space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="no-print flex items-center justify-between gap-2 bg-slate-900 border border-slate-700 rounded-2xl px-4 py-2.5">
              <span className="text-xs font-bold text-slate-200">
                معاينة طباعة جدول الحفلات والإيفنتات ({filteredEvents.length} فعالية)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-1.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>طباعة</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPrintOpen(false)}
                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              id="a4-document"
              dir="rtl"
              className="bg-white text-slate-900 rounded-2xl p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3">
                <div>
                  <h2 className="text-xl font-black">{schoolNameAr}</h2>
                  <p className="text-xs text-slate-600">{schoolNameEn} — جدول الحفلات والإيفنتات</p>
                </div>
                <div className="text-left text-xs text-slate-600 font-mono">
                  <div>تاريخ الطباعة: {todayKey}</div>
                  <div>المسؤول: {operatorName}</div>
                </div>
              </div>

              <table className="w-full text-xs border-collapse border border-slate-300">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-300 px-2 py-1.5 text-right">#</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-right">الفعالية</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-right">اليوم</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-right">التاريخ</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-right">الوقت</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-right">الجمهور / المكان</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-right">الحالة</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-right">ملاحظات</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEvents.map((ev, idx) => (
                    <tr key={`pr_${ev.id}`}>
                      <td className="border border-slate-300 px-2 py-1.5 font-mono">{idx + 1}</td>
                      <td className="border border-slate-300 px-2 py-1.5 font-bold">{ev.title}</td>
                      <td className="border border-slate-300 px-2 py-1.5">{ev.dayLabel}</td>
                      <td className="border border-slate-300 px-2 py-1.5 font-mono" dir="ltr">
                        {formatEventDateRange(ev)}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 font-mono" dir="ltr">
                        {ev.startTime}
                        {ev.endTime ? `–${ev.endTime}` : ''}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5">
                        {[ev.audience, ev.location].filter(Boolean).join(' • ')}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5">
                        {EVENT_STATUS_LABELS[ev.status]}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5">{ev.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
