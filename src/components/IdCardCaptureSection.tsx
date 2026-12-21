import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CreditCard,
  ExternalLink,
  FolderCog,
  ImagePlus,
  Loader2,
  X,
} from 'lucide-react';
import {
  getDriveThumbnailUrl,
  getStoredIdCardsFolderLink,
  parseDriveFolderId,
  setStoredIdCardsFolderLink,
} from '../lib/googleDrive';

interface SingleCardSidePickerProps {
  label: string;
  file: File | null;
  onChange: (next: File | null) => void;
  disabled?: boolean;
  uploading?: boolean;
}

function SingleCardSidePicker({
  label,
  file,
  onChange,
  disabled,
  uploading,
}: SingleCardSidePickerProps) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleSelect = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const picked = fileList[0];
    if (picked && picked.type.startsWith('image/')) {
      onChange(picked);
    }
    if (cameraRef.current) cameraRef.current.value = '';
    if (galleryRef.current) galleryRef.current.value = '';
  };

  return (
    <div className="rounded-xl border border-slate-700/80 bg-slate-950/70 p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
          <CreditCard className="w-3.5 h-3.5 text-teal-400" />
          <span>{label}</span>
        </span>
        {file && !uploading && !disabled && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="text-[11px] font-semibold text-red-400 hover:text-red-300 flex items-center gap-0.5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>حذف</span>
          </button>
        )}
      </div>

      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => handleSelect(e.target.files)}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleSelect(e.target.files)}
      />

      {previewUrl ? (
        <div className="relative rounded-lg overflow-hidden border border-teal-500/40 bg-slate-900 h-28 flex items-center justify-center">
          <img src={previewUrl} alt={label} className="w-full h-full object-cover" />
          {uploading && (
            <div className="absolute inset-0 bg-slate-950/70 flex items-center justify-center gap-1.5 text-xs font-bold text-amber-300">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>جاري الرفع...</span>
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={disabled || uploading}
            onClick={() => cameraRef.current?.click()}
            className="flex-1 py-2 px-3 rounded-lg bg-teal-600/20 hover:bg-teal-600/35 border border-teal-500/35 text-teal-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 transition"
          >
            <Camera className="w-4 h-4" />
            <span>تصوير بالكاميرا</span>
          </button>
          <button
            type="button"
            disabled={disabled || uploading}
            onClick={() => galleryRef.current?.click()}
            className="py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 transition"
            title="اختيار صورة من الجهاز"
          >
            <ImagePlus className="w-4 h-4" />
            <span>ملف</span>
          </button>
        </div>
      )}
    </div>
  );
}

interface IdCardCaptureSectionProps {
  frontFile: File | null;
  backFile: File | null;
  onFrontChange: (file: File | null) => void;
  onBackChange: (file: File | null) => void;
  uploading?: boolean;
  disabled?: boolean;
}

