import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Car,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Cloud,
  CreditCard,
  ExternalLink,
  FileSpreadsheet,
  Filter,
  FolderOpen,
  HardDrive,
  KeyRound,
  Link2,
  Loader2,
  LogOut,
  Phone,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  Trash2,
  Truck,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  AppTab,
  AttendanceRecord,
  GateCustody,
  GateHandover,
  GatePermit,
  IncidentReport,
  OfficialReport,
  ResidentLog,
  ResidentRecord,
  SecurityKey,
  SecurityShift,
} from '../types';
import {
  GATE_CUSTODY_TYPE_LABELS,
  OFFICIAL_REPORT_LABELS,
  PERMIT_CATEGORY_LABELS,
  RESIDENT_MOVEMENT_LABELS,
  SECURITY_UNIT_LABELS,
  SEVERITY_LABELS,
} from '../types';
import {
  PERMIT_CATEGORY_LABELS_EN,
  SEVERITY_LABELS_EN,
  translateGateName,
  useLang,
} from '../lib/i18n';
import { getCachedDriveToken } from '../lib/firebase';
import {
  getCachedCloudSearchIndex,
  loadCloudSearchIndex,
  matchesSmartQuery,
  normalizeSearchText,
  tokenizeQuery,
  type CloudSearchIndex,
  type CloudSearchRecord,
} from '../lib/smartCloudSearch';
import { SCHOOL_SUPPLIERS, type SchoolSupplier } from '../lib/defaultSuppliers';
import {
  addExtraSearchSpreadsheetId,
  getSavedExtraSearchSpreadsheetIds,
  removeExtraSearchSpreadsheetId,
} from '../lib/googleSheets';

interface QuickSearchModalProps {
  open: boolean;
  initialStartScanner?: boolean;
  currentGateName: string;
  lockToCurrentGate?: boolean;
  schoolNameAr?: string;
  schoolNameEn?: string;
  operatorName?: string;
  attendance: AttendanceRecord[];
  permits: GatePermit[];
  keys: SecurityKey[];
  incidents: IncidentReport[];
  securityShifts?: SecurityShift[];
  residents?: ResidentRecord[];
  residentLogs?: ResidentLog[];
  officialReports?: OfficialReport[];
  gateHandovers?: GateHandover[];
  gateCustodies?: GateCustody[];
  onClose: () => void;
  onNavigate: (tab: AppTab) => void;
  onQuickExitPermit?: (permit: GatePermit) => Promise<void>;
  onQuickReturnKey?: (key: SecurityKey) => Promise<void>;
}

type SearchSource = 'all' | 'app' | 'suppliers' | 'sheets' | 'drive';

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
}

interface PrintableItem {
  sourceLabel: string;
  category: string;
  title: string;
  dateKey?: string;
  details: Array<{ label: string; value: string }>;
}

interface PrintPayload {
  mode: 'single' | 'summary';
  title: string;
  queryLabel: string;
  items: PrintableItem[];
}

