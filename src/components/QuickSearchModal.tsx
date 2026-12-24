import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Car,
  ClipboardCheck,
  Filter,
  KeyRound,
  LogOut,
  QrCode,
  RotateCcw,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  AppTab,
  AttendanceRecord,
  GatePermit,
  IncidentReport,
  SecurityKey,
} from '../types';
import { PERMIT_CATEGORY_LABELS, SEVERITY_LABELS } from '../types';
import {
  PERMIT_CATEGORY_LABELS_EN,
  SEVERITY_LABELS_EN,
  translateGateName,
  useLang,
} from '../lib/i18n';

interface QuickSearchModalProps {
  open: boolean;
  initialStartScanner?: boolean;
  currentGateName: string;
  lockToCurrentGate?: boolean;
  attendance: AttendanceRecord[];
  permits: GatePermit[];
  keys: SecurityKey[];
  incidents: IncidentReport[];
  onClose: () => void;
  onNavigate: (tab: AppTab) => void;
  onQuickExitPermit?: (permit: GatePermit) => Promise<void>;
  onQuickReturnKey?: (key: SecurityKey) => Promise<void>;
}

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
}

export function QuickSearchModal({
  open,
  initialStartScanner = false,
  currentGateName,
  lockToCurrentGate = false,
  attendance,
  permits,
  keys,
  incidents,
  onClose,
  onNavigate,
  onQuickExitPermit,
  onQuickReturnKey,
}: QuickSearchModalProps) {
  const { isEn, tr } = useLang();
  const [query, setQuery] = useState('');
  const [onlyCurrentGate, setOnlyCurrentGate] = useState(lockToCurrentGate);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerError, setScannerError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setScannerOpen(false);
  };

  useEffect(() => {
    if (open) {
      setScannerError(null);
      setOnlyCurrentGate(lockToCurrentGate);
      setTimeout(() => inputRef.current?.focus(), 60);
      if (initialStartScanner) {
        void startCamera();
      }
    } else {
      stopCamera();
    }
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialStartScanner, lockToCurrentGate]);

  const startCamera = async () => {
    setScannerError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setScannerError(
        tr(
          'الكاميرا غير متاحة في هذا المتصفح — يمكنك كتابة أو لصق الكود مباشرة في مربع البحث.',
          'Camera is unavailable in this browser — type or paste the code into the search box.',
        ),
      );
      return;
    }
    const DetectorCtor = (
      window as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
      }
    ).BarcodeDetector;
    if (!DetectorCtor) {
      setScannerError(
        tr(
          'هذا المتصفح لا يدعم قراءة QR مباشرة — استخدم Chrome أو Edge على أندرويد، أو أدخل الكود يدوياً.',
          'Direct QR detection is not supported in this browser — use Chrome/Edge on Android or type the code manually.',
        ),
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setScannerOpen(true);
      setTimeout(async () => {
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play().catch(() => {});
        const detector = new DetectorCtor({
          formats: ['qr_code', 'code_128', 'code_39', 'ean_13'],
        });
        const tick = async () => {
          if (!streamRef.current || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            const found = codes[0]?.rawValue?.trim();
            if (found) {
              setQuery(found);
              stopCamera();
              return;
            }
          } catch {
            // continue scanning frame
          }
          if (streamRef.current) {
            requestAnimationFrame(() => void tick());
          }
        };
        requestAnimationFrame(() => void tick());
      }, 120);
    } catch {
      setScannerError(
        tr(
          'تم رفض إذن الكاميرا — فعّل الكاميرا من إعدادات المتصفح أو ابحث بالاسم والكود.',
          'Camera permission denied — allow camera access or search manually.',
        ),
      );
      stopCamera();
    }
  };

  const gateMatches = (g: string | undefined) => {
    if (!onlyCurrentGate || !currentGateName) return true;
    const a = (g || '').trim().toLowerCase();
    const b = currentGateName.trim().toLowerCase();
    return !a || a === b || a.includes(b) || b.includes(a);
  };

  const q = query.trim().toLowerCase();

  const results = useMemo(() => {
    const matchText = (...fields: Array<string | undefined>) => {
      if (!q) return true;
      return fields.some((f) => (f || '').toLowerCase().includes(q));
    };

    const matchedPermits = permits
      .filter(
        (p) =>
          (q ? true : p.status === 'inside') &&
          gateMatches(p.gate) &&
          matchText(p.fullName, p.badgeNumber, p.idNumber, p.phone, p.vehiclePlate, p.companyOrRelation, p.purpose),
      )
      .slice(0, 8);

    const matchedKeys = keys
      .filter(
        (k) =>
          (q ? true : k.status === 'checked_out') &&
          (onlyCurrentGate ? gateMatches(k.lastGate) : true) &&
          matchText(k.keyCode, k.roomName, k.building, k.currentHolder, k.holderDepartment),
      )
      .slice(0, 8);

    const matchedAttendance = attendance
      .filter(
        (a) =>
          gateMatches(a.gate) &&
          matchText(a.personName, a.department, a.gate, a.notes),
      )
      .slice(0, 8);

    const matchedIncidents = incidents
      .filter(
        (i) =>
          (q ? true : i.status === 'open') &&
          gateMatches(i.zone) &&
          matchText(i.title, i.description, i.zone, i.recordedByName),
      )
      .slice(0, 6);

    return { matchedPermits, matchedKeys, matchedAttendance, matchedIncidents };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, onlyCurrentGate, currentGateName, permits, keys, attendance, incidents]);

  if (!open) return null;

  const totalCount =
    results.matchedPermits.length +
    results.matchedKeys.length +
    results.matchedAttendance.length +
    results.matchedIncidents.length;

  return (
    <div
      className="no-print fixed inset-0 z-[70] bg-slate-950/85 backdrop-blur-sm flex items-start justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      onClick={() => {
        stopCamera();
        onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-panel rounded-2xl border border-slate-700 shadow-2xl w-full max-w-2xl overflow-hidden my-2 sm:my-6"
      >
        {/* Top search input row */}
        <div className="p-4 border-b border-slate-800 space-y-3 bg-slate-950/50">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-black text-white flex items-center gap-2">
              <Search className="w-4 h-4 text-teal-400" />
              <span>{tr('بحث سريع ومسح QR / باركود', 'Quick Search & QR / Barcode Scan')}</span>
            </h2>
            <button
              type="button"
              onClick={() => {
                stopCamera();
                onClose();
              }}
              aria-label={tr('إغلاق', 'Close')}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search
                className={`w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 ${
                  isEn ? 'left-3' : 'right-3'
                }`}
              />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tr(
                  'ابحث بالاسم، رقم البادج، اللوحة، كود المفتاح، الغرفة...',
                  'Search by name, badge, plate, key code, room...',
                )}
                className={`w-full bg-slate-900 border border-slate-700 focus:border-teal-400 rounded-xl py-2.5 text-sm text-white outline-none ${
                  isEn ? 'pl-9 pr-3' : 'pr-9 pl-3'
                }`}
              />
            </div>

            <button
              type="button"
              onClick={() => (scannerOpen ? stopCamera() : void startCamera())}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-black inline-flex items-center gap-1.5 shrink-0 cursor-pointer border transition ${
                scannerOpen
                  ? 'bg-red-500/20 border-red-500/40 text-red-200'
                  : 'bg-sky-500/20 hover:bg-sky-500/30 border-sky-400/40 text-sky-200'
              }`}
              title={tr('مسح رمز QR بالكاميرا', 'Scan QR code with camera')}
            >
              {scannerOpen ? <X className="w-4 h-4" /> : <QrCode className="w-4 h-4" />}
              <span className="hidden sm:inline">
                {scannerOpen ? tr('إيقاف', 'Stop') : tr('مسح QR', 'Scan QR')}
              </span>
            </button>
          </div>

          {/* Gate filter pills */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <button
                type="button"
                onClick={() => setOnlyCurrentGate(true)}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer border transition ${
                  onlyCurrentGate
                    ? 'bg-teal-500 text-slate-950 border-transparent'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                }`}
              >
                {tr('البوابة الحالية:', 'Current gate:')} {translateGateName(currentGateName, isEn)}
              </button>
              <button
                type="button"
                onClick={() => setOnlyCurrentGate(false)}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer border transition ${
                  !onlyCurrentGate
                    ? 'bg-teal-500 text-slate-950 border-transparent'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                }`}
              >
                {tr('كل البوابات', 'All gates')}
              </button>
            </div>
            <span className="text-slate-400 font-mono tabular-nums">
              {totalCount} {tr('نتيجة', 'result(s)')}
            </span>
          </div>

          {scannerError && (
            <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-200 text-xs flex items-center gap-2">
              <Camera className="w-4 h-4 shrink-0" />
              <span>{scannerError}</span>
            </div>
          )}

          {scannerOpen && (
            <div className="relative rounded-xl overflow-hidden bg-black border border-sky-400/50 aspect-video max-h-56">
              <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
              <div className="absolute inset-x-0 bottom-2 text-center">
                <span className="px-3 py-1 rounded-full bg-slate-950/80 text-[11px] font-bold text-sky-200">
                  {tr('وجّه الكاميرا نحو رمز QR أو الباركود...', 'Point camera at QR code or barcode...')}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Live results */}
        <div className="max-h-[60vh] overflow-y-auto divide-y divide-slate-800/70">
          {totalCount === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              {tr('لا توجد نتائج مطابقة للبحث الحالي.', 'No matching records found.')}
            </div>
          ) : (
            <>
              {/* Permits */}
              {results.matchedPermits.length > 0 && (
                <div className="p-3 space-y-1.5">
                  <div className="px-1 text-[11px] font-black text-sky-300 flex items-center gap-1.5">
                    <Car className="w-3.5 h-3.5" />
                    <span>
                      {q
                        ? tr('الزوار والعمال والسيارات', 'Visitors, Workers & Vehicles')
                        : tr('متواجدون بالداخل حالياً', 'Currently Inside Campus')}
                    </span>
                  </div>
                  {results.matchedPermits.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-xl bg-slate-950/70 border border-slate-800 px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate(p.category === 'vehicle' ? 'vehicles' : 'permits_gates');
                          stopCamera();
                          onClose();
                        }}
                        className={`min-w-0 flex-1 ${isEn ? 'text-left' : 'text-right'} cursor-pointer`}
                      >
                        <div className="text-xs font-bold text-white truncate">
                          {p.fullName}
                          {p.badgeNumber && (
                            <span className="mx-1.5 font-mono text-[10px] text-amber-300">
                              #{p.badgeNumber}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {isEn ? PERMIT_CATEGORY_LABELS_EN[p.category] : PERMIT_CATEGORY_LABELS[p.category]} ·{' '}
                          {translateGateName(p.gate, isEn)} · {p.entryTime}
                        </div>
                      </button>
                      {p.status === 'inside' && onQuickExitPermit ? (
                        <button
                          type="button"
                          disabled={busyId === p.id}
                          onClick={async () => {
                            setBusyId(p.id);
                            try {
                              await onQuickExitPermit(p);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500 text-amber-200 hover:text-slate-950 border border-amber-500/35 text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer transition disabled:opacity-50"
                        >
                          <LogOut className="w-3 h-3" />
                          <span>{tr('خروج سريع', 'Quick Exit')}</span>
                        </button>
                      ) : (
                        <span className="text-[10px] font-bold text-slate-500 shrink-0">
                          {p.status === 'exited' ? tr('غادر', 'Exited') : tr('ملغي', 'Cancelled')}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Keys */}
              {results.matchedKeys.length > 0 && (
                <div className="p-3 space-y-1.5">
                  <div className="px-1 text-[11px] font-black text-amber-300 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>{tr('المفاتيح والعهد', 'Security Keys')}</span>
                  </div>
                  {results.matchedKeys.map((k) => (
                    <div
                      key={k.id}
                      className="rounded-xl bg-slate-950/70 border border-slate-800 px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate('handover');
                          stopCamera();
                          onClose();
                        }}
                        className={`min-w-0 flex-1 ${isEn ? 'text-left' : 'text-right'} cursor-pointer`}
                      >
                        <div className="text-xs font-bold text-white truncate">
                          <span className="font-mono text-amber-300">{k.keyCode}</span> · {k.roomName}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {k.status === 'checked_out'
                            ? `${tr('المستلم:', 'Holder:')} ${k.currentHolder}`
                            : tr('متاح بالغرفة', 'Available')}
                        </div>
                      </button>
                      {k.status === 'checked_out' && onQuickReturnKey ? (
                        <button
                          type="button"
                          disabled={busyId === k.id}
                          onClick={async () => {
                            setBusyId(k.id);
                            try {
                              await onQuickReturnKey(k);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 text-emerald-200 hover:text-slate-950 border border-emerald-500/35 text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer transition disabled:opacity-50"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>{tr('رد سريع', 'Return')}</span>
                        </button>
                      ) : (
                        <span className="text-[10px] font-bold text-emerald-400 shrink-0">
                          {tr('متاح', 'Available')}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Attendance */}
              {results.matchedAttendance.length > 0 && (
                <div className="p-3 space-y-1.5">
                  <div className="px-1 text-[11px] font-black text-teal-300 flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>{tr('سجل حضور الموظفين', 'Staff Attendance')}</span>
                  </div>
                  {results.matchedAttendance.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => {
                        onNavigate('attendance');
                        stopCamera();
                        onClose();
                      }}
                      className={`w-full rounded-xl bg-slate-950/70 hover:bg-slate-900 border border-slate-800 px-3 py-2 flex items-center justify-between gap-2 ${
                        isEn ? 'text-left' : 'text-right'
                      } cursor-pointer`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{a.personName}</div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {a.department} · {translateGateName(a.gate, isEn)} · {a.dateKey}
                        </div>
                      </div>
                      <span className="font-mono text-[11px] font-bold text-teal-300 shrink-0">
                        {a.checkInTime}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* Incidents */}
              {results.matchedIncidents.length > 0 && (
                <div className="p-3 space-y-1.5">
                  <div className="px-1 text-[11px] font-black text-red-300 flex items-center gap-1.5">
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>{tr('البلاغات', 'Incidents')}</span>
                  </div>
                  {results.matchedIncidents.map((inc) => (
                    <button
                      key={inc.id}
                      type="button"
                      onClick={() => {
                        onNavigate('keys_patrols');
                        stopCamera();
                        onClose();
                      }}
                      className={`w-full rounded-xl bg-slate-950/70 hover:bg-slate-900 border border-slate-800 px-3 py-2 flex items-center justify-between gap-2 ${
                        isEn ? 'text-left' : 'text-right'
                      } cursor-pointer`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{inc.title}</div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {translateGateName(inc.zone, isEn)} · {tr('فتح البلاغ:', 'By:')} {inc.recordedByName}
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-red-300 shrink-0">
                        {isEn ? SEVERITY_LABELS_EN[inc.severity] : SEVERITY_LABELS[inc.severity]}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
