import { useState } from 'react';
import {
  Megaphone,
  Pause,
  Pin,
  PinOff,
  Play,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import type {
  GateInstruction,
  GateInstructionPriority,
  GateInstructionTarget,
} from '../types';
import { INSTRUCTION_PRIORITY_LABELS, INSTRUCTION_TARGET_LABELS } from '../types';
import { useLang } from '../lib/i18n';

interface GateInstructionsModalProps {
  open: boolean;
  instructions: GateInstruction[];
  isAdmin: boolean;
  onClose: () => void;
  onPublish: (payload: {
    title: string;
    message: string;
    priority: GateInstructionPriority;
    targetGate: GateInstructionTarget;
    pinned: boolean;
  }) => Promise<void>;
  onToggleActive: (inst: GateInstruction) => Promise<void>;
  onTogglePinned: (inst: GateInstruction) => Promise<void>;
  onDelete: (inst: GateInstruction) => void;
}

export function GateInstructionsModal({
  open,
  instructions,
  isAdmin,
  onClose,
  onPublish,
  onToggleActive,
  onTogglePinned,
  onDelete,
}: GateInstructionsModalProps) {
  const { isEn, tr } = useLang();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [priority, setPriority] = useState<GateInstructionPriority>('important');
  const [targetGate, setTargetGate] = useState<GateInstructionTarget>('all');
  const [pinned, setPinned] = useState(true);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2 || message.trim().length < 2) return;
    setSaving(true);
    try {
      await onPublish({
        title: title.trim(),
        message: message.trim(),
        priority,
        targetGate,
        pinned,
      });
      setTitle('');
      setMessage('');
      setPriority('important');
      setTargetGate('all');
      setPinned(true);
    } finally {
      setSaving(false);
    }
  };

  const sorted = [...instructions].sort((a, b) => {
    if (a.active !== b.active) return a.active ? -1 : 1;
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return `${b.dateKey} ${b.timeStr}`.localeCompare(`${a.dateKey} ${a.timeStr}`);
  });

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm overflow-y-auto p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-panel rounded-3xl max-w-2xl w-full mx-auto my-2 p-5 border border-teal-500/40 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-teal-500/20 border border-teal-500/35 text-teal-300 flex items-center justify-center shrink-0">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white">
                {tr('لوحة التعليمات الفورية للبوابات', 'Instant Gate Instructions Board')}
              </h2>
              <p className="text-xs text-slate-400">
                {tr(
                  'أي تعميم تنشره هنا يظهر فوراً على شاشات البوابات المحددة لحظياً',
                  'Any instruction you publish here appears immediately on target gate screens',
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label={tr('إغلاق', 'Close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Publish Form */}
        <form onSubmit={handleSubmit} className="space-y-3 p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <select
              value={targetGate}
              onChange={(e) => setTargetGate(e.target.value as GateInstructionTarget)}
              className="bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white font-bold outline-none"
            >
              {(Object.keys(INSTRUCTION_TARGET_LABELS) as GateInstructionTarget[]).map((k) => (
                <option key={k} value={k}>
                  {isEn ? INSTRUCTION_TARGET_LABELS[k].en : INSTRUCTION_TARGET_LABELS[k].ar}
                </option>
              ))}
            </select>

            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as GateInstructionPriority)}
              className="bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white font-bold outline-none"
            >
              {(Object.keys(INSTRUCTION_PRIORITY_LABELS) as GateInstructionPriority[]).map((k) => (
                <option key={k} value={k}>
                  {isEn ? INSTRUCTION_PRIORITY_LABELS[k].en : INSTRUCTION_PRIORITY_LABELS[k].ar}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            required
            minLength={2}
            maxLength={140}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={tr('عنوان التعليمات (مثال: منع دخول سيارات التوصيل اليوم) *', 'Instruction title *')}
            className="w-full bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2.5 text-xs font-bold text-white outline-none"
          />

          <textarea
            required
            minLength={2}
            maxLength={600}
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={tr('اكتب نص التعليمات والتوجيهات للحراس بوضوح...', 'Write clear instructions for guards...')}
            className="w-full bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none resize-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-slate-300 font-bold cursor-pointer select-none">
              <input
                type="checkbox"
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
                className="accent-teal-400 w-4 h-4 rounded"
              />
              <span>{tr('تثبيت أعلى اللوحة', 'Pin to top')}</span>
            </label>

            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-60 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{saving ? tr('جاري النشر...', 'Publishing...') : tr('نشر فوري على البوابات', 'Publish Immediately')}</span>
            </button>
          </div>
        </form>

        {/* Existing Instructions List */}
        <div className="space-y-2">
          <h3 className="text-xs font-extrabold text-slate-300">
            {tr(`التعليمات المسجلة (${sorted.length})`, `Published Instructions (${sorted.length})`)}
          </h3>
          {sorted.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-4">
              {tr('لم يتم نشر أي تعليمات بعد.', 'No instructions published yet.')}
            </p>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pe-1">
              {sorted.map((inst) => (
                <div
                  key={inst.id}
                  className={`rounded-2xl p-3 border text-xs space-y-1.5 ${
                    inst.active
                      ? inst.priority === 'urgent'
                        ? 'bg-red-950/35 border-red-500/40'
                        : inst.priority === 'important'
                          ? 'bg-amber-950/30 border-amber-500/35'
                          : 'bg-slate-900/70 border-slate-700'
                      : 'bg-slate-950/50 border-slate-800/70 opacity-60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="font-black text-white truncate">{inst.title}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {isEn
                          ? INSTRUCTION_PRIORITY_LABELS[inst.priority].en
                          : INSTRUCTION_PRIORITY_LABELS[inst.priority].ar}{' '}
                        ·{' '}
                        {isEn
                          ? INSTRUCTION_TARGET_LABELS[inst.targetGate].en
                          : INSTRUCTION_TARGET_LABELS[inst.targetGate].ar}{' '}
                        · {inst.dateKey} {inst.timeStr} · {inst.active ? tr('نشط', 'Active') : tr('موقوف', 'Paused')}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onTogglePinned(inst)}
                        className={`p-1.5 rounded-lg cursor-pointer ${
                          inst.pinned ? 'text-amber-300 bg-amber-500/15' : 'text-slate-400 hover:bg-slate-800'
                        }`}
                        title={inst.pinned ? tr('إلغاء التثبيت', 'Unpin') : tr('تثبيت', 'Pin')}
                      >
                        {inst.pinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleActive(inst)}
                        className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 cursor-pointer"
                        title={inst.active ? tr('إيقاف العرض', 'Pause') : tr('إعادة التفعيل', 'Reactivate')}
                      >
                        {inst.active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 text-emerald-400" />}
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => onDelete(inst)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                          title={tr('حذف', 'Delete')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-slate-200 leading-relaxed whitespace-pre-line">{inst.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
