import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  ImageOff,
  Loader2,
  Search,
  X,
} from 'lucide-react';
import type { GatePermit } from '../types';
import { normalizeArabicName } from '../lib/defaultWorkers';
import {
  DEFAULT_ID_CARDS_DRIVE_FOLDER_URL,
  getDriveThumbnailUrl,
  getStoredIdCardsFolderLink,
  searchIdCardPhotosInDrive,
  type DriveFileSummary,
} from '../lib/googleDrive';
import { IdCardLinksCell } from './IdCardCaptureSection';

interface IdCardSearchModalProps {
  open: boolean;
  initialQuery: string;
  permits: GatePermit[];
  onClose: () => void;
}

export function IdCardSearchModal({
  open,
  initialQuery,
  permits,
  onClose,
}: IdCardSearchModalProps) {
  const [query, setQuery] = useState(initialQuery);
  const [searchingDrive, setSearchingDrive] = useState(false);
  const [driveChecked, setDriveChecked] = useState(false);
  const [driveFiles, setDriveFiles] = useState<DriveFileSummary[]>([]);
  const [driveError, setDriveError] = useState('');
  const [folderUrl, setFolderUrl] = useState(
    () => getStoredIdCardsFolderLink() || DEFAULT_ID_CARDS_DRIVE_FOLDER_URL,
  );
  const [primaryAccessible, setPrimaryAccessible] = useState(true);
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!open) return;
    setQuery(initialQuery);
    setDriveChecked(false);
    setDriveFiles([]);
    setDriveError('');
    setPrimaryAccessible(true);
    setFailedThumbs({});
    setFolderUrl(getStoredIdCardsFolderLink() || DEFAULT_ID_CARDS_DRIVE_FOLDER_URL);
  }, [open, initialQuery]);

  const localMatches = useMemo(() => {
    const norm = normalizeArabicName(query);
    if (!norm) return [];
    return permits.filter((p) => normalizeArabicName(p.fullName).includes(norm));
  }, [permits, query]);

  const localWithPhotos = useMemo(
    () => localMatches.filter((p) => Boolean(p.idCardFrontUrl || p.idCardBackUrl)),
    [localMatches],
  );

  const runDriveSearch = async (searchName: string) => {
    const clean = searchName.trim();
    if (!clean) return;
    setSearchingDrive(true);
    setDriveError('');
    setDriveChecked(false);
    try {
      const result = await searchIdCardPhotosInDrive(clean);
      setDriveFiles(result.files);
      setFolderUrl(result.primaryFolderUrl);
      setPrimaryAccessible(result.primaryFolderAccessible);
      setDriveChecked(true);
    } catch (err) {
      setDriveError(
        err instanceof Error ? err.message : 'تعذر البحث داخل Google Drive حالياً.',
      );
      setDriveChecked(true);
    } finally {
      setSearchingDrive(false);
    }
  };

  useEffect(() => {
    if (open && initialQuery.trim().length >= 2) {
      void runDriveSearch(initialQuery);
    }
  }, [open, initialQuery]);

  if (!open) return null;

  const hasAnyPhoto = localWithPhotos.length > 0 || driveFiles.length > 0;
  const hasSearched = query.trim().length > 0 && (driveChecked || localMatches.length > 0);

  return (
    <div
      className="no-print fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-panel rounded-2xl max-w-2xl w-full p-5 sm:p-6 border border-teal-500/35 shadow-2xl space-y-4 max-h-[88vh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2 border-b border-slate-800/80 pb-3">
          <div className="flex items-center gap-2.5">
            <CreditCard className="w-5 h-5 text-teal-400 shrink-0" />
            <div>
              <h3 className="text-base font-extrabold text-white">
                البحث بالاسم عن صور البطاقة
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                يتحقق من سجل الزيارات ويبحث داخل مجلد Google Drive الخاص بصور البطاقات
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runDriveSearch(query);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="اكتب اسم الزائر أو العامل للبحث عن صورة البطاقة..."
              className="w-full bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl pr-9 pl-3 py-2.5 text-xs text-white outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={searchingDrive || !query.trim()}
            className="px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            {searchingDrive ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )}
            <span>{searchingDrive ? 'جاري البحث...' : 'بحث في Drive'}</span>
          </button>
        </form>

        {/* Scrollable Results */}
        <div className="space-y-4 overflow-y-auto pl-1">
          {/* Summary Status Banner */}
          {hasSearched && !searchingDrive && (
            <div
              className={`rounded-xl p-3.5 border flex flex-wrap items-center justify-between gap-2 text-xs ${
                hasAnyPhoto
                  ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-300'
                  : 'bg-amber-950/30 border-amber-500/40 text-amber-300'
              }`}
            >
              <div className="flex items-center gap-2 font-extrabold">
                {hasAnyPhoto ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <ImageOff className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {hasAnyPhoto
                    ? `تم أخذ صور بطاقة لـ «${query.trim()}» سابقاً`
                    : `لم يتم العثور على صور بطاقة لـ «${query.trim()}» — يُرجى تصويرها وش وظهر`}
                </span>
              </div>
              <a
                href={folderUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-bold underline inline-flex items-center gap-1 text-white/90 hover:text-white"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>فتح مجلد Drive</span>
              </a>
            </div>
          )}

          {/* Access Notice if Drive restricted external folder */}
          {driveChecked && !primaryAccessible && (
            <div className="rounded-xl p-3 border border-amber-500/35 bg-amber-950/20 text-[11px] text-amber-200 flex items-start gap-2 leading-relaxed">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                صلاحية التطبيق الحالية (<code>drive.file</code>) تسمح فقط بالبحث داخل الملفات التي
                أنشأها التطبيق أو تم حفظها عبره. تم البحث في مجلد «صور البطاقات» الخاص بالتطبيق —
                ويمكنك فتح المجلد الخارجي مباشرة بالأعلى للتحقق اليدوي إن كانت فيه صور مرفوعة من خارج التطبيق.
              </div>
            </div>
          )}

          {driveError && (
            <div className="rounded-xl p-3 border border-red-500/35 bg-red-950/25 text-xs text-red-300">
              {driveError}
            </div>
          )}

          {/* 1. Local Visits Results */}
          {query.trim().length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-extrabold text-slate-300">
                في سجل الزيارات ({localMatches.length})
              </h4>
              {localMatches.length === 0 ? (
                <p className="text-xs text-slate-500 bg-slate-950/50 border border-slate-800 rounded-xl p-3">
                  لا توجد زيارات مسجلة بهذا الاسم داخل النظام حتى الآن.
                </p>
              ) : (
                <div className="divide-y divide-slate-800/70 rounded-xl border border-slate-800 bg-slate-950/60 overflow-hidden">
                  {localMatches.slice(0, 8).map((p) => {
                    const hasFront = Boolean(p.idCardFrontUrl);
                    const hasBack = Boolean(p.idCardBackUrl);
                    return (
                      <div key={p.id} className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-bold text-white">{p.fullName}</div>
                          <div className="text-[11px] text-slate-400 tabular-nums">
                            {p.dateKey} · {p.entryTime}
                            {p.idNumber ? ` · هوية: ${p.idNumber}` : ''}
                          </div>
                        </div>
                        <div className="flex flex-col items-end">
                          {hasFront || hasBack ? (
                            <>
                              <span className="text-[11px] font-bold text-emerald-400">
                                تم التصوير ({hasFront ? 'وش' : ''}
                                {hasFront && hasBack ? ' + ' : ''}
                                {hasBack ? 'ظهر' : ''})
                              </span>
                              <IdCardLinksCell
                                frontUrl={p.idCardFrontUrl}
                                backUrl={p.idCardBackUrl}
                                visitorName={p.fullName}
                              />
                            </>
                          ) : (
                            <span className="text-[11px] font-bold text-amber-300">
                              بدون صور بطاقة
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 2. Google Drive Folder Results */}
          <div className="space-y-2">
            <h4 className="text-xs font-extrabold text-slate-300">
              في مجلد Google Drive ({driveFiles.length})
            </h4>
            {searchingDrive ? (
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-6 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-teal-400" />
                <span>جاري البحث داخل Google Drive...</span>
              </div>
            ) : !driveChecked ? (
              <p className="text-xs text-slate-500 bg-slate-950/50 border border-slate-800 rounded-xl p-3">
                اضغط «بحث في Drive» للتحقق من وجود صور بطاقات مرفوعة في Google Drive.
              </p>
            ) : driveFiles.length === 0 ? (
              <p className="text-xs text-slate-500 bg-slate-950/50 border border-slate-800 rounded-xl p-3">
                لا توجد صور مطابقة للاسم داخل Google Drive.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {driveFiles.map((file) => {
                  const thumb = getDriveThumbnailUrl(file.webViewLink, 400);
                  const failed = failedThumbs[file.id] || !thumb;
                  return (
                    <a
                      key={file.id}
                      href={file.webViewLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl border border-slate-800 hover:border-teal-400 bg-slate-950/70 p-2.5 flex items-center gap-3 transition"
                    >
                      <div className="w-14 h-14 rounded-lg overflow-hidden bg-slate-900 border border-slate-800 shrink-0 flex items-center justify-center">
                        {failed ? (
                          <CreditCard className="w-5 h-5 text-teal-400" />
                        ) : (
                          <img
                            src={thumb}
                            alt={file.name}
                            className="w-full h-full object-cover"
                            onError={() =>
                              setFailedThumbs((prev) => ({ ...prev, [file.id]: true }))
                            }
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-white truncate">{file.name}</div>
                        {file.createdTime && (
                          <div className="text-[11px] text-slate-400 tabular-nums mt-0.5">
                            {file.createdTime.slice(0, 10)}
                          </div>
                        )}
                        <div className="text-[10px] text-teal-300 font-bold mt-1 inline-flex items-center gap-1">
                          <ExternalLink className="w-3 h-3" />
                          <span>فتح الصورة في Drive</span>
                        </div>
                      </div>
                    </a>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
