import { useState } from 'react';
import {
  AlertTriangle,
  Flame,
  HeartPulse,
  Radio,
  ShieldAlert,
  Siren,
  X,
} from 'lucide-react';
import type { SosAlert, SosAlertCategory } from '../types';
import { SOS_CATEGORY_LABELS } from '../types';
import { translateGateName, useLang } from '../lib/i18n';

interface SosTriggerModalProps {
  open: boolean;
  gateName: string;
  guardName: string;
  sending: boolean;
  myActiveAlert: SosAlert | null;
  onClose: () => void;
  onSend: (category: SosAlertCategory, note: string) => Promise<void>;
  onCancelOwnAlert: (alert: SosAlert) => Promise<void>;
}

const CATEGORIES: Array<{
  id: SosAlertCategory;
  icon: typeof ShieldAlert;
  activeClass: string;
}> = [
  {
    id: 'security',
    icon: ShieldAlert,
    activeClass: 'border-red-400 bg-red-500/20 text-red-100 ring-1 ring-red-400/50',
  },
  {
    id: 'medical',
    icon: HeartPulse,
    activeClass: 'border-rose-400 bg-rose-500/20 text-rose-100 ring-1 ring-rose-400/50',
  },
  {
    id: 'fire',
    icon: Flame,
    activeClass: 'border-orange-400 bg-orange-500/20 text-orange-100 ring-1 ring-orange-400/50',
  },
  {
    id: 'assist',
    icon: Radio,
    activeClass: 'border-amber-400 bg-amber-500/20 text-amber-100 ring-1 ring-amber-400/50',
  },
];

export function SosTriggerModal({
  open,
  gateName,
  guardName,
  sending,
  myActiveAlert,
  onClose,
  onSend,
  onCancelOwnAlert,
}: SosTriggerModalProps) {
  const { isEn, tr } = useLang();
  const [category, setCategory] = useState<SosAlertCategory>('security');
  const [note, setNote] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSend(category, note.trim().slice(0, 300));
    setNote('');
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !sending) onClose();
      }}
    >
      <div className="glass-panel rounded-3xl max-w-md w-full p-5 border border-red-500/50 shadow-2xl shadow-red-950/50 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 text-red-300">
            <div className="w-10 h-10 rounded-2xl bg-red-500/20 border border-red-500/40 flex items-center justify-center shrink-0">
              <Siren className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <h2 className="text-base font-black text-white">
                {tr('إنذار طوارئ فوري (SOS)', 'Emergency SOS Alert')}
              </h2>
              <p className="text-[11px] text-slate-300">
                {translateGateName(gateName, isEn)} · {guardName}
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

        {myActiveAlert && myActiveAlert.status === 'active' && (
          <div className="p-3 rounded-2xl bg-red-950/50 border border-red-500/40 space-y-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-red-200">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              <span>
                {tr('لديك إنذار نشط الآن لدى غرفة التحكم', 'You have an active alert sent to Control Room')}
              </span>
            </div>
            <p className="text-[11px] text-red-100/80">
              {isEn
                ? SOS_CATEGORY_LABELS[myActiveAlert.category].en
                : SOS_CATEGORY_LABELS[myActiveAlert.category].ar}{' '}
              · {myActiveAlert.timeStr}
              {myActiveAlert.note ? ` · ${myActiveAlert.note}` : ''}
            </p>
            <button
              type="button"
              onClick={async () => {
                await onCancelOwnAlert(myActiveAlert);
                onClose();
              }}
              className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold cursor-pointer"
            >
              {tr('إلغاء الإنذار (خطأ / انتهى)', 'Cancel Alert (False Alarm / Resolved)')}
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <span className="block text-xs font-bold text-slate-300 mb-2">
              {tr('اختر نوع الحالة الطارئة:', 'Select emergency type:')}
            </span>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORIES.map((item) => {
                const Icon = item.icon;
                const active = category === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCategory(item.id)}
                    className={`p-3 rounded-2xl border text-xs font-extrabold flex items-center gap-2 transition cursor-pointer ${
                      active
                        ? item.activeClass
                        : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      {isEn
                        ? SOS_CATEGORY_LABELS[item.id].en
                        : SOS_CATEGORY_LABELS[item.id].ar}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              {tr('تفاصيل سريعة (اختياري):', 'Quick note (optional):')}
            </label>
            <input
              type="text"
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={tr('مثال: مشاجرة عند البوابة / شخص أُغمي عليه...', 'e.g., Altercation at gate / medical need...')}
              className="w-full bg-slate-950 border border-slate-700 focus:border-red-400 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={sending}
              className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
            >
              {tr('إلغاء', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={sending}
              className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 disabled:opacity-60 text-white text-sm font-black shadow-lg shadow-red-600/30 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Siren className="w-4 h-4" />
              <span>
                {sending
                  ? tr('جاري إرسال الإنذار...', 'Sending Alert...')
                  : tr('إرسال الإنذار لغرفة التحكم الآن', 'Send SOS to Control Room Now')}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