export function QuickSearchModal({
  open,
  initialStartScanner = false,
  currentGateName,
  lockToCurrentGate = false,
  schoolNameAr = 'مدرسة شوتس الأمريكية - الإسكندرية',
  schoolNameEn = 'Schutz American School',
  operatorName = '',
  attendance,
  permits,
  keys,
  incidents,
  securityShifts = [],
  residents = [],
  residentLogs = [],
  officialReports = [],
  gateHandovers = [],
  gateCustodies = [],
  onClose,
  onNavigate,
  onQuickExitPermit,
  onQuickReturnKey,
}: QuickSearchModalProps) {
  const { isEn, tr } = useLang();
  const [query, setQuery] = useState('');
  const [source, setSource] = useState<SearchSource>('all');
  const [onlyCurrentGate, setOnlyCurrentGate] = useState(lockToCurrentGate);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerError, setScannerError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Cloud search index (Google Sheets + Google Drive)
  const [cloudIndex, setCloudIndex] = useState<CloudSearchIndex | null>(() =>
    getCachedCloudSearchIndex(),
  );
  const [cloudLoading, setCloudLoading] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [selectedSheetTab, setSelectedSheetTab] = useState<string>('all');
  const [showSheetLinker, setShowSheetLinker] = useState(false);
  const [extraSheetInput, setExtraSheetInput] = useState('');
  const [extraSheetIds, setExtraSheetIds] = useState<string[]>(() =>
    getSavedExtraSearchSpreadsheetIds(),
  );
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [printPayload, setPrintPayload] = useState<PrintPayload | null>(null);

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

  const handleLoadCloud = async (allowPrompt: boolean) => {
    if (cloudLoading) return;
    setCloudLoading(true);
    setCloudError(null);
    try {
      const idx = await loadCloudSearchIndex({ allowPrompt });
      setCloudIndex(idx);
      if (
        allowPrompt &&
        idx.sheetRowCount === 0 &&
        idx.driveFileCount === 0 &&
        idx.driveBackupCount === 0
      ) {
        setCloudError(
          tr(
            'لم يُعثر بعد على ملف Google Sheets أو نسخ احتياطية في Google Drive. تأكد من تنفيذ مزامنة مرة واحدة على الأقل.',
            'No linked Google Sheet or Drive backup found yet. Please run a sync at least once.',
          ),
        );
      }
    } catch (err) {
      setCloudError(
        err instanceof Error
          ? err.message
          : tr('تعذر قراءة بيانات Google Sheets و Drive.', 'Failed to read Google Sheets & Drive.'),
      );
    } finally {
      setCloudLoading(false);
    }
  };

  const handleAddExtraSheet = async () => {
    const raw = extraSheetInput.trim();
    if (!raw) return;
    setCloudError(null);
    try {
      addExtraSearchSpreadsheetId(raw);
      setExtraSheetIds(getSavedExtraSearchSpreadsheetIds());
      setExtraSheetInput('');
      await handleLoadCloud(true);
    } catch (err) {
      setCloudError(
        err instanceof Error
          ? err.message
          : tr('رابط Google Sheet غير صالح.', 'Invalid Google Sheet URL or ID.'),
      );
    }
  };

  const handleRemoveExtraSheet = async (id: string) => {
    removeExtraSearchSpreadsheetId(id);
    setExtraSheetIds(getSavedExtraSearchSpreadsheetIds());
    setSelectedSheetTab('all');
    if (getCachedDriveToken()) {
      await handleLoadCloud(false);
    }
  };

  useEffect(() => {
    if (open) {
      setScannerError(null);
      setOnlyCurrentGate(lockToCurrentGate);
      setPrintPayload(null);
      setExtraSheetIds(getSavedExtraSearchSpreadsheetIds());
      const cached = getCachedCloudSearchIndex();
      if (cached) {
        setCloudIndex(cached);
      } else if (getCachedDriveToken()) {
        // Silent auto-load only when user already has an active in-memory Google token
        void handleLoadCloud(false);
      }
      setTimeout(() => inputRef.current?.focus(), 60);
      if (initialStartScanner) {
        void startCamera();
      }
    } else {
      stopCamera();
      setPrintPayload(null);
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
    const a = normalizeSearchText(g || '');
    const b = normalizeSearchText(currentGateName);
    return !a || a === b || a.includes(b) || b.includes(a);
  };

  const tokens = useMemo(() => tokenizeQuery(query), [query]);
  const hasQuery = tokens.length > 0;

  const matchFields = (...fields: Array<string | number | undefined>) => {
    if (!hasQuery) return true;
    const blob = normalizeSearchText(fields.filter((f) => f !== undefined && f !== '').join(' '));
    return matchesSmartQuery(blob, tokens);
  };

  const localResults = useMemo(() => {
    const showLocal = source === 'all' || source === 'app';
    if (!showLocal) {
      return {
        matchedPermits: [] as GatePermit[],
        matchedKeys: [] as SecurityKey[],
        matchedAttendance: [] as AttendanceRecord[],
        matchedIncidents: [] as IncidentReport[],
        matchedSecurityShifts: [] as SecurityShift[],
        matchedResidents: [] as ResidentRecord[],
        matchedResidentLogs: [] as ResidentLog[],
        matchedReports: [] as OfficialReport[],
        matchedHandovers: [] as GateHandover[],
        matchedCustodies: [] as GateCustody[],
      };
    }

    const matchedPermits = permits
      .filter(
        (p) =>
          (hasQuery ? true : p.status === 'inside') &&
          gateMatches(p.gate) &&
          matchFields(
            p.fullName,
            p.badgeNumber,
            p.idNumber,
            p.phone,
            p.vehiclePlate,
            p.companyOrRelation,
            p.purpose,
            p.dateKey,
            p.notes,
          ),
      )
      .slice(0, hasQuery ? 12 : 8);

    const matchedKeys = keys
      .filter(
        (k) =>
          (hasQuery ? true : k.status === 'checked_out') &&
          (onlyCurrentGate ? gateMatches(k.lastGate) : true) &&
          matchFields(k.keyCode, k.roomName, k.building, k.currentHolder, k.holderDepartment, k.notes),
      )
      .slice(0, hasQuery ? 10 : 8);

    const matchedAttendance = attendance
      .filter(
        (a) =>
          gateMatches(a.gate) &&
          matchFields(a.personName, a.department, a.gate, a.dateKey, a.notes),
      )
      .slice(0, hasQuery ? 12 : 6);

    const matchedIncidents = incidents
      .filter(
        (i) =>
          (hasQuery ? true : i.status === 'open') &&
          gateMatches(i.zone) &&
          matchFields(i.title, i.description, i.zone, i.recordedByName, i.dateKey, i.actionTaken),
      )
      .slice(0, 8);

    const matchedSecurityShifts = hasQuery
      ? securityShifts
          .filter((s) =>
            matchFields(
              s.personName,
              s.postOrGate,
              s.shiftLabel,
              s.dateKey,
              SECURITY_UNIT_LABELS[s.unit],
              s.notes,
            ),
          )
          .slice(0, 10)
      : [];

    const matchedResidents = hasQuery
      ? residents
          .filter((r) =>
            matchFields(r.fullName, r.unitOrDept, r.phone, r.vehiclePlate, r.vehicleModel, r.stickerNumber, r.notes),
          )
          .slice(0, 8)
      : [];

    const matchedResidentLogs = hasQuery
      ? residentLogs
          .filter((l) =>
            matchFields(l.residentName, l.buildingApt, l.destination, l.dateKey, l.notes, RESIDENT_MOVEMENT_LABELS[l.movementType]),
          )
          .slice(0, 8)
      : [];

    const matchedReports = hasQuery
      ? officialReports
          .filter((r) =>
            matchFields(
              r.docNumber,
              OFFICIAL_REPORT_LABELS[r.reportType],
              r.officerName,
              r.partyPrimary,
              r.partySecondary,
              r.partyTertiary,
              r.dateKey,
              r.notes,
            ),
          )
          .slice(0, 8)
      : [];

    const matchedHandovers = hasQuery
      ? gateHandovers
          .filter((h) =>
            matchFields(h.gate, h.shift, h.handedOverBy, h.receivedBy, h.statusDetails, h.custodyItems, h.dateKey),
          )
          .slice(0, 8)
      : [];

    const matchedCustodies = hasQuery
      ? gateCustodies
          .filter((c) =>
            matchFields(c.description, c.fromPerson, c.deliveredTo, c.gate, c.dateKey, GATE_CUSTODY_TYPE_LABELS[c.custodyType], c.notes),
          )
          .slice(0, 8)
      : [];

    return {
      matchedPermits,
      matchedKeys,
      matchedAttendance,
      matchedIncidents,
      matchedSecurityShifts,
      matchedResidents,
      matchedResidentLogs,
      matchedReports,
      matchedHandovers,
      matchedCustodies,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    source,
    tokens,
    hasQuery,
    onlyCurrentGate,
    currentGateName,
    permits,
    keys,
    attendance,
    incidents,
    securityShifts,
    residents,
    residentLogs,
    officialReports,
    gateHandovers,
    gateCustodies,
  ]);

  const allSheetMatches = useMemo<CloudSearchRecord[]>(() => {
    if (!cloudIndex || (source !== 'all' && source !== 'sheets')) return [];
    return cloudIndex.sheetRecords.filter((r) => {
      if (selectedSheetTab !== 'all' && r.tabKey !== selectedSheetTab) return false;
      return matchesSmartQuery(r.searchBlob, tokens);
    });
  }, [cloudIndex, source, selectedSheetTab, tokens]);

  const sheetMatches = useMemo<CloudSearchRecord[]>(() => {
    const limit = source === 'sheets' ? 300 : hasQuery ? 120 : 18;
    return allSheetMatches.slice(0, limit);
  }, [allSheetMatches, source, hasQuery]);

  const driveMatches = useMemo<CloudSearchRecord[]>(() => {
    if (!cloudIndex || (source !== 'all' && source !== 'drive')) return [];
    const limit = source === 'drive' ? 150 : hasQuery ? 60 : 12;
    return cloudIndex.driveRecords
      .filter((r) => matchesSmartQuery(r.searchBlob, tokens))
      .slice(0, limit);
  }, [cloudIndex, source, tokens, hasQuery]);

  const supplierMatches = useMemo<SchoolSupplier[]>(() => {
    if (source !== 'all' && source !== 'suppliers') return [];
    const limit = source === 'suppliers' || hasQuery ? SCHOOL_SUPPLIERS.length : 6;
    return SCHOOL_SUPPLIERS.filter((s) =>
      matchFields(
        'موردين المدرسة الموردين مورد',
        s.name,
        s.description,
        s.phone,
        s.notes,
      ),
    ).slice(0, limit);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, tokens, hasQuery]);

  const localCount =
    localResults.matchedPermits.length +
    localResults.matchedKeys.length +
    localResults.matchedAttendance.length +
    localResults.matchedIncidents.length +
    localResults.matchedSecurityShifts.length +
    localResults.matchedResidents.length +
    localResults.matchedResidentLogs.length +
    localResults.matchedReports.length +
    localResults.matchedHandovers.length +
    localResults.matchedCustodies.length;

  const totalCount =
    localCount + supplierMatches.length + sheetMatches.length + driveMatches.length;

  const buildPrintableFromAll = (): PrintableItem[] => {
    const items: PrintableItem[] = [];
    localResults.matchedPermits.forEach((p) => {
      items.push({
        sourceLabel: 'التطبيق',
        category: PERMIT_CATEGORY_LABELS[p.category],
        title: p.fullName,
        dateKey: p.dateKey,
        details: [
          { label: 'البوابة', value: p.gate },
          { label: 'الدخول', value: p.entryTime },
          ...(p.exitTime ? [{ label: 'الخروج', value: p.exitTime }] : []),
          ...(p.badgeNumber ? [{ label: 'البادج', value: p.badgeNumber }] : []),
          ...(p.vehiclePlate ? [{ label: 'اللوحة', value: p.vehiclePlate }] : []),
          ...(p.companyOrRelation ? [{ label: 'الجهة', value: p.companyOrRelation }] : []),
          ...(p.purpose ? [{ label: 'الغرض', value: p.purpose }] : []),
          ...(p.notes ? [{ label: 'ملاحظات', value: p.notes }] : []),
        ],
      });
    });
    localResults.matchedAttendance.forEach((a) => {
      items.push({
        sourceLabel: 'التطبيق',
        category: 'حضور وانصراف',
        title: a.personName,
        dateKey: a.dateKey,
        details: [
          { label: 'القسم', value: a.department },
          { label: 'البوابة', value: a.gate },
          { label: 'الحضور', value: a.checkInTime },
          ...(a.checkOutTime ? [{ label: 'الانصراف', value: a.checkOutTime }] : []),
          ...(a.isLate ? [{ label: 'تأخير (د)', value: String(a.lateMinutes) }] : []),
          ...(a.notes ? [{ label: 'ملاحظات', value: a.notes }] : []),
        ],
      });
    });
    localResults.matchedSecurityShifts.forEach((s) => {
      items.push({
        sourceLabel: 'التطبيق',
        category: SECURITY_UNIT_LABELS[s.unit],
        title: s.personName,
        dateKey: s.dateKey,
        details: [
          { label: 'النقطة', value: s.postOrGate },
          { label: 'البدء', value: s.startTime },
          ...(s.endTime ? [{ label: 'الانتهاء', value: s.endTime }] : []),
          ...(s.notes ? [{ label: 'ملاحظات', value: s.notes }] : []),
        ],
      });
    });
    localResults.matchedKeys.forEach((k) => {
      items.push({
        sourceLabel: 'التطبيق',
        category: 'المفاتيح',
        title: `${k.keyCode} — ${k.roomName}`,
        details: [
          { label: 'المبنى', value: k.building },
          { label: 'المستلم', value: k.currentHolder || 'متاح بالغرفة' },
          ...(k.checkedOutAt ? [{ label: 'وقت الصرف', value: k.checkedOutAt }] : []),
        ],
      });
    });
    localResults.matchedIncidents.forEach((inc) => {
      items.push({
        sourceLabel: 'التطبيق',
        category: 'بلاغ أمني',
        title: inc.title,
        dateKey: inc.dateKey,
        details: [
          { label: 'المنطقة', value: inc.zone },
          { label: 'الخطورة', value: SEVERITY_LABELS[inc.severity] },
          { label: 'الوصف', value: inc.description },
          ...(inc.actionTaken ? [{ label: 'الإجراء', value: inc.actionTaken }] : []),
        ],
      });
    });
    localResults.matchedResidents.forEach((r) => {
      items.push({
        sourceLabel: 'التطبيق',
        category: 'دليل المقيمين',
        title: r.fullName,
        details: [
          ...(r.unitOrDept ? [{ label: 'الوحدة', value: r.unitOrDept }] : []),
          ...(r.vehiclePlate ? [{ label: 'اللوحة', value: r.vehiclePlate }] : []),
          ...(r.phone ? [{ label: 'الهاتف', value: r.phone }] : []),
        ],
      });
    });
    localResults.matchedResidentLogs.forEach((l) => {
      items.push({
        sourceLabel: 'التطبيق',
        category: 'حركة المقيمين',
        title: l.residentName,
        dateKey: l.dateKey,
        details: [
          { label: 'النوع', value: RESIDENT_MOVEMENT_LABELS[l.movementType] },
          { label: 'الخروج', value: l.exitTime },
          ...(l.destination ? [{ label: 'الجهة', value: l.destination }] : []),
          ...(l.returnDateKey ? [{ label: 'العودة', value: `${l.returnDateKey} ${l.returnTime || ''}`.trim() }] : []),
        ],
      });
    });
    localResults.matchedReports.forEach((r) => {
      items.push({
        sourceLabel: 'التطبيق',
        category: OFFICIAL_REPORT_LABELS[r.reportType],
        title: r.docNumber ? `${OFFICIAL_REPORT_LABELS[r.reportType]} #${r.docNumber}` : OFFICIAL_REPORT_LABELS[r.reportType],
        dateKey: r.dateKey,
        details: [
          ...(r.officerName ? [{ label: 'ضابط الأمن', value: r.officerName }] : []),
          ...(r.partyPrimary ? [{ label: 'الطرف الأول', value: r.partyPrimary }] : []),
          ...(r.notes ? [{ label: 'ملاحظات', value: r.notes }] : []),
        ],
      });
    });
    localResults.matchedHandovers.forEach((h) => {
      items.push({
        sourceLabel: 'التطبيق',
        category: 'أحوال وتسليم البوابات',
        title: `${h.gate} — ${h.shift}`,
        dateKey: h.dateKey,
        details: [
          { label: 'المسلِّم', value: h.handedOverBy },
          { label: 'المستلِم', value: h.receivedBy },
          { label: 'الحالة', value: h.statusDetails },
        ],
      });
    });
    localResults.matchedCustodies.forEach((c) => {
      items.push({
        sourceLabel: 'التطبيق',
        category: 'عهد البوابات',
        title: c.description,
        dateKey: c.dateKey,
        details: [
          { label: 'النوع', value: GATE_CUSTODY_TYPE_LABELS[c.custodyType] },
          { label: 'البوابة', value: c.gate },
          ...(c.fromPerson ? [{ label: 'من', value: c.fromPerson }] : []),
          ...(c.deliveredTo ? [{ label: 'سُلِّمت إلى', value: c.deliveredTo }] : []),
        ],
      });
    });
    supplierMatches.forEach((s) => {
      items.push({
        sourceLabel: 'موردين المدرسة',
        category: s.description || 'مورد',
        title: s.name,
        details: [
          { label: 'الوصف / الجهة', value: s.description || '—' },
          ...(s.phone ? [{ label: 'الهاتف / الموعد', value: s.phone }] : []),
          ...(s.notes ? [{ label: 'ملاحظات', value: s.notes }] : []),
          ...(s.idFrontUrl ? [{ label: 'وش البطاقة (Drive)', value: s.idFrontUrl }] : []),
          ...(s.idBackUrl ? [{ label: 'ظهر البطاقة (Drive)', value: s.idBackUrl }] : []),
        ],
      });
    });
    sheetMatches.forEach((r) => {
      items.push({
        sourceLabel: 'Google Sheets',
        category: r.category,
        title: r.title,
        dateKey: r.dateKey,
        details: r.details,
      });
    });
    driveMatches.forEach((r) => {
      items.push({
        sourceLabel: r.source === 'drive_file' ? 'Google Drive (ملف)' : 'Google Drive (نسخة)',
        category: r.category,
        title: r.title,
        dateKey: r.dateKey,
        details: r.details,
      });
    });
    return items;
  };

  const openPrintSingle = (item: PrintableItem) => {
    setPrintPayload({
      mode: 'single',
      title: `بطاقة سجل — ${item.category}`,
      queryLabel: query.trim() || item.title,
      items: [item],
    });
  };

  const openPrintSummary = () => {
    const items = buildPrintableFromAll();
    if (items.length === 0) return;
    setPrintPayload({
      mode: 'summary',
      title: 'تقرير نتائج البحث الذكي',
      queryLabel: query.trim() || 'عرض السجلات الحالية',
      items,
    });
  };

  const triggerBrowserPrint = () => {
    window.setTimeout(() => window.print(), 120);
  };

  if (!open) return null;

  // Printable A4 preview overlay (iframe-safe, uses window.print())
  if (printPayload) {
    const printedAt = new Date().toLocaleString('ar-EG');
    return (
      <div
        className="fixed inset-0 z-[80] bg-slate-950/92 backdrop-blur-sm overflow-y-auto p-3 sm:p-6"
        role="dialog"
        aria-modal="true"
      >
        <div className="no-print max-w-4xl mx-auto mb-3 flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-slate-700 rounded-2xl p-3">
          <div className="text-sm font-black text-white flex items-center gap-2">
            <Printer className="w-4 h-4 text-amber-400" />
            <span>{printPayload.title}</span>
            <span className="text-xs font-normal text-slate-400">
              ({printPayload.items.length} {tr('سجل', 'record(s)')})
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={triggerBrowserPrint}
              className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{tr('طباعة / حفظ PDF', 'Print / Save PDF')}</span>
            </button>
            <button
              type="button"
              onClick={() => setPrintPayload(null)}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
            >
              {tr('رجوع للبحث', 'Back')}
            </button>
          </div>
        </div>

        <div id="print-sheet-wrapper" className="max-w-4xl mx-auto">
          <article
            id="a4-document"
            dir="rtl"
            className="bg-white text-slate-900 rounded-2xl p-6 sm:p-8 shadow-2xl border border-slate-300 space-y-5"
          >
            <header className="flex items-start justify-between gap-4 border-b-2 border-[#163C63] pb-4">
              <div>
                <h1 className="text-xl font-black text-slate-900">{schoolNameAr}</h1>
                <p className="text-sm font-bold text-[#163C63]">إدارة الأمن والعمليات — {printPayload.title}</p>
              </div>
              <div className="text-left" dir="ltr">
                <div className="text-base font-black text-[#163C63]">SCHUTZ</div>
                <div className="text-xs font-bold text-slate-600">{schoolNameEn}</div>
              </div>
            </header>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-300 rounded-lg p-3 text-xs">
              <div>
                <span className="text-slate-500 block">عبارة البحث</span>
                <strong className="text-slate-900">{printPayload.queryLabel}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">عدد النتائج</span>
                <strong className="text-slate-900 font-mono">{printPayload.items.length}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">تاريخ الطباعة</span>
                <strong className="text-slate-900">{printedAt}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">طُبع بواسطة</span>
                <strong className="text-slate-900">{operatorName || 'إدارة الأمن'}</strong>
              </div>
            </div>

            {printPayload.mode === 'single' ? (
              <div className="border-2 border-[#1F4B78] rounded-lg overflow-hidden">
                <div className="bg-[#163C63] text-white px-4 py-2 font-extrabold text-sm flex items-center justify-between">
                  <span>{printPayload.items[0].category}</span>
                  <span className="text-xs font-normal opacity-90">
                    المصدر: {printPayload.items[0].sourceLabel}
                  </span>
                </div>
                <div className="p-4 space-y-3">
                  <div className="text-lg font-black text-slate-900 border-b border-slate-200 pb-2">
                    {printPayload.items[0].title}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                    {printPayload.items[0].details.map((d, idx) => (
                      <div key={idx} className="border border-slate-200 rounded-md px-3 py-2 bg-slate-50">
                        <span className="text-[11px] font-bold text-slate-500 block">{d.label}</span>
                        <span className="font-bold text-slate-900 break-words">{d.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-[#163C63] text-white">
                    <th className="border border-[#1F4B78] p-2 w-8">م</th>
                    <th className="border border-[#1F4B78] p-2 w-28">المصدر</th>
                    <th className="border border-[#1F4B78] p-2 w-32">القسم</th>
                    <th className="border border-[#1F4B78] p-2 w-24">التاريخ</th>
                    <th className="border border-[#1F4B78] p-2">الاسم / العنوان والتفاصيل</th>
                  </tr>
                </thead>
                <tbody>
                  {printPayload.items.map((item, idx) => (
                    <tr key={idx} className={idx % 2 === 1 ? 'bg-slate-50' : 'bg-white'}>
                      <td className="border border-slate-300 p-2 text-center font-mono">{idx + 1}</td>
                      <td className="border border-slate-300 p-2 font-bold text-[#163C63]">
                        {item.sourceLabel}
                      </td>
                      <td className="border border-slate-300 p-2 font-semibold">{item.category}</td>
                      <td className="border border-slate-300 p-2 font-mono text-[11px] text-center">
                        {item.dateKey || '—'}
                      </td>
                      <td className="border border-slate-300 p-2">
                        <div className="font-black text-slate-900">{item.title}</div>
                        <div className="text-[11px] text-slate-700 mt-0.5 leading-relaxed">
                          {item.details
                            .filter((d) => d.label !== 'المعرف' && d.value !== item.title)
                            .slice(0, 6)
                            .map((d) => `${d.label}: ${d.value}`)
                            .join(' • ')}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            <footer className="pt-4 border-t border-slate-300 grid grid-cols-3 gap-4 text-center text-xs font-bold text-slate-700">
              <div>
                <div className="mb-8">توقيع ضابط الأمن</div>
                <div className="border-b border-dotted border-slate-500 mx-4" />
              </div>
              <div>
                <div className="mb-8">مراجعة مشرف الوردية</div>
                <div className="border-b border-dotted border-slate-500 mx-4" />
              </div>
              <div>
                <div className="mb-8">اعتماد مدير الأمن</div>
                <div className="border-b border-dotted border-slate-500 mx-4" />
              </div>
            </footer>
          </article>
        </div>
      </div>
    );
  }

  const renderCloudCard = (rec: CloudSearchRecord) => {
    const isExpanded = expandedId === rec.id;
    const isSheet = rec.source === 'sheet';
    const isDriveFile = rec.source === 'drive_file';
    return (
      <div
        key={rec.id}
        className="rounded-xl bg-slate-950/75 border border-slate-800 hover:border-slate-700 transition overflow-hidden"
      >
        <div className="px-3 py-2.5 flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => setExpandedId(isExpanded ? null : rec.id)}
            className={`min-w-0 flex-1 ${isEn ? 'text-left' : 'text-right'} cursor-pointer`}
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold text-white break-words">{rec.title}</span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                  isSheet
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : isDriveFile
                      ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                      : 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                }`}
              >
                {rec.category}
              </span>
            </div>
            <div className="text-[11px] text-slate-400 truncate mt-0.5">{rec.subtitle}</div>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() =>
                openPrintSingle({
                  sourceLabel: isSheet
                    ? 'Google Sheets'
                    : isDriveFile
                      ? 'Google Drive (ملف)'
                      : 'Google Drive (نسخة احتياطية)',
                  category: rec.category,
                  title: rec.title,
                  dateKey: rec.dateKey,
                  details: rec.details,
                })
              }
              className="p-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/30 transition cursor-pointer"
              title={tr('طباعة هذا السجل', 'Print this record')}
              aria-label={tr('طباعة', 'Print')}
            >
              <Printer className="w-3.5 h-3.5" />
            </button>
            {rec.webViewLink && (
              <a
                href={rec.webViewLink}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
                title={tr('فتح الملف الأصلي', 'Open original file')}
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={() => setExpandedId(isExpanded ? null : rec.id)}
              className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 cursor-pointer"
              aria-label={isExpanded ? 'إخفاء' : 'تفاصيل'}
            >
              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {isExpanded && (
          <div className="px-3 pb-3 pt-1 border-t border-slate-800/70 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] bg-slate-900/40">
            {rec.details.map((d, i) => {
              const isUrl = /^https?:\/\/\S+$/i.test(d.value.trim());
              return (
                <div key={i} className="rounded-lg bg-slate-950/80 border border-slate-800/80 px-2.5 py-1.5">
                  <span className="text-slate-500 block text-[10px]">{d.label}</span>
                  {isUrl ? (
                    <a
                      href={d.value.trim()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sky-300 hover:underline font-bold inline-flex items-center gap-1 break-all"
                    >
                      <ExternalLink className="w-3 h-3 shrink-0" />
                      <span>{tr('فتح الرابط', 'Open link')}</span>
                    </a>
                  ) : (
                    <span className="text-slate-100 font-semibold break-words">{d.value}</span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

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
        className="glass-panel rounded-2xl border border-slate-700 shadow-2xl w-full max-w-3xl overflow-hidden my-2 sm:my-6"
      >
        {/* Top search & cloud controls */}
        <div className="p-4 border-b border-slate-800 space-y-3 bg-slate-950/50">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-black text-white flex items-center gap-2">
              <Search className="w-4 h-4 text-teal-400" />
              <span>
                {tr(
                  'البحث الذكي (التطبيق + Google Sheets + Google Drive)',
                  'Smart Search (App + Google Sheets + Google Drive)',
                )}
              </span>
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={totalCount === 0}
                onClick={openPrintSummary}
                className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{tr('طباعة النتائج', 'Print Results')}</span>
              </button>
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
                  'ابحث بأكثر من كلمة: اسم، مورد، تليفون، تاريخ، رقم لوحة، بادج، مفتاح، محضر، ملف Drive...',
                  'Smart multi-word search: name, supplier, phone, date, plate, badge, key, report, Drive file...',
                )}
                className={`w-full bg-slate-900 border border-slate-700 focus:border-teal-400 rounded-xl py-2.5 text-sm text-white outline-none ${
                  isEn ? 'pl-9 pr-3' : 'pr-9 pl-3'
                }`}
              />
            </div>

            <button
              type="button"
              onClick={() => (scannerOpen ? stopCamera() : void startCamera())}
              className={`px-3 py-2.5 rounded-xl text-xs font-black inline-flex items-center gap-1.5 shrink-0 cursor-pointer border transition ${
                scannerOpen
                  ? 'bg-red-500/20 border-red-500/40 text-red-200'
                  : 'bg-sky-500/20 hover:bg-sky-500/30 border-sky-400/40 text-sky-200'
              }`}
              title={tr('مسح رمز QR بالكاميرا', 'Scan QR code with camera')}
            >
              {scannerOpen ? <X className="w-4 h-4" /> : <QrCode className="w-4 h-4" />}
              <span className="hidden sm:inline">
                {scannerOpen ? tr('إيقاف', 'Stop') : tr('QR', 'QR')}
              </span>
            </button>
          </div>

          {/* Cloud connect / status bar */}
          <div className="rounded-xl bg-slate-900/70 border border-slate-800 px-3 py-2 space-y-2 text-[11px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-slate-300">
                <Cloud className={`w-4 h-4 ${cloudIndex ? 'text-emerald-400' : 'text-slate-400'}`} />
                {cloudIndex ? (
                  <span>
                    {tr('جاهز للبحث في', 'Indexed:')}{' '}
                    <strong className="text-emerald-300 font-mono">{cloudIndex.spreadsheetCount}</strong>{' '}
                    {tr('ملف Sheets', 'Sheet file(s)')} (
                    <strong className="text-emerald-200 font-mono">{cloudIndex.sheetTabCount}</strong>{' '}
                    {tr('ورقة', 'tabs')} ·{' '}
                    <strong className="text-emerald-300 font-mono">{cloudIndex.sheetRowCount}</strong>{' '}
                    {tr('صف', 'rows')}) ·{' '}
                    <strong className="text-sky-300 font-mono">{cloudIndex.driveFileCount}</strong>{' '}
                    {tr('ملف Drive', 'Drive files')}
                    {cloudIndex.driveBackupCount > 0 && (
                      <>
                        {' '}·{' '}
                        <strong className="text-indigo-300 font-mono">
                          {cloudIndex.driveBackupCount}
                        </strong>{' '}
                        {tr('سجل نسخة احتياطية', 'backup records')}
                      </>
                    )}
                    <span className="text-slate-500 mr-1.5">({cloudIndex.loadedAt})</span>
                  </span>
                ) : (
                  <span className="text-slate-400">
                    {tr(
                      'اضغط لقراءة والبحث داخل كل أوراق Google Sheets وملفات Google Drive.',
                      'Connect to search all Google Sheets tabs and Google Drive backups/files.',
                    )}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowSheetLinker((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1 cursor-pointer transition ${
                    showSheetLinker
                      ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                      : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>{tr('ربط شيت إضافي', 'Add Sheet Link')}</span>
                </button>
                <button
                  type="button"
                  disabled={cloudLoading}
                  onClick={() => void handleLoadCloud(true)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition"
                >
                  {cloudLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {cloudLoading
                      ? tr('جاري جلب الأوراق...', 'Loading...')
                      : cloudIndex
                        ? tr('تحديث كل الأوراق', 'Refresh All Tabs')
                        : tr('بحث في Google Sheets و Drive', 'Search Sheets & Drive')}
                  </span>
                </button>
              </div>
            </div>

            {showSheetLinker && (
              <div className="pt-2 border-t border-slate-800 space-y-2">
                <p className="text-[11px] text-slate-400">
                  {tr(
                    'ألصق رابط أو معرف أي ملف Google Sheets خارجي ليتم قراءة والبحث في جميع أوراقه (Tabs) تلقائياً:',
                    'Paste any Google Sheets URL or ID to search all of its tabs automatically:',
                  )}
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={extraSheetInput}
                    onChange={(e) => setExtraSheetInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void handleAddExtraSheet();
                      }
                    }}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    dir="ltr"
                    className="flex-1 min-w-0 bg-slate-950 border border-slate-700 focus:border-sky-400 rounded-lg px-3 py-1.5 text-xs text-white outline-none"
                  />
                  <button
                    type="button"
                    disabled={cloudLoading || !extraSheetInput.trim()}
                    onClick={() => void handleAddExtraSheet()}
                    className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 font-black inline-flex items-center gap-1 cursor-pointer transition shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{tr('إضافة وقراءة', 'Add & Load')}</span>
                  </button>
                </div>

                {extraSheetIds.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {extraSheetIds.map((id) => {
                      const info = cloudIndex?.spreadsheets.find((s) => s.id === id);
                      return (
                        <span
                          key={id}
                          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[10px] text-slate-200"
                        >
                          <FileSpreadsheet className="w-3 h-3 text-emerald-400 shrink-0" />
                          <span className="truncate max-w-[180px]">
                            {info?.title || id.slice(0, 14) + '...'}
                            {info ? ` (${info.tabCount} ورقة · ${info.rowCount} صف)` : ''}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleRemoveExtraSheet(id)}
                            className="text-slate-400 hover:text-red-300 cursor-pointer"
                            title={tr('إزالة الرابط', 'Remove link')}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {cloudError && (
            <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-200 text-xs">
              {cloudError}
            </div>
          )}

          {cloudIndex && cloudIndex.sheetErrors.length > 0 && (
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-[11px] space-y-0.5">
              {cloudIndex.sheetErrors.map((e) => (
                <div key={e.id}>
                  <strong>{e.title}:</strong> {e.error}
                </div>
              ))}
            </div>
          )}

          {/* Source & gate filters */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: tr('الكل', 'All') },
                  { id: 'app', label: tr('التطبيق', 'App') },
                  {
                    id: 'suppliers',
                    label: tr(`موردين المدرسة (${SCHOOL_SUPPLIERS.length})`, `Suppliers (${SCHOOL_SUPPLIERS.length})`),
                  },
                  {
                    id: 'sheets',
                    label: cloudIndex
                      ? `Google Sheets (${cloudIndex.sheetTabCount} ${tr('ورقة', 'tabs')})`
                      : 'Google Sheets',
                  },
                  { id: 'drive', label: 'Google Drive' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setSource(tab.id);
                    if (tab.id !== 'sheets' && tab.id !== 'all') {
                      setSelectedSheetTab('all');
                    }
                    if ((tab.id === 'sheets' || tab.id === 'drive') && !cloudIndex && !cloudLoading) {
                      void handleLoadCloud(true);
                    }
                  }}
                  className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer border transition ${
                    source === tab.id
                      ? 'bg-teal-500 text-slate-950 border-transparent'
                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <button
                type="button"
                onClick={() => setOnlyCurrentGate((v) => !v)}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer border transition ${
                  onlyCurrentGate
                    ? 'bg-sky-500/20 text-sky-200 border-sky-400/40'
                    : 'bg-slate-900 text-slate-400 border-slate-700 hover:bg-slate-800'
                }`}
              >
                {onlyCurrentGate
                  ? `${translateGateName(currentGateName, isEn)}`
                  : tr('كل البوابات', 'All gates')}
              </button>
              <span className="text-slate-400 font-mono tabular-nums px-1">
                {totalCount} {tr('نتيجة', 'result(s)')}
              </span>
            </div>
          </div>

          {/* Loaded Google Sheets tabs bar (shows EVERY indexed sheet tab) */}
          {cloudIndex &&
            cloudIndex.sheetTabs.length > 0 &&
            (source === 'sheets' || source === 'all') && (
              <div className="pt-1 flex items-center gap-1.5 overflow-x-auto pb-1 text-[10px]">
                <button
                  type="button"
                  onClick={() => setSelectedSheetTab('all')}
                  className={`px-2.5 py-1 rounded-lg border font-bold whitespace-nowrap cursor-pointer transition shrink-0 ${
                    selectedSheetTab === 'all'
                      ? 'bg-emerald-500 text-slate-950 border-transparent'
                      : 'bg-slate-900/90 text-emerald-200 border-emerald-500/30 hover:bg-emerald-500/15'
                  }`}
                >
                  {tr(`كل الأوراق (${cloudIndex.sheetRowCount})`, `All tabs (${cloudIndex.sheetRowCount})`)}
                </button>
                {cloudIndex.sheetTabs.map((tab) => {
                  const active = selectedSheetTab === tab.key;
                  const label =
                    cloudIndex.spreadsheetCount > 1
                      ? `${tab.spreadsheetTitle} · ${tab.title}`
                      : tab.title;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        setSource('sheets');
                        setSelectedSheetTab(active ? 'all' : tab.key);
                      }}
                      className={`px-2.5 py-1 rounded-lg border font-bold whitespace-nowrap cursor-pointer transition shrink-0 ${
                        active
                          ? 'bg-emerald-400 text-slate-950 border-transparent'
                          : 'bg-slate-900/80 text-slate-200 border-slate-700 hover:border-emerald-500/40'
                      }`}
                    >
                      {label} ({tab.rowCount})
                    </button>
                  );
                })}
              </div>
            )}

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

        {/* Live & Cloud Results */}
        <div className="max-h-[60vh] overflow-y-auto divide-y divide-slate-800/70">
          {totalCount === 0 ? (
            <div className="p-10 text-center space-y-2 text-xs text-slate-400">
              <p>{tr('لا توجد نتائج مطابقة للبحث الحالي.', 'No matching records found.')}</p>
              {!cloudIndex && (
                <p className="text-[11px] text-slate-500">
                  {tr(
                    'جرّب الضغط على «بحث في Google Sheets و Drive» للبحث في الأرشيف والنسخ الاحتياطية.',
                    'Try clicking "Search Sheets & Drive" to include archived cloud records.',
                  )}
                </p>
              )}
            </div>
          ) : (
            <>
              {/* School Suppliers Directory */}
              {supplierMatches.length > 0 && (
                <div className="p-3 space-y-1.5">
                  <div className="px-1 flex items-center justify-between gap-2 text-[11px] font-black text-amber-300">
                    <span className="flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5" />
                      <span>
                        {tr('موردين المدرسة', 'School Suppliers')} ({supplierMatches.length})
                      </span>
                    </span>
                  </div>
                  {supplierMatches.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-xl bg-amber-950/15 border border-amber-500/25 hover:border-amber-400/45 px-3 py-2.5 flex flex-wrap items-start justify-between gap-2 transition"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold text-white">{s.name}</span>
                          {s.description && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-200 border border-amber-500/30">
                              {s.description}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-300">
                          {s.phone && (
                            <span className="inline-flex items-center gap-1 font-mono tabular-nums text-teal-300">
                              <Phone className="w-3 h-3 shrink-0" />
                              <span dir="ltr">{s.phone}</span>
                            </span>
                          )}
                          {s.notes && (
                            <span className="text-slate-400">{s.notes}</span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1 shrink-0">
                        {s.idFrontUrl && (
                          <a
                            href={s.idFrontUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/30 border border-sky-400/35 text-sky-200 text-[10px] font-bold inline-flex items-center gap-1 transition"
                            title={tr('فتح وش البطاقة في Google Drive', 'Open Front ID in Drive')}
                          >
                            <CreditCard className="w-3 h-3" />
                            <span>{tr('وش البطاقة', 'Front ID')}</span>
                          </a>
                        )}
                        {s.idBackUrl && (
                          <a
                            href={s.idBackUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2 py-1 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/30 border border-indigo-400/35 text-indigo-200 text-[10px] font-bold inline-flex items-center gap-1 transition"
                            title={tr('فتح ظهر البطاقة في Google Drive', 'Open Back ID in Drive')}
                          >
                            <CreditCard className="w-3 h-3" />
                            <span>{tr('ظهر البطاقة', 'Back ID')}</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            openPrintSingle({
                              sourceLabel: 'موردين المدرسة',
                              category: s.description || 'مورد',
                              title: s.name,
                              details: [
                                { label: 'الاسم', value: s.name },
                                { label: 'الوصف / الجهة', value: s.description || '—' },
                                ...(s.phone ? [{ label: 'رقم التليفون / الموعد', value: s.phone }] : []),
                                ...(s.notes ? [{ label: 'ملاحظات', value: s.notes }] : []),
                                ...(s.idFrontUrl ? [{ label: 'رابط وش البطاقة (Drive)', value: s.idFrontUrl }] : []),
                                ...(s.idBackUrl ? [{ label: 'رابط ظهر البطاقة (Drive)', value: s.idBackUrl }] : []),
                              ],
                            })
                          }
                          className="p-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/30 transition cursor-pointer"
                          title={tr('طباعة بيانات المورد', 'Print supplier details')}
                          aria-label={tr('طباعة', 'Print')}
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Google Sheets Results */}
              {sheetMatches.length > 0 && (
                <div className="p-3 space-y-1.5">
                  <div className="px-1 flex items-center justify-between gap-2 text-[11px] font-black text-emerald-300">
                    <span className="flex items-center gap-1.5">
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>
                        {tr('نتائج Google Sheets', 'Google Sheets Results')}{' '}
                        {allSheetMatches.length > sheetMatches.length
                          ? `(${sheetMatches.length} / ${allSheetMatches.length})`
                          : `(${sheetMatches.length})`}
                      </span>
                    </span>
                    {cloudIndex?.sheetsUrl && (
                      <a
                        href={cloudIndex.sheetsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] font-bold text-emerald-200 hover:underline inline-flex items-center gap-1"
                      >
                        <span>{tr('فتح الشيت', 'Open Sheet')}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  {sheetMatches.map(renderCloudCard)}
                </div>
              )}

              {/* Google Drive Results (files + latest JSON backup records) */}
              {driveMatches.length > 0 && (
                <div className="p-3 space-y-1.5">
                  <div className="px-1 flex items-center justify-between gap-2 text-[11px] font-black text-sky-300">
                    <span className="flex items-center gap-1.5">
                      <HardDrive className="w-3.5 h-3.5" />
                      <span>
                        {tr('نتائج Google Drive والأرشيف', 'Google Drive & Backup Results')} ({driveMatches.length})
                      </span>
                    </span>
                    {cloudIndex?.driveFolderUrl && (
                      <a
                        href={cloudIndex.driveFolderUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] font-bold text-sky-200 hover:underline inline-flex items-center gap-1"
                      >
                        <FolderOpen className="w-3 h-3" />
                        <span>{tr('فتح المجلد', 'Open Folder')}</span>
                      </a>
                    )}
                  </div>
                  {driveMatches.map(renderCloudCard)}
                </div>
              )}

              {/* Local App: Permits */}
              {localResults.matchedPermits.length > 0 && (
                <div className="p-3 space-y-1.5">
                  <div className="px-1 text-[11px] font-black text-sky-300 flex items-center gap-1.5">
                    <Car className="w-3.5 h-3.5" />
                    <span>
                      {hasQuery
                        ? tr('الزوار والعمال والسيارات (مباشر)', 'Visitors, Workers & Vehicles')
                        : tr('متواجدون بالداخل حالياً', 'Currently Inside Campus')}
                    </span>
                  </div>
                  {localResults.matchedPermits.map((p) => (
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
                          {translateGateName(p.gate, isEn)} · {p.dateKey} · {p.entryTime}
                        </div>
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            openPrintSingle({
                              sourceLabel: 'التطبيق',
                              category: PERMIT_CATEGORY_LABELS[p.category],
                              title: p.fullName,
                              dateKey: p.dateKey,
                              details: [
                                { label: 'البوابة', value: p.gate },
                                { label: 'وقت الدخول', value: p.entryTime },
                                ...(p.exitTime ? [{ label: 'وقت الخروج', value: p.exitTime }] : []),
                                ...(p.badgeNumber ? [{ label: 'البادج', value: p.badgeNumber }] : []),
                                ...(p.idNumber ? [{ label: 'رقم الهوية', value: p.idNumber }] : []),
                                ...(p.phone ? [{ label: 'الهاتف', value: p.phone }] : []),
                                ...(p.vehiclePlate ? [{ label: 'اللوحة', value: p.vehiclePlate }] : []),
                                ...(p.companyOrRelation ? [{ label: 'الجهة', value: p.companyOrRelation }] : []),
                                ...(p.purpose ? [{ label: 'الغرض', value: p.purpose }] : []),
                                ...(p.notes ? [{ label: 'ملاحظات', value: p.notes }] : []),
                              ],
                            })
                          }
                          className="p-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/30 transition cursor-pointer"
                          title={tr('طباعة', 'Print')}
                        >
                          <Printer className="w-3.5 h-3.5" />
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
                            className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500 text-amber-200 hover:text-slate-950 border border-amber-500/35 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition disabled:opacity-50"
                          >
                            <LogOut className="w-3 h-3" />
                            <span>{tr('خروج سريع', 'Quick Exit')}</span>
                          </button>
                        ) : (
                          <span className="text-[10px] font-bold text-slate-500">
                            {p.status === 'exited' ? tr('غادر', 'Exited') : tr('ملغي', 'Cancelled')}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Local App: Security & Police Shifts */}
              {localResults.matchedSecurityShifts.length > 0 && (
                <div className="p-3 space-y-1.5">
                  <div className="px-1 text-[11px] font-black text-sky-300 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5" />
                    <span>{tr('الأمن والشرطة', 'Security & Police')}</span>
                  </div>
                  {localResults.matchedSecurityShifts.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-xl bg-slate-950/70 border border-slate-800 px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate('security_service');
                          stopCamera();
                          onClose();
                        }}
                        className={`min-w-0 flex-1 ${isEn ? 'text-left' : 'text-right'} cursor-pointer`}
                      >
                        <div className="text-xs font-bold text-white truncate">{s.personName}</div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {SECURITY_UNIT_LABELS[s.unit]} · {s.postOrGate} · {s.dateKey} · {s.startTime}
                          {s.endTime ? ` - ${s.endTime}` : ''}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openPrintSingle({
                            sourceLabel: 'التطبيق',
                            category: SECURITY_UNIT_LABELS[s.unit],
                            title: s.personName,
                            dateKey: s.dateKey,
                            details: [
                              { label: 'الجهة', value: SECURITY_UNIT_LABELS[s.unit] },
                              { label: 'نقطة الخدمة', value: s.postOrGate },
                              { label: 'وقت البدء', value: s.startTime },
                              ...(s.endTime ? [{ label: 'وقت الانتهاء', value: s.endTime }] : []),
                              ...(s.notes ? [{ label: 'ملاحظات', value: s.notes }] : []),
                            ],
                          })
                        }
                        className="p-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/30 transition cursor-pointer shrink-0"
                        title={tr('طباعة', 'Print')}
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Local App: Keys */}
              {localResults.matchedKeys.length > 0 && (
                <div className="p-3 space-y-1.5">
                  <div className="px-1 text-[11px] font-black text-amber-300 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>{tr('المفاتيح والعهد', 'Security Keys')}</span>
                  </div>
                  {localResults.matchedKeys.map((k) => (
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
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            openPrintSingle({
                              sourceLabel: 'التطبيق',
                              category: 'المفاتيح والعهد',
                              title: `${k.keyCode} — ${k.roomName}`,
                              details: [
                                { label: 'المبنى', value: k.building },
                                { label: 'الحالة', value: k.status === 'checked_out' ? 'مصروف' : 'متاح' },
                                { label: 'المستلم الحالي', value: k.currentHolder || '—' },
                                ...(k.checkedOutAt ? [{ label: 'وقت الصرف', value: k.checkedOutAt }] : []),
                              ],
                            })
                          }
                          className="p-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/30 transition cursor-pointer"
                          title={tr('طباعة', 'Print')}
                        >
                          <Printer className="w-3.5 h-3.5" />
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
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 text-emerald-200 hover:text-slate-950 border border-emerald-500/35 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition disabled:opacity-50"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>{tr('رد سريع', 'Return')}</span>
                          </button>
                        ) : (
                          <span className="text-[10px] font-bold text-emerald-400">
                            {tr('متاح', 'Available')}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Local App: Attendance */}
              {localResults.matchedAttendance.length > 0 && (
                <div className="p-3 space-y-1.5">
                  <div className="px-1 text-[11px] font-black text-teal-300 flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>{tr('سجل حضور الموظفين', 'Staff Attendance')}</span>
                  </div>
                  {localResults.matchedAttendance.map((a) => (
                    <div
                      key={a.id}
                      className="rounded-xl bg-slate-950/70 border border-slate-800 px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate('attendance');
                          stopCamera();
                          onClose();
                        }}
                        className={`min-w-0 flex-1 ${isEn ? 'text-left' : 'text-right'} cursor-pointer`}
                      >
                        <div className="text-xs font-bold text-white truncate">{a.personName}</div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {a.department} · {translateGateName(a.gate, isEn)} · {a.dateKey}
                        </div>
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-mono text-[11px] font-bold text-teal-300">
                          {a.checkInTime}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            openPrintSingle({
                              sourceLabel: 'التطبيق',
                              category: 'حضور وانصراف',
                              title: a.personName,
                              dateKey: a.dateKey,
                              details: [
                                { label: 'القسم', value: a.department },
                                { label: 'البوابة', value: a.gate },
                                { label: 'الحضور', value: a.checkInTime },
                                ...(a.checkOutTime ? [{ label: 'الانصراف', value: a.checkOutTime }] : []),
                                ...(a.isLate ? [{ label: 'التأخير (د)', value: String(a.lateMinutes) }] : []),
                                ...(a.notes ? [{ label: 'ملاحظات', value: a.notes }] : []),
                              ],
                            })
                          }
                          className="p-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/30 transition cursor-pointer"
                          title={tr('طباعة', 'Print')}
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Local App: Incidents */}
              {localResults.matchedIncidents.length > 0 && (
                <div className="p-3 space-y-1.5">
                  <div className="px-1 text-[11px] font-black text-red-300 flex items-center gap-1.5">
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>{tr('البلاغات', 'Incidents')}</span>
                  </div>
                  {localResults.matchedIncidents.map((inc) => (
                    <div
                      key={inc.id}
                      className="rounded-xl bg-slate-950/70 border border-slate-800 px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate('keys_patrols');
                          stopCamera();
                          onClose();
                        }}
                        className={`min-w-0 flex-1 ${isEn ? 'text-left' : 'text-right'} cursor-pointer`}
                      >
                        <div className="text-xs font-bold text-white truncate">{inc.title}</div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {translateGateName(inc.zone, isEn)} · {inc.dateKey} ·{' '}
                          {isEn ? SEVERITY_LABELS_EN[inc.severity] : SEVERITY_LABELS[inc.severity]}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openPrintSingle({
                            sourceLabel: 'التطبيق',
                            category: 'بلاغ أمني',
                            title: inc.title,
                            dateKey: inc.dateKey,
                            details: [
                              { label: 'المنطقة', value: inc.zone },
                              { label: 'الخطورة', value: SEVERITY_LABELS[inc.severity] },
                              { label: 'الوقت', value: inc.timeStr },
                              { label: 'الوصف', value: inc.description },
                              ...(inc.actionTaken ? [{ label: 'الإجراء المتخذ', value: inc.actionTaken }] : []),
                              { label: 'مسجل بواسطة', value: inc.recordedByName },
                            ],
                          })
                        }
                        className="p-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/30 transition cursor-pointer shrink-0"
                        title={tr('طباعة', 'Print')}
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Local App: Residents, Resident Logs, Reports, Handovers, Custodies */}
              {(localResults.matchedResidents.length > 0 ||
                localResults.matchedResidentLogs.length > 0 ||
                localResults.matchedReports.length > 0 ||
                localResults.matchedHandovers.length > 0 ||
                localResults.matchedCustodies.length > 0) && (
                <div className="p-3 space-y-1.5">
                  <div className="px-1 text-[11px] font-black text-purple-300">
                    {tr('سجلات إضافية مطابقة من التطبيق', 'More Matching App Records')}
                  </div>
                  {localResults.matchedResidents.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl bg-slate-950/70 border border-slate-800 px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate('vehicles');
                          stopCamera();
                          onClose();
                        }}
                        className={`min-w-0 flex-1 ${isEn ? 'text-left' : 'text-right'} cursor-pointer`}
                      >
                        <div className="text-xs font-bold text-white truncate">{r.fullName}</div>
                        <div className="text-[11px] text-slate-400 truncate">
                          مقيم · {r.unitOrDept || r.vehiclePlate || '—'}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openPrintSingle({
                            sourceLabel: 'التطبيق',
                            category: 'دليل المقيمين',
                            title: r.fullName,
                            details: [
                              ...(r.unitOrDept ? [{ label: 'المبنى / الشقة', value: r.unitOrDept }] : []),
                              ...(r.phone ? [{ label: 'الهاتف', value: r.phone }] : []),
                              ...(r.vehiclePlate ? [{ label: 'رقم اللوحة', value: r.vehiclePlate }] : []),
                              ...(r.notes ? [{ label: 'ملاحظات', value: r.notes }] : []),
                            ],
                          })
                        }
                        className="p-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/30 transition cursor-pointer shrink-0"
                        title={tr('طباعة', 'Print')}
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  {localResults.matchedResidentLogs.map((l) => (
                    <div
                      key={l.id}
                      className="rounded-xl bg-slate-950/70 border border-slate-800 px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate('vehicles');
                          stopCamera();
                          onClose();
                        }}
                        className={`min-w-0 flex-1 ${isEn ? 'text-left' : 'text-right'} cursor-pointer`}
                      >
                        <div className="text-xs font-bold text-white truncate">{l.residentName}</div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {RESIDENT_MOVEMENT_LABELS[l.movementType]} · {l.dateKey} · {l.exitTime}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openPrintSingle({
                            sourceLabel: 'التطبيق',
                            category: 'حركة المقيمين',
                            title: l.residentName,
                            dateKey: l.dateKey,
                            details: [
                              { label: 'نوع الحركة', value: RESIDENT_MOVEMENT_LABELS[l.movementType] },
                              { label: 'وقت الخروج', value: l.exitTime },
                              ...(l.destination ? [{ label: 'الجهة', value: l.destination }] : []),
                              ...(l.returnDateKey ? [{ label: 'العودة', value: `${l.returnDateKey} ${l.returnTime || ''}`.trim() }] : []),
                              ...(l.notes ? [{ label: 'ملاحظات', value: l.notes }] : []),
                            ],
                          })
                        }
                        className="p-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/30 transition cursor-pointer shrink-0"
                        title={tr('طباعة', 'Print')}
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  {localResults.matchedReports.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl bg-slate-950/70 border border-slate-800 px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate('forms_print');
                          stopCamera();
                          onClose();
                        }}
                        className={`min-w-0 flex-1 ${isEn ? 'text-left' : 'text-right'} cursor-pointer`}
                      >
                        <div className="text-xs font-bold text-white truncate">
                          {OFFICIAL_REPORT_LABELS[r.reportType]} {r.docNumber ? `#${r.docNumber}` : ''}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {r.dateKey} · {r.partyPrimary || r.officerName || '—'}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openPrintSingle({
                            sourceLabel: 'التطبيق',
                            category: OFFICIAL_REPORT_LABELS[r.reportType],
                            title: r.docNumber ? `${OFFICIAL_REPORT_LABELS[r.reportType]} #${r.docNumber}` : OFFICIAL_REPORT_LABELS[r.reportType],
                            dateKey: r.dateKey,
                            details: [
                              ...(r.officerName ? [{ label: 'ضابط الأمن', value: r.officerName }] : []),
                              ...(r.partyPrimary ? [{ label: 'الطرف الأول', value: r.partyPrimary }] : []),
                              ...(r.partySecondary ? [{ label: 'الطرف الثاني', value: r.partySecondary }] : []),
                              ...(r.notes ? [{ label: 'ملاحظات', value: r.notes }] : []),
                            ],
                          })
                        }
                        className="p-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/30 transition cursor-pointer shrink-0"
                        title={tr('طباعة', 'Print')}
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  {localResults.matchedHandovers.map((h) => (
                    <div
                      key={h.id}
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
                          {h.gate} — {h.shift}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {h.dateKey} · {h.handedOverBy} → {h.receivedBy}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openPrintSingle({
                            sourceLabel: 'التطبيق',
                            category: 'أحوال وتسليم البوابات',
                            title: `${h.gate} — ${h.shift}`,
                            dateKey: h.dateKey,
                            details: [
                              { label: 'المسلِّم', value: h.handedOverBy },
                              { label: 'المستلِم', value: h.receivedBy },
                              { label: 'الحالة والتفاصيل', value: h.statusDetails },
                              ...(h.custodyItems ? [{ label: 'العهدة', value: h.custodyItems }] : []),
                            ],
                          })
                        }
                        className="p-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/30 transition cursor-pointer shrink-0"
                        title={tr('طباعة', 'Print')}
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  {localResults.matchedCustodies.map((c) => (
                    <div
                      key={c.id}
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
                        <div className="text-xs font-bold text-white truncate">{c.description}</div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {GATE_CUSTODY_TYPE_LABELS[c.custodyType]} · {c.gate} · {c.dateKey}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openPrintSingle({
                            sourceLabel: 'التطبيق',
                            category: 'عهد البوابات',
                            title: c.description,
                            dateKey: c.dateKey,
                            details: [
                              { label: 'النوع', value: GATE_CUSTODY_TYPE_LABELS[c.custodyType] },
                              { label: 'البوابة', value: c.gate },
                              ...(c.fromPerson ? [{ label: 'استُلمت من', value: c.fromPerson }] : []),
                              ...(c.deliveredTo ? [{ label: 'سُلِّمت إلى', value: c.deliveredTo }] : []),
                              ...(c.notes ? [{ label: 'ملاحظات', value: c.notes }] : []),
                            ],
                          })
                        }
                        className="p-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/30 transition cursor-pointer shrink-0"
                        title={tr('طباعة', 'Print')}
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                    </div>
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