export function IdCardCaptureSection({
  frontFile,
  backFile,
  onFrontChange,
  onBackChange,
  uploading = false,
  disabled = false,
}: IdCardCaptureSectionProps) {
  const [showFolderConfig, setShowFolderConfig] = useState(false);
  const [folderInput, setFolderInput] = useState(() => getStoredIdCardsFolderLink());
  const [savedNotice, setSavedNotice] = useState(false);

  const hasCustomFolder = Boolean(parseDriveFolderId(folderInput));

  const handleSaveFolder = () => {
    setStoredIdCardsFolderLink(folderInput);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="space-y-2.5 pt-2 border-t border-slate-800/70">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
          <CreditCard className="w-4 h-4 text-teal-400" />
          <span>تصوير البطاقة (وش وظهر) — تُحفظ في Google Drive</span>
        </div>
        <button
          type="button"
          onClick={() => setShowFolderConfig((v) => !v)}
          className="text-[11px] font-bold text-sky-300 hover:text-sky-200 flex items-center gap-1 cursor-pointer"
        >
          <FolderCog className="w-3.5 h-3.5" />
          <span>{hasCustomFolder ? 'مجلد Drive محدد' : 'تحديد رابط مجلد Drive'}</span>
        </button>
      </div>

      {showFolderConfig && (
        <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center bg-slate-950/80 border border-sky-500/30 rounded-xl p-3">
          <input
            type="text"
            value={folderInput}
            onChange={(e) => setFolderInput(e.target.value)}
            placeholder="الصق رابط مجلد Google Drive الخاص بصور البطاقات هنا..."
            className="flex-1 bg-slate-950 border border-slate-700 focus:border-sky-400 rounded-lg px-3 py-1.5 text-xs text-white outline-none font-mono"
            dir="ltr"
          />
          <button
            type="button"
            onClick={handleSaveFolder}
            className="px-4 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold cursor-pointer whitespace-nowrap"
          >
            {savedNotice ? 'تم الحفظ ✓' : 'حفظ الرابط'}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <SingleCardSidePicker
          label="وجه البطاقة (وش)"
          file={frontFile}
          onChange={onFrontChange}
          disabled={disabled}
          uploading={uploading}
        />
        <SingleCardSidePicker
          label="ظهر البطاقة (ظهر)"
          file={backFile}
          onChange={onBackChange}
          disabled={disabled}
          uploading={uploading}
        />
      </div>
    </div>
  );
}

interface IdCardLinksCellProps {
  frontUrl?: string;
  backUrl?: string;
  visitorName: string;
}

export function IdCardLinksCell({ frontUrl, backUrl, visitorName }: IdCardLinksCellProps) {
  const [viewer, setViewer] = useState<{ label: string; url: string } | null>(null);
  const [failed, setFailed] = useState<Record<string, boolean>>({});

  if (!frontUrl && !backUrl) return null;

  return (
    <>
      <div className="flex items-center gap-1 mt-1">
        {frontUrl && (
          <button
            type="button"
            onClick={() => setViewer({ label: `وجه البطاقة (وش) — ${visitorName}`, url: frontUrl })}
            className="px-2 py-0.5 rounded bg-teal-500/15 hover:bg-teal-500/30 text-teal-300 border border-teal-500/30 text-[10px] font-bold cursor-pointer"
          >
            وش
          </button>
        )}
        {backUrl && (
          <button
            type="button"
            onClick={() => setViewer({ label: `ظهر البطاقة (ظهر) — ${visitorName}`, url: backUrl })}
            className="px-2 py-0.5 rounded bg-sky-500/15 hover:bg-sky-500/30 text-sky-300 border border-sky-500/30 text-[10px] font-bold cursor-pointer"
          >
            ظهر
          </button>
        )}
      </div>

      {viewer && (
        <div
          className="fixed inset-0 z-[75] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => setViewer(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-2xl max-w-xl w-full p-4 space-y-3 border border-slate-700"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-white truncate">{viewer.label}</h3>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={viewer.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>فتح في Drive</span>
                </a>
                <button
                  type="button"
                  onClick={() => setViewer(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="rounded-xl overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center min-h-[220px] max-h-[70vh]">
              {failed[viewer.url] || !getDriveThumbnailUrl(viewer.url, 1200) ? (
                <div className="p-8 text-center space-y-2 text-slate-300 text-xs">
                  <p>افتح الصورة مباشرة على Google Drive بحسابك لعرضها بدقة كاملة.</p>
                  <a
                    href={viewer.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 text-slate-950 font-extrabold"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>فتح في Google Drive</span>
                  </a>
                </div>
              ) : (
                <img
                  src={getDriveThumbnailUrl(viewer.url, 1200) || undefined}
                  alt={viewer.label}
                  className="max-w-full max-h-[68vh] object-contain"
                  onError={() =>
                    setFailed((prev) => ({
                      ...prev,
                      [viewer.url]: true,
                    }))
                  }
                />
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
