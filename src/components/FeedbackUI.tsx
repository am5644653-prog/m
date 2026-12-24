import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Copy, Info, MessageCircle, Pencil, X, XCircle } from 'lucide-react';
import type { ToastMessage } from '../types';
import { useLang } from '../lib/i18n';

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div className="no-print fixed top-4 left-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none">
      {toasts.map((t) => {
        const tone =
          t.type === 'success'
            ? 'border-emerald-500/40 bg-emerald-950/90 text-emerald-100'
            : t.type === 'error'
              ? 'border-red-500/40 bg-red-950/90 text-red-100'
              : t.type === 'warning'
                ? 'border-amber-500/40 bg-amber-950/90 text-amber-100'
                : 'border-sky-500/40 bg-slate-900/95 text-slate-100';

        const Icon =
          t.type === 'success'
            ? CheckCircle2
            : t.type === 'error'
              ? XCircle
              : t.type === 'warning'
                ? AlertTriangle
                : Info;

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-2.5 p-3.5 rounded-xl border backdrop-blur-md shadow-xl text-xs font-semibold transition-all ${tone}`}
          >
            <Icon className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="flex-1 leading-relaxed">{t.text}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'تأكيد التنفيذ',
  destructive = true,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="glass-panel rounded-2xl max-w-md w-full p-6 border border-slate-700 shadow-2xl">
        <div className={`flex items-center gap-3 mb-3 ${destructive ? 'text-amber-400' : 'text-teal-400'}`}>
          <AlertTriangle className="w-6 h-6 shrink-0" />
          <h3 className="text-lg font-bold text-white">{title}</h3>
        </div>
        <p className="text-slate-300 text-sm mb-6 leading-relaxed">{message}</p>
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-sm font-semibold transition cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-xl text-white text-sm font-semibold transition cursor-pointer ${
              destructive ? 'bg-red-600 hover:bg-red-500' : 'bg-teal-600 hover:bg-teal-500'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function WhatsAppModal({
  open,
  title,
  message,
  phone,
  onCopy,
  onClose,
}: {
  open: boolean;
  title: string;
  message: string;
  phone: string;
  onCopy: (text?: string) => void;
  onClose: () => void;
}) {
  const { tr, isEn } = useLang();
  const [draft, setDraft] = useState(message);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft(message);
      setEditing(false);
    }
  }, [open, message]);

  if (!open) return null;

  const cleanedPhone = phone.replace(/[^\d]/g, '');
  const waHref = cleanedPhone
    ? `https://wa.me/${cleanedPhone}?text=${encodeURIComponent(draft)}`
    : `https://wa.me/?text=${encodeURIComponent(draft)}`;

  return (
    <div
      className="no-print fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-panel rounded-2xl max-w-lg w-full p-5 sm:p-6 border border-slate-700 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 text-emerald-400">
            <MessageCircle className="w-6 h-6 shrink-0" />
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white">{title}</h3>
              <p className="text-[11px] text-slate-400">
                {tr('معاينة سريعة قبل الإرسال — يمكنك تعديل النص إن لزم', 'Quick preview before sending — edit text if needed')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr('إغلاق', 'Close')}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] px-3 py-2 rounded-xl bg-slate-950/70 border border-slate-800">
          <span className="text-slate-300 font-semibold">
            {cleanedPhone
              ? tr(`الرقم المربوط: ${cleanedPhone}`, `Target: ${cleanedPhone}`)
              : tr('سيتم فتح قائمة المحادثات لاختيار المجموعة', 'Opens WhatsApp picker to choose a chat')}
          </span>
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="inline-flex items-center gap-1 text-teal-300 hover:text-teal-200 font-bold cursor-pointer"
          >
            <Pencil className="w-3 h-3" />
            <span>{editing ? tr('إنهاء التعديل', 'Done Editing') : tr('تعديل قبل الإرسال', 'Edit Text')}</span>
          </button>
        </div>

        {editing ? (
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={10}
            className={`w-full bg-slate-950/95 border border-teal-500/50 rounded-xl p-3.5 text-xs text-slate-100 leading-relaxed font-sans outline-none resize-y ${
              isEn ? 'text-left' : 'text-right'
            }`}
          />
        ) : (
          <pre
            className={`bg-slate-950/90 border border-slate-800 rounded-xl p-4 text-xs text-slate-200 leading-relaxed whitespace-pre-wrap font-sans max-h-80 overflow-y-auto ${
              isEn ? 'text-left' : 'text-right'
            }`}
          >
            {draft}
          </pre>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[10px] font-mono text-slate-500 tabular-nums">
            {draft.length} {tr('حرف', 'chars')}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onCopy(draft)}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold transition flex items-center gap-2 cursor-pointer"
            >
              <Copy className="w-4 h-4" />
              <span>{tr('نسخ النص', 'Copy Text')}</span>
            </button>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{tr('إرسال عبر واتساب', 'Send on WhatsApp')}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
