import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, ExternalLink, ImagePlus, Loader2, X } from 'lucide-react';
import { getDriveThumbnailUrl } from '../lib/googleDrive';

export const MAX_INCIDENT_PHOTOS = 5;

interface IncidentPhotoPickerProps {
  files: File[];
  onChange: (next: File[]) => void;
  disabled?: boolean;
  uploading?: boolean;
}

export function IncidentPhotoPicker({
  files,
  onChange,
  disabled = false,
  uploading = false,
}: IncidentPhotoPickerProps) {
  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  const previews = useMemo(
    () =>
      files.map((file) => ({
        file,
        url: URL.createObjectURL(file),
      })),
    [files],
  );

  useEffect(() => {
    return () => {
      previews.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [previews]);

  const handleSelect = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const incoming = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (incoming.length === 0) return;
    const remaining = Math.max(0, MAX_INCIDENT_PHOTOS - files.length);
    if (remaining === 0) return;
    onChange([...files, ...incoming.slice(0, remaining)]);
    if (galleryRef.current) galleryRef.current.value = '';
    if (cameraRef.current) cameraRef.current.value = '';
  };

  const handleRemove = (index: number) => {
    onChange(files.filter((_, i) => i !== index));
  };

  const canAddMore = files.length < MAX_INCIDENT_PHOTOS && !disabled && !uploading;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={galleryRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => handleSelect(e.target.files)}
          />
          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => handleSelect(e.target.files)}
          />
          <button
            type="button"
            disabled={!canAddMore}
            onClick={() => galleryRef.current?.click()}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-sky-300 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            <span>إضافة صور</span>
          </button>
          <button
            type="button"
            disabled={!canAddMore}
            onClick={() => cameraRef.current?.click()}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-teal-300 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>تصوير</span>
          </button>
          {uploading && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>جاري رفع الصور إلى Google Drive...</span>
            </span>
          )}
        </div>
        <span className="text-[11px] text-slate-400 tabular-nums">
          {files.length} / {MAX_INCIDENT_PHOTOS} صور
        </span>
      </div>

      {previews.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {previews.map((p, idx) => (
            <div
              key={`${p.file.name}-${p.file.size}-${idx}`}
              className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-700 bg-slate-950 shrink-0"
            >
              <img
                src={p.url}
                alt={p.file.name}
                className="w-full h-full object-cover"
              />
              {!uploading && !disabled && (
                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-slate-950/85 hover:bg-red-600 text-white flex items-center justify-center cursor-pointer transition"
                  title="حذف الصورة"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface IncidentPhotoGalleryProps {
  photoUrls?: string[];
  compact?: boolean;
}

export function IncidentPhotoGallery({
  photoUrls,
  compact = false,
}: IncidentPhotoGalleryProps) {
  const [viewerUrl, setViewerUrl] = useState<string | null>(null);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  if (!photoUrls || photoUrls.length === 0) return null;

  const sizeClass = compact ? 'w-12 h-12' : 'w-16 h-16';

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 pt-1">
        {photoUrls.map((url, idx) => {
          const thumb = getDriveThumbnailUrl(url, 400);
          const failed = failedUrls[url] || !thumb;
          return (
            <button
              key={`${url}-${idx}`}
              type="button"
              onClick={() => setViewerUrl(url)}
              className={`group relative ${sizeClass} rounded-xl overflow-hidden border border-slate-700/80 hover:border-teal-400 bg-slate-950 flex items-center justify-center transition cursor-pointer shrink-0`}
              title={`عرض الصورة ${idx + 1}`}
            >
              {failed ? (
                <div className="flex flex-col items-center justify-center gap-0.5 text-slate-300 px-1">
                  <ImagePlus className="w-4 h-4 text-teal-400" />
                  <span className="text-[9px] font-bold">صورة {idx + 1}</span>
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
            </button>
          );
        })}
      </div>

      {viewerUrl && (
        <div
          className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => setViewerUrl(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-2xl max-w-2xl w-full p-4 space-y-3 border border-slate-700"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-white">صورة مرفقة بالبلاغ</h3>
              <div className="flex items-center gap-2">
                <a
                  href={viewerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>فتح في Google Drive</span>
                </a>
                <button
                  type="button"
                  onClick={() => setViewerUrl(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="rounded-xl overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center min-h-[220px] max-h-[70vh]">
              {failedUrls[viewerUrl] || !getDriveThumbnailUrl(viewerUrl, 1200) ? (
                <div className="p-8 text-center space-y-2 text-slate-300 text-xs">
                  <p>قد يتطلب عرض الصورة مباشرةً فتحها في Google Drive بحسابك.</p>
                  <a
                    href={viewerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 text-slate-950 font-extrabold"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>عرض الصورة على Google Drive</span>
                  </a>
                </div>
              ) : (
                <img
                  src={getDriveThumbnailUrl(viewerUrl, 1200) || undefined}
                  alt="صورة البلاغ"
                  className="max-w-full max-h-[68vh] object-contain"
                  onError={() =>
                    setFailedUrls((prev) => ({
                      ...prev,
                      [viewerUrl]: true,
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
