import { useState } from 'react';
import { BellRing, CalendarClock, ChevronLeft, X } from 'lucide-react';
import { formatCountdownLabel, type EventReminderItem } from '../lib/defaultEvents';

interface UpcomingEventsBannerProps {
  reminders: EventReminderItem[];
  canOpenTab: boolean;
  onOpenEventsTab: () => void;
}

export function UpcomingEventsBanner({
  reminders,
  canOpenTab,
  onOpenEventsTab,
}: UpcomingEventsBannerProps) {
  const [dismissedKey, setDismissedKey] = useState<string>('');

  if (reminders.length === 0) return null;

  const signature = reminders.map((r) => `${r.event.id}:${r.daysUntil}:${r.ongoing}`).join('|');
  if (dismissedKey === signature) return null;

  const next = reminders[0];
  const isUrgent = next.ongoing || next.daysUntil <= 3;

  return (
    <div className="no-print max-w-7xl w-full mx-auto px-3 sm:px-4 pt-2">
      <div
        dir="rtl"
        className={`rounded-2xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shadow-lg ${
          isUrgent
            ? 'bg-amber-500/15 border-amber-500/45 text-amber-100'
            : 'bg-violet-500/12 border-violet-500/35 text-violet-100'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
              isUrgent
                ? 'bg-amber-500/20 border-amber-400/40 text-amber-300'
                : 'bg-violet-500/20 border-violet-400/40 text-violet-300'
            }`}
          >
            <BellRing className={`w-4 h-4 ${isUrgent ? 'animate-pulse' : ''}`} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm font-black">
              <span className="text-[11px] px-2 py-0.5 rounded-md bg-slate-950/60 border border-white/10">
                تذكير حفلة / إيفنت
              </span>
              <span className="truncate text-white">{next.event.title}</span>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-md font-extrabold ${
                  isUrgent
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-violet-400 text-slate-950'
                }`}
              >
                {formatCountdownLabel(next.daysUntil, next.ongoing)}
              </span>
              {reminders.length > 1 && (
                <span className="text-[11px] font-bold opacity-80">
                  (+{reminders.length - 1} فعاليات أخرى قادمة)
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] opacity-90 mt-0.5">
              <span className="inline-flex items-center gap-1 font-mono" dir="ltr">
                <CalendarClock className="w-3 h-3" />
                {next.event.startDate}
                {next.event.startTime ? ` • ${next.event.startTime}` : ''}
                {next.event.endTime ? `–${next.event.endTime}` : ''}
              </span>
              {next.event.location && <span>• المكان: {next.event.location}</span>}
              {next.event.audience && <span>• {next.event.audience}</span>}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {canOpenTab && (
            <button
              type="button"
              onClick={onOpenEventsTab}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer transition ${
                isUrgent
                  ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                  : 'bg-violet-400 hover:bg-violet-300 text-slate-950'
              }`}
            >
              <span>عرض التفاصيل</span>
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setDismissedKey(signature)}
            className="p-1.5 rounded-xl bg-slate-950/40 hover:bg-slate-950/70 text-slate-200 cursor-pointer"
            aria-label="إخفاء التذكير مؤقتاً"
            title="إخفاء التذكير مؤقتاً"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
