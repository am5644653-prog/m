import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  Check,
  ChevronDown,
  ChevronUp,
  Info,
  Megaphone,
  Pin,
} from 'lucide-react';
import type { GateInstruction, StationId } from '../types';
import { INSTRUCTION_PRIORITY_LABELS, INSTRUCTION_TARGET_LABELS } from '../types';
import { useLang } from '../lib/i18n';

const ACK_STORAGE_KEY = 'schutz_acked_instruction_ids';

function loadAckedIds(): Set<string> {
  try {
    const raw = localStorage.getItem(ACK_STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.filter((x) => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function saveAckedIds(ids: Set<string>): void {
  try {
    localStorage.setItem(ACK_STORAGE_KEY, JSON.stringify(Array.from(ids).slice(-100)));
  } catch {
    // ignore storage errors
  }
}

interface GateInstructionsBannerProps {
  instructions: GateInstruction[];
  stationId: StationId;
  canManage: boolean;
  onOpenManager: () => void;
}

const PRIORITY_RANK = { urgent: 0, important: 1, info: 2 } as const;

export function GateInstructionsBanner({
  instructions,
  stationId,
  canManage,
  onOpenManager,
}: GateInstructionsBannerProps) {
  const { isEn, tr } = useLang();
  const [ackedIds, setAckedIds] = useState<Set<string>>(() => loadAckedIds());
  const [showAcked, setShowAcked] = useState(false);

  const matching = useMemo(() => {
    return instructions
      .filter((inst) => {
        if (!inst.active) return false;
        if (stationId === 'control_room') return true;
        return inst.targetGate === 'all' || inst.targetGate === stationId;
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        if (PRIORITY_RANK[a.priority] !== PRIORITY_RANK[b.priority]) {
          return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        }
        return `${b.dateKey} ${b.timeStr}`.localeCompare(`${a.dateKey} ${a.timeStr}`);
      });
  }, [instructions, stationId]);

  const unread = matching.filter((i) => !ackedIds.has(i.id));
  const readList = matching.filter((i) => ackedIds.has(i.id));

  const acknowledge = (id: string) => {
    setAckedIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      saveAckedIds(next);
      return next;
    });
  };

  if (matching.length === 0 && !canManage) return null;

  const listToRender = showAcked ? matching : unread;

  return (
    <div className="no-print max-w-7xl w-full mx-auto px-3 sm:px-4 pt-2.5 space-y-2">
      {/* Compact bar when all active instructions are acknowledged OR none active for manager */}
      {(listToRender.length === 0 || readList.length > 0 || canManage) && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {matching.length > 0 ? (
              <button
                type="button"
                onClick={() => setShowAcked((v) => !v)}
                className="px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-slate-200 font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Megaphone className="w-3.5 h-3.5 text-teal-400" />
                <span>
                  {tr(
                    `لوحة التعليمات الفورية (${matching.length})`,
                    `Instant Instructions (${matching.length})`,
                  )}
                </span>
                {readList.length > 0 && (
                  <span className="text-[10px] text-slate-400">
                    {showAcked
                      ? tr('· إخفاء المقروء', '· Hide read')
                      : tr(`· عرض ${readList.length} مقروء`, `· Show ${readList.length} read`)}
                  </span>
                )}
                {showAcked ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            ) : (
              canManage && (
                <span className="text-[11px] text-slate-400 inline-flex items-center gap-1.5">
                  <Megaphone className="w-3.5 h-3.5 text-teal-400/70" />
                  <span>{tr('لا توجد تعليمات نشطة على البوابات حالياً', 'No active gate instructions')}</span>
                </span>
              )
            )}
          </div>

          {canManage && (
            <button
              type="button"
              onClick={onOpenManager}
              className="px-3 py-1.5 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/35 text-teal-200 font-bold text-[11px] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Megaphone className="w-3.5 h-3.5" />
              <span>{tr('نشر / إدارة التعليمات', 'Broadcast Instructions')}</span>
            </button>
          )}
        </div>
      )}

      {/* Active Instruction Cards */}
      {listToRender.map((inst) => {
        const isAcked = ackedIds.has(inst.id);
        const isUrgent = inst.priority === 'urgent';
        const isImportant = inst.priority === 'important';
        const cardStyle = isUrgent
          ? 'bg-red-950/75 border-red-400/80 text-red-50'
          : isImportant
            ? 'bg-amber-950/60 border-amber-400/65 text-amber-50'
            : 'bg-sky-950/55 border-sky-400/50 text-sky-50';
        const iconStyle = isUrgent
          ? 'bg-red-500/25 text-red-300 border-red-400/40'
          : isImportant
            ? 'bg-amber-500/25 text-amber-300 border-amber-400/40'
            : 'bg-sky-500/25 text-sky-300 border-sky-400/40';
        const Icon = isUrgent ? BellRing : isImportant ? AlertTriangle : Info;

        return (
          <div
            key={inst.id}
            className={`rounded-2xl p-3.5 border flex flex-wrap items-start justify-between gap-3 ${cardStyle} ${
              isUrgent && !isAcked ? 'pulse-danger' : ''
            } ${isAcked ? 'opacity-75' : ''}`}
          >
            <div className="flex items-start gap-2.5 min-w-0 flex-1">
              <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${iconStyle}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-bold opacity-90">
                  <span>
                    {isEn
                      ? INSTRUCTION_PRIORITY_LABELS[inst.priority].en
                      : INSTRUCTION_PRIORITY_LABELS[inst.priority].ar}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {isEn
                      ? INSTRUCTION_TARGET_LABELS[inst.targetGate].en
                      : INSTRUCTION_TARGET_LABELS[inst.targetGate].ar}
                  </span>
                  {inst.pinned && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-0.5 text-amber-300">
                        <Pin className="w-3 h-3" />
                        {tr('مثبت', 'Pinned')}
                      </span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{inst.timeStr}</span>
                  <span aria-hidden="true">·</span>
                  <span>{inst.authorName}</span>
                </div>
                <h3 className="text-sm font-black text-white mt-0.5 leading-snug">{inst.title}</h3>
                <p className="text-xs text-slate-100/95 mt-1 leading-relaxed whitespace-pre-line">
                  {inst.message}
                </p>
              </div>
            </div>

            {!isAcked && stationId !== 'control_room' && (
              <button
                type="button"
                onClick={() => acknowledge(inst.id)}
                className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{tr('تم الاطلاع', 'Got it')}</span>
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
