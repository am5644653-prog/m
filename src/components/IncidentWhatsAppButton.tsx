import { useState } from 'react';
import { Check, Copy, ExternalLink, MessageCircle, Share2, X } from 'lucide-react';
import type { IncidentReport } from '../types';
import { copyTextToClipboard, formatIncidentWhatsAppMessage } from '../lib/whatsapp';
import { getDriveThumbnailUrl } from '../lib/googleDrive';

const WA_SENT_STORAGE_KEY = 'schutz_wa_sent_ids';

export function isIncidentWhatsAppSent(incidentId: string): boolean {
  try {
    const raw = localStorage.getItem(WA_SENT_STORAGE_KEY);
    if (!raw) return false;
    const map = JSON.parse(raw) as Record<string, string>;
    return Boolean(map[incidentId]);
  } catch {
    return false;
  }
}

function markIncidentWhatsAppSent(incidentId: string) {
  try {
    const raw = localStorage.getItem(WA_SENT_STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[incidentId] = new Date().toISOString();
    localStorage.setItem(WA_SENT_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

interface IncidentWhatsAppButtonProps {
  incident: IncidentReport;
  compact?: boolean;
  onSentChange?: (incidentId: string) => void;
}

export function IncidentWhatsAppButton({
  incident,
  compact = false,
  onSentChange,
}: IncidentWhatsAppButtonProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  const message = formatIncidentWhatsAppMessage(incident);
  const photos = incident.photoUrls || [];
  const waHref = `https://wa.me/?text=${encodeURIComponent(message)}`;
  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(message);
    if (ok) {
      setCopied(true);
      markIncidentWhatsAppSent(incident.id);
      onSentChange?.(incident.id);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: incident.title,
        text: message,
      });
      markIncidentWhatsAppSent(incident.id);
      onSentChange?.(incident.id);
    } catch {
      // User cancelled share sheet
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setCopied(false);
          setOpen(true);
        }}
        className={`rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/35 font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition ${
          compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1 text-[11px]'
        }`}
        title={
          photos.length > 0
            ? `نسخ أو إرسال البلاغ عبر واتساب مع ${photos.length} صور`
            : 'نسخ أو إرسال البلاغ عبر واتساب'
        }
      >
        <MessageCircle className="w-3.5 h-3.5 shrink-0" />
        <span>واتساب{photos.length > 0 ? ` (${photos.length})` : ''}</span>
      </button>

      {open && (
        <div
          className="no-print fixed inset-0 z-[75] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-2xl max-w-lg w-full p-5 border border-emerald-500/35 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-emerald-400">
                <MessageCircle className="w-5 h-5 shrink-0" />
                <div>
                  <h3 className="text-sm font-extrabold text-white">
                    نسخ وإرسال البلاغ على واتساب
                  </h3>
                  {photos.length > 0 && (
                    <p className="text-[11px] text-slate-400">
                      يتضمن النص روابط {photos.length} صور مرفقة من Google Drive
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {photos.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {photos.map((url, idx) => {
                  const thumb = getDriveThumbnailUrl(url, 320);
                  const failed = failedUrls[url] || !thumb;
                  return (
                    <a
                      key={`${url}-${idx}`}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative w-14 h-14 rounded-xl overflow-hidden border border-slate-700 hover:border-emerald-400 bg-slate-950 flex items-center justify-center shrink-0"
                      title={`فتح الصورة ${idx + 1} في Google Drive`}
                    >
                      {failed ? (
                        <div className="flex flex-col items-center gap-0.5 text-[9px] text-emerald-300 font-bold">
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>صورة {idx + 1}</span>
                        </div>
                      ) : (
                        <img
                          src={thumb}
                          alt={`صورة البلاغ ${idx + 1}`}
                          className="w-full h-full object-cover"
                          onError={() =>
                            setFailedUrls((prev) => ({
                              ...prev,
                              [url]: true,
                            }))
                          }
                        />
                      )}
                    </a>
                  );
                })}
              </div>
            )}

            <pre className="bg-slate-950/90 border border-slate-800 rounded-xl p-3.5 text-xs text-slate-200 leading-relaxed whitespace-pre-wrap font-sans max-h-64 overflow-y-auto text-right">
              {message}
            </pre>

            <div className="flex flex-wrap items-center justify-end gap-2">
              {canNativeShare && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>مشاركة</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleCopy}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                  copied
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-800 hover:bg-slate-700 text-white'
                }`}
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'تم النسخ مع الصور ✓' : 'نسخ النص مع روابط الصور'}</span>
              </button>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  markIncidentWhatsAppSent(incident.id);
                  onSentChange?.(incident.id);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4" />
                <span>فتح واتساب</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
