import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Archive,
  ArrowLeftRight,
  Car,
  CarFront,
  Clock,
  FileSpreadsheet,
  Flame,
  GraduationCap,
  HardHat,
  History,
  ClipboardCheck,
  Home,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MonitorDown,
  PartyPopper,
  Printer,
  Radio,
  Search,
  Settings,
  ShieldCheck,
  Siren,
  UserCheck,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  auth,
  clearDriveAccessToken,
  createSafeId,
  db,
  emailToAccessId,
  getCachedDriveToken,
  googleLoginProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from './lib/firebase';
import {
  formatAttendanceRow,
  formatFireAlarmRow,
  formatGateCustodyRow,
  formatGateHandoverRow,
  formatIncidentRow,
  formatKeyLogRow,
  formatKeyRow,
  formatOfficialReportRow,
  formatPatrolRow,
  formatPermitRow,
  formatRegularVisitorRow,
  formatResidentLogRow,
  formatResidentRow,
  formatRosterRow,
  formatSchoolEventRow,
  formatSecurityShiftRow,
  getAttendanceTabKey,
  getRosterTabKey,
  getSavedSpreadsheetUrl,
  syncAllToGoogleSheets,
  upsertSheetRowIfConnected,
} from './lib/googleSheets';
import { SCHOOL_SUPPLIERS } from './lib/defaultSuppliers';
import {
  DEFAULT_EVENT_IDS,
  getUpcomingReminders,
  mergeSchoolEvents,
} from './lib/defaultEvents';
import { initializeCampusDefaults } from './lib/seedData';
import { computeLateMinutes, getCairoParts } from './lib/time';
import {
  buildVehicleMissionReason,
  findCheckedInPeopleForVehicleTrip,
  namesMatchTolerant,
} from './lib/smartLinks';
import {
  BOOTSTRAPPED_ADMIN_EMAILS,
  clampInt,
  clampStr,
  CONTROL_ROOM_EMAIL,
  DEFAULT_SETTINGS,
  isWorkerRoleType,
  ORG_ID,
  SECURITY_DIRECTOR_EMAIL,
  STATION_GATE_LABELS,
  VALIDATION,
  type ActiveOperator,
  type AppTab,
  type AttendanceGroup,
  type AttendanceRecord,
  type AttendanceRoleType,
  type CampusSettings,
  EVENT_STATUS_LABELS,
  FIRE_ALARM_STATUS_LABELS,
  type ControlRoomAccessDoc,
  type ControlRoomAccessRole,
  type FireAlarmRecord,
  type FireAlarmStatus,
  type SchoolEvent,
  type SchoolEventStatus,
  type GateCondition,
  type GateCustody,
  type GateCustodyType,
  type GateHandover,
  type GateInstruction,
  type GateInstructionPriority,
  type GateInstructionTarget,
  type GatePermit,
  type GateSession,
  type IncidentReport,
  type IncidentSeverity,
  type KeyLog,
  type MemberDoc,
  type MemberRole,
  type OfficialReport,
  type OfficialReportItem,
  type OfficialReportType,
  type PatrolResult,
  type PatrolRound,
  type PermitCategory,
  type RegularVisitor,
  type ResidentLog,
  type ResidentRecord,
  type ResidentStatus,
  type RosterPerson,
  type SecurityKey,
  type SecurityShift,
  SOS_CATEGORY_LABELS,
  type SosAlert,
  type SosAlertCategory,
  type StationId,
  type StudentOverrideDoc,
  type TeamProfile,
  type ToastMessage,
} from './types';
import { SchutzLogo } from './components/SchutzLogo';
import { LoginScreen } from './components/LoginScreen';
import { ConfirmModal, ToastContainer, WhatsAppModal } from './components/FeedbackUI';
import { DashboardTab } from './components/DashboardTab';
import { AttendanceTab } from './components/AttendanceTab';
import { SecurityServiceTab, type SecurityShiftPayload } from './components/SecurityServiceTab';
import { PermitsGatesTab } from './components/PermitsGatesTab';
import { VehiclesTab } from './components/VehiclesTab';
import { ResidentsTab, type ResidentFormPayload } from './components/ResidentsTab';
import { StudentsTab } from './components/StudentsTab';
import { FireAlarmsTab, type FireAlarmPayload } from './components/FireAlarmsTab';
import { EventsTab, type SchoolEventPayload } from './components/EventsTab';
import { UpcomingEventsBanner } from './components/UpcomingEventsBanner';
import type { ResidentMovementFormPayload } from './components/ResidentMovementView';
import { KeysPatrolsTab } from './components/KeysPatrolsTab';
import { GateHandoverTab } from './components/GateHandoverTab';
import { FormsPrintTab } from './components/FormsPrintTab';
import { ArchiveTab } from './components/ArchiveTab';
import { AdminTab } from './components/AdminTab';
import { GoogleSheetsModal } from './components/GoogleSheetsModal';
import {
  deleteDriveFile,
  downloadDriveBackupJson,
  listDriveBackups,
  uploadFullBackupToDrive,
  uploadIdCardPhotosToDrive,
  uploadIncidentPhotosToDrive,
  type DriveFileSummary,
  type FullDriveBackupPayload,
} from './lib/googleDrive';
import {
  LanguageToggle,
  translateGateName,
  translateRoleLabel,
  useLang,
} from './lib/i18n';
import { buildActivityLogEntries } from './lib/activityLog';
import { ActivityLogTab } from './components/ActivityLogTab';
import { AppDownloadPanel } from './components/AppDownloadPanel';
import { BottomQuickBar } from './components/BottomQuickBar';
import { QuickSearchModal } from './components/QuickSearchModal';
import { useOnlineStatus, usePWAInstall } from './lib/usePWAInstall';
import { SplashScreen } from './components/SplashScreen';
import { SosTriggerModal } from './components/SosButtonModal';
import { ControlRoomAlertBanner } from './components/ControlRoomAlertBanner';
import { ShiftHandoverReportModal } from './components/ShiftHandoverReportModal';
import { GateInstructionsBanner } from './components/GateInstructionsBanner';
import { GateInstructionsModal } from './components/GateInstructionsModal';
import {
  getAlertSoundEnabled,
  playSosAlertSound,
  playSoundTestChime,
  playWarningChime,
  setAlertSoundEnabled,
} from './lib/alertSound';

interface ConfirmState {
  open: boolean;
  title: string;
  message: string;
  onConfirm: () => Promise<void> | void;
}

export default function App() {
  const { isEn, tr } = useLang();
  const [connectionState, setConnectionState] = useState<'checking' | 'connected' | 'offline'>('checking');
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [accessChecked, setAccessChecked] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [hasControlRoomGrant, setHasControlRoomGrant] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [memberProfile, setMemberProfile] = useState<MemberDoc | null>(null);

  const [gateSession, setGateSession] = useState<GateSession | null>(() => {
    try {
      const raw = localStorage.getItem('schutz_gate_session');
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<GateSession>;
        if (
          typeof parsed?.name === 'string' &&
          parsed.name.trim().length >= 2 &&
          (parsed.stationId === 'main_gate' ||
            parsed.stationId === 'nursery_gate' ||
            parsed.stationId === 'workers_gate' ||
            parsed.stationId === 'garage_gate' ||
            parsed.stationId === 'control_room')
        ) {
          return {
            name: parsed.name.trim().slice(0, 100),
            stationId: parsed.stationId,
            enteredAt: typeof parsed.enteredAt === 'string' ? parsed.enteredAt : '',
          };
        }
      }
    } catch {
      // ignore storage errors
    }
    return null;
  });

  const [activeTab, setActiveTab] = useState<AppTab>(() => {
    if (gateSession && gateSession.stationId !== 'control_room') {
      return 'attendance';
    }
    return 'dashboard';
  });
  const [activeStation, setActiveStation] = useState<StationId>(() => {
    if (gateSession) return gateSession.stationId;
    try {
      const saved = localStorage.getItem('schutz_active_station');
      if (
        saved === 'main_gate' ||
        saved === 'nursery_gate' ||
        saved === 'workers_gate' ||
        saved === 'garage_gate' ||
        saved === 'control_room'
      ) {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'control_room';
  });
  const [lastTabByGroup, setLastTabByGroup] = useState<Record<string, AppTab>>({});
  const [workersHandoverFocus, setWorkersHandoverFocus] = useState<'keys_only' | 'handover_only'>('keys_only');
  const [localCompanyNames, setLocalCompanyNames] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem('schutz_company_security_names');
      if (!raw) return {};
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, string>;
      }
    } catch {
      // ignore storage errors
    }
    return {};
  });
  const [cairoNow, setCairoNow] = useState(() => getCairoParts());

  // Firestore Collections State
  const [settings, setSettings] = useState<CampusSettings>({
    ...DEFAULT_SETTINGS,
    updatedByUid: '',
  });
  const [hasCampusSettings, setHasCampusSettings] = useState(false);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [permits, setPermits] = useState<GatePermit[]>([]);
  const [keys, setKeys] = useState<SecurityKey[]>([]);
  const [keyLogs, setKeyLogs] = useState<KeyLog[]>([]);
  const [patrols, setPatrols] = useState<PatrolRound[]>([]);
  const [handovers, setHandovers] = useState<GateHandover[]>([]);
  const [gateCustodies, setGateCustodies] = useState<GateCustody[]>([]);
  const [incidents, setIncidents] = useState<IncidentReport[]>([]);
  const [teamProfiles, setTeamProfiles] = useState<TeamProfile[]>([]);
  const [roster, setRoster] = useState<RosterPerson[]>([]);
  const [regularVisitors, setRegularVisitors] = useState<RegularVisitor[]>([]);
  const [residents, setResidents] = useState<ResidentRecord[]>([]);
  const [residentLogs, setResidentLogs] = useState<ResidentLog[]>([]);
  const [securityShifts, setSecurityShifts] = useState<SecurityShift[]>([]);
  const [studentOverrides, setStudentOverrides] = useState<StudentOverrideDoc[]>([]);
  const [officialReports, setOfficialReports] = useState<OfficialReport[]>([]);
  const [members, setMembers] = useState<MemberDoc[]>([]);
  const [controlRoomList, setControlRoomList] = useState<ControlRoomAccessDoc[]>([]);
  const [sosAlerts, setSosAlerts] = useState<SosAlert[]>([]);
  const [gateInstructions, setGateInstructions] = useState<GateInstruction[]>([]);
  const [fireAlarms, setFireAlarms] = useState<FireAlarmRecord[]>([]);
  const [schoolEventOverrides, setSchoolEventOverrides] = useState<SchoolEvent[]>([]);
  const [instructionsModalOpen, setInstructionsModalOpen] = useState(false);
  const [sosModalOpen, setSosModalOpen] = useState(false);
  const [sendingSos, setSendingSos] = useState(false);
  const [shiftReportOpen, setShiftReportOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => getAlertSoundEnabled());
  const [bootSplashDone, setBootSplashDone] = useState(false);
  const [gateSplash, setGateSplash] = useState<{ title: string; subtitle: string } | null>(null);

  const sosInitRef = useRef(false);
  const seenSosIdsRef = useRef<Set<string>>(new Set());
  const incInitRef = useRef(false);
  const seenIncIdsRef = useRef<Set<string>>(new Set());
  const instInitRef = useRef(false);
  const seenInstIdsRef = useRef<Set<string>>(new Set());
  const fireInitRef = useRef(false);
  const seenFireIdsRef = useRef<Set<string>>(new Set());
  const isControlRoomViewRef = useRef(false);
  const effectiveStationRef = useRef<StationId>('main_gate');

  // Active Shift Operator (for quick gate switching on shared tablets)
  const [selectedProfileId, setSelectedProfileId] = useState<string>('');

  // UI Feedback
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmState>({
    open: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });
  const [waOpen, setWaOpen] = useState(false);
  const [sheetsModalOpen, setSheetsModalOpen] = useState(false);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [quickSearchStartScanner, setQuickSearchStartScanner] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 36);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const { isInstallable: pwaInstallable, isInstalled: pwaInstalled } = usePWAInstall();
  const isOnline = useOnlineStatus();
  const [sheetsSyncing, setSheetsSyncing] = useState(false);
  const [driveBackingUp, setDriveBackingUp] = useState(false);
  const [loadingDriveBackups, setLoadingDriveBackups] = useState(false);
  const [driveFolderUrl, setDriveFolderUrl] = useState<string | null>(null);
  const [driveBackups, setDriveBackups] = useState<DriveFileSummary[]>([]);
  const [autoDriveBackup, setAutoDriveBackup] = useState<boolean>(() => {
    try {
      return localStorage.getItem('schutz_auto_drive_backup') !== 'false';
    } catch {
      return true;
    }
  });
  const [sheetUrl, setSheetUrl] = useState<string | null>(() => getSavedSpreadsheetUrl());
  const [vehiclePrefill, setVehiclePrefill] = useState<{
    fullName: string;
    unitOrDept: string;
    subTab?: 'traffic' | 'registry';
  } | null>(null);

  const pushToast = useCallback((type: ToastMessage['type'], text: string) => {
    const id = createSafeId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Live Cairo Clock
  useEffect(() => {
    const timer = window.setInterval(() => {
      setCairoNow(getCairoParts());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Startup Firestore connectivity validation (with automatic recovery on reconnect)
  useEffect(() => {
    let active = true;
    const runCheck = () => {
      testConnection().then((ok) => {
        if (active) setConnectionState(ok ? 'connected' : 'offline');
      });
    };
    runCheck();
    window.addEventListener('online', runCheck);
    return () => {
      active = false;
      window.removeEventListener('online', runCheck);
    };
  }, []);

  // Auth State Listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        clearDriveAccessToken();
        setIsAdmin(false);
        setHasControlRoomGrant(false);
        setControlRoomList([]);
        setIsAuthorized(false);
        setMemberProfile(null);
        setAccessChecked(true);
        return;
      }

      setAccessChecked(false);
      const email = nextUser.email?.toLowerCase() || '';
      let verified = nextUser.emailVerified;

      if (nextUser.isAnonymous) {
        clearDriveAccessToken();
        setIsAdmin(false);
        setHasControlRoomGrant(false);
        setIsAuthorized(true);
        setMemberProfile(null);
        setAccessChecked(true);
        return;
      }

      // If Google sign-in reports emailVerified=false locally, refresh token once to check live claim
      const isGoogleProviderUser = nextUser.providerData.some((p) => p.providerId === 'google.com');
      if (!verified && isGoogleProviderUser) {
        try {
          const tokenResult = await nextUser.getIdTokenResult(true);
          if (tokenResult.claims.email_verified === true) {
            verified = true;
          }
        } catch {
          // keep verified = false
        }
      }

      if (verified && BOOTSTRAPPED_ADMIN_EMAILS.some((e) => e.toLowerCase() === email)) {
        setIsAdmin(true);
        setHasControlRoomGrant(true);
        setIsAuthorized(true);
        setMemberProfile(null);
        setAccessChecked(true);
        return;
      }

      if (!verified) {
        if (isGoogleProviderUser) {
          // Allow non-admin Google-authenticated sessions (e.g. Workspace / non-Gmail accounts)
          // to open Control Room when mode is any_google; admin & allowlist checks strictly stay email_verified-only.
          setIsAdmin(false);
          setHasControlRoomGrant(false);
          setControlRoomList([]);
          setIsAuthorized(true);
          setMemberProfile(null);
          setAccessChecked(true);
          return;
        }
        if (!email) {
          // Stale/malformed session with no email and no verification — clear it so Name + Gate login opens cleanly.
          clearDriveAccessToken();
          setIsAdmin(false);
          setHasControlRoomGrant(false);
          setControlRoomList([]);
          setIsAuthorized(false);
          setMemberProfile(null);
          setAccessChecked(true);
          void signOut(auth).catch(() => {});
          return;
        }
        setIsAdmin(false);
        setHasControlRoomGrant(false);
        setControlRoomList([]);
        setIsAuthorized(false);
        setMemberProfile(null);
        setAccessChecked(true);
        return;
      }

      try {
        const accessId = emailToAccessId(email);
        const [adminSnap, memberSnap, crSnap] = await Promise.all([
          getDoc(doc(db, 'admins', nextUser.uid)),
          getDoc(doc(db, 'members', nextUser.uid)),
          accessId ? getDoc(doc(db, 'control_room_access', accessId)) : Promise.resolve(null),
        ]);

        const adminExists = adminSnap.exists();
        const memData = memberSnap.exists() ? (memberSnap.data() as MemberDoc) : null;
        const crData = crSnap && crSnap.exists() ? (crSnap.data() as ControlRoomAccessDoc) : null;
        const validCrGrant = Boolean(
          crData && crData.active && crData.email.toLowerCase() === email,
        );
        const explicitlyDisabled = Boolean(memData && memData.active === false);

        setIsAdmin(
          adminExists ||
            Boolean(memData && memData.active && memData.role === 'admin') ||
            Boolean(validCrGrant && crData?.role === 'admin'),
        );
        setHasControlRoomGrant(validCrGrant);
        setIsAuthorized(adminExists || validCrGrant || !explicitlyDisabled);
        setMemberProfile(memData);
      } catch (err) {
        console.error('Access lookup failed:', err);
        setIsAdmin(false);
        setHasControlRoomGrant(false);
        setIsAuthorized(true);
        setMemberProfile(null);
      } finally {
        setAccessChecked(true);
      }
    });
    return unsub;
  }, []);

  // Live Firestore Subscriptions (strictly gated on authReady && isAuthorized)
  const uid = user?.uid;
  useEffect(() => {
    if (!authReady || !uid || !isAuthorized) return;

    const unsubs: Array<() => void> = [];

    // Campus settings doc
    unsubs.push(
      onSnapshot(
        doc(db, 'settings', 'campus'),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data() as CampusSettings;
            setSettings({
              ...DEFAULT_SETTINGS,
              ...data,
              gates: Array.isArray(data.gates) && data.gates.length > 0 ? data.gates : DEFAULT_SETTINGS.gates,
              shifts: Array.isArray(data.shifts) && data.shifts.length > 0 ? data.shifts : DEFAULT_SETTINGS.shifts,
            });
            setHasCampusSettings(true);
          } else {
            setHasCampusSettings(false);
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, 'settings/campus'),
      ),
    );

    // Attendance records
    unsubs.push(
      onSnapshot(
        query(collection(db, 'attendance'), where('orgId', '==', ORG_ID), limit(200)),
        (snap) => {
          const rows = snap.docs
            .map((d) => ({ ...(d.data() as Omit<AttendanceRecord, 'id'>), id: d.id }))
            .sort((a, b) => `${b.dateKey} ${b.checkInTime}`.localeCompare(`${a.dateKey} ${a.checkInTime}`));
          setAttendance(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'attendance'),
      ),
    );

    // Gate permits
    unsubs.push(
      onSnapshot(
        query(collection(db, 'permits'), where('orgId', '==', ORG_ID), limit(200)),
        (snap) => {
          const rows = snap.docs
            .map((d) => ({ ...(d.data() as Omit<GatePermit, 'id'>), id: d.id }))
            .sort((a, b) => `${b.dateKey} ${b.entryTime}`.localeCompare(`${a.dateKey} ${a.entryTime}`));
          setPermits(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'permits'),
      ),
    );

    // Keys inventory
    unsubs.push(
      onSnapshot(
        query(collection(db, 'keys'), where('orgId', '==', ORG_ID), limit(300)),
        (snap) => {
          const rows = snap.docs
            .map((d) => ({ ...(d.data() as Omit<SecurityKey, 'id'>), id: d.id }))
            .sort((a, b) => a.keyCode.localeCompare(b.keyCode));
          setKeys(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'keys'),
      ),
    );

    // Key logs
    unsubs.push(
      onSnapshot(
        query(collection(db, 'key_logs'), where('orgId', '==', ORG_ID), limit(120)),
        (snap) => {
          const rows = snap.docs
            .map((d) => ({ ...(d.data() as Omit<KeyLog, 'id'>), id: d.id }))
            .sort((a, b) => `${b.dateKey} ${b.timeStr}`.localeCompare(`${a.dateKey} ${a.timeStr}`));
          setKeyLogs(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'key_logs'),
      ),
    );

    // Patrol rounds
    unsubs.push(
      onSnapshot(
        query(collection(db, 'patrols'), where('orgId', '==', ORG_ID), limit(150)),
        (snap) => {
          const rows = snap.docs
            .map((d) => ({ ...(d.data() as Omit<PatrolRound, 'id'>), id: d.id }))
            .sort((a, b) => `${b.dateKey} ${b.timeStr}`.localeCompare(`${a.dateKey} ${a.timeStr}`));
          setPatrols(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'patrols'),
      ),
    );

    // Gate Status & Shift Handover Log
    unsubs.push(
      onSnapshot(
        query(collection(db, 'gate_handovers'), where('orgId', '==', ORG_ID), limit(120)),
        (snap) => {
          const rows = snap.docs
            .map((d) => ({ ...(d.data() as Omit<GateHandover, 'id'>), id: d.id }))
            .sort((a, b) => `${b.dateKey} ${b.timeStr}`.localeCompare(`${a.dateKey} ${a.timeStr}`));
          setHandovers(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'gate_handovers'),
      ),
    );

    // Gate Shift Custody Log (Cash / Packages / Temporary Items)
    unsubs.push(
      onSnapshot(
        query(collection(db, 'gate_custodies'), where('orgId', '==', ORG_ID), limit(120)),
        (snap) => {
          const rows = snap.docs
            .map((d) => ({ ...(d.data() as Omit<GateCustody, 'id'>), id: d.id }))
            .sort((a, b) =>
              `${b.dateKey} ${b.receivedTime}`.localeCompare(`${a.dateKey} ${a.receivedTime}`),
            );
          setGateCustodies(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'gate_custodies'),
      ),
    );

    // Incidents (with warning sound on newly arrived high/critical open incidents in Control Room)
    unsubs.push(
      onSnapshot(
        query(collection(db, 'incidents'), where('orgId', '==', ORG_ID), limit(120)),
        (snap) => {
          const rows = snap.docs
            .map((d) => ({ ...(d.data() as Omit<IncidentReport, 'id'>), id: d.id }))
            .sort((a, b) => `${b.dateKey} ${b.timeStr}`.localeCompare(`${a.dateKey} ${a.timeStr}`));
          if (incInitRef.current) {
            const hasNewCritical = rows.some(
              (r) =>
                r.status === 'open' &&
                (r.severity === 'high' || r.severity === 'critical') &&
                !seenIncIdsRef.current.has(r.id),
            );
            if (hasNewCritical && isControlRoomViewRef.current) {
              playWarningChime();
            }
          }
          incInitRef.current = true;
          seenIncIdsRef.current = new Set(rows.map((r) => r.id));
          setIncidents(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'incidents'),
      ),
    );

    // Real-time SOS Emergency Alerts
    unsubs.push(
      onSnapshot(
        query(collection(db, 'sos_alerts'), where('orgId', '==', ORG_ID), limit(30)),
        (snap) => {
          const rows = snap.docs
            .map((d) => ({ ...(d.data() as Omit<SosAlert, 'id'>), id: d.id }))
            .sort((a, b) => `${b.dateKey} ${b.timeStr}`.localeCompare(`${a.dateKey} ${a.timeStr}`));
          if (sosInitRef.current) {
            const newActive = rows.filter(
              (a) => a.status === 'active' && !seenSosIdsRef.current.has(a.id),
            );
            if (newActive.length > 0 && isControlRoomViewRef.current) {
              playSosAlertSound();
            }
          }
          sosInitRef.current = true;
          seenSosIdsRef.current = new Set(rows.map((a) => a.id));
          setSosAlerts(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'sos_alerts'),
      ),
    );

    // Live Instant Gate Instructions Board
    unsubs.push(
      onSnapshot(
        query(collection(db, 'gate_instructions'), where('orgId', '==', ORG_ID), limit(30)),
        (snap) => {
          const rows = snap.docs
            .map((d) => ({ ...(d.data() as Omit<GateInstruction, 'id'>), id: d.id }))
            .sort((a, b) => `${b.dateKey} ${b.timeStr}`.localeCompare(`${a.dateKey} ${a.timeStr}`));
          if (instInitRef.current) {
            const st = effectiveStationRef.current;
            const hasNewImportant = rows.some(
              (r) =>
                r.active &&
                (r.priority === 'urgent' || r.priority === 'important') &&
                !seenInstIdsRef.current.has(r.id) &&
                (st === 'control_room' || r.targetGate === 'all' || r.targetGate === st),
            );
            if (hasNewImportant) {
              playWarningChime();
            }
          }
          instInitRef.current = true;
          seenInstIdsRef.current = new Set(rows.map((r) => r.id));
          setGateInstructions(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'gate_instructions'),
      ),
    );

    // Real-time Fire Alarm Log (Loops 1-4)
    unsubs.push(
      onSnapshot(
        query(collection(db, 'fire_alarms'), where('orgId', '==', ORG_ID), limit(200)),
        (snap) => {
          const rows = snap.docs
            .map((d) => ({ ...(d.data() as Omit<FireAlarmRecord, 'id'>), id: d.id }))
            .sort((a, b) => `${b.dateKey} ${b.timeStr}`.localeCompare(`${a.dateKey} ${a.timeStr}`));
          if (fireInitRef.current) {
            const newActive = rows.filter(
              (a) => a.status === 'active' && !seenFireIdsRef.current.has(a.id),
            );
            if (newActive.length > 0 && isControlRoomViewRef.current) {
              playSosAlertSound();
            }
          }
          fireInitRef.current = true;
          seenFireIdsRef.current = new Set(rows.map((a) => a.id));
          setFireAlarms(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'fire_alarms'),
      ),
    );

    // Real-time School Events & Parties Overrides/Custom Entries
    unsubs.push(
      onSnapshot(
        query(collection(db, 'school_events'), where('orgId', '==', ORG_ID), limit(200)),
        (snap) => {
          const rows = snap.docs.map((d) => ({
            ...(d.data() as Omit<SchoolEvent, 'id'>),
            id: d.id,
          }));
          setSchoolEventOverrides(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'school_events'),
      ),
    );

    // Team shift profiles
    unsubs.push(
      onSnapshot(
        query(collection(db, 'team_profiles'), where('orgId', '==', ORG_ID), limit(50)),
        (snap) => {
          const rows = snap.docs.map((d) => ({
            ...(d.data() as Omit<TeamProfile, 'id'>),
            id: d.id,
          }));
          setTeamProfiles(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'team_profiles'),
      ),
    );

    // Fixed Attendance Roster (Staff & Teachers vs Workers)
    unsubs.push(
      onSnapshot(
        query(collection(db, 'roster'), where('orgId', '==', ORG_ID), limit(300)),
        (snap) => {
          const rows = snap.docs.map((d) => ({
            ...(d.data() as Omit<RosterPerson, 'id'>),
            id: d.id,
          }));
          setRoster(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'roster'),
      ),
    );

    // Permanent Daily Visitors (Quick Gate Movement)
    unsubs.push(
      onSnapshot(
        query(collection(db, 'regular_visitors'), where('orgId', '==', ORG_ID), limit(100)),
        (snap) => {
          const rows = snap.docs
            .map((d) => ({
              ...(d.data() as Omit<RegularVisitor, 'id'>),
              id: d.id,
            }))
            .sort((a, b) => {
              const ta = a.createdAt?.toMillis?.() ?? 0;
              const tb = b.createdAt?.toMillis?.() ?? 0;
              return ta - tb;
            });
          setRegularVisitors(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'regular_visitors'),
      ),
    );

    // Residents & Registered Vehicles Directory
    unsubs.push(
      onSnapshot(
        query(collection(db, 'residents'), where('orgId', '==', ORG_ID), limit(300)),
        (snap) => {
          const rows = snap.docs
            .map((d) => ({
              ...(d.data() as Omit<ResidentRecord, 'id'>),
              id: d.id,
            }))
            .sort((a, b) => {
              const ta = a.createdAt?.toMillis?.() ?? 0;
              const tb = b.createdAt?.toMillis?.() ?? 0;
              return tb - ta;
            });
          setResidents(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'residents'),
      ),
    );

    // Resident Exit & Travel Logs
    unsubs.push(
      onSnapshot(
        query(collection(db, 'resident_logs'), where('orgId', '==', ORG_ID), limit(300)),
        (snap) => {
          const rows = snap.docs
            .map((d) => ({
              ...(d.data() as Omit<ResidentLog, 'id'>),
              id: d.id,
            }))
            .sort((a, b) => {
              const ta = a.createdAt?.toMillis?.() ?? 0;
              const tb = b.createdAt?.toMillis?.() ?? 0;
              return tb - ta;
            });
          setResidentLogs(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'resident_logs'),
      ),
    );

    // Company Security & Police Service Duty Shifts
    unsubs.push(
      onSnapshot(
        query(collection(db, 'security_shifts'), where('orgId', '==', ORG_ID), limit(300)),
        (snap) => {
          const rows = snap.docs
            .map((d) => ({
              ...(d.data() as Omit<SecurityShift, 'id'>),
              id: d.id,
            }))
            .sort((a, b) => {
              const ta = a.createdAt?.toMillis?.() ?? 0;
              const tb = b.createdAt?.toMillis?.() ?? 0;
              return tb - ta;
            });
          setSecurityShifts(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'security_shifts'),
      ),
    );

    // Editable Student Overrides & Custom Students
    unsubs.push(
      onSnapshot(
        query(collection(db, 'students'), where('orgId', '==', ORG_ID), limit(300)),
        (snap) => {
          const rows = snap.docs.map((d) => ({
            ...(d.data() as Omit<StudentOverrideDoc, 'id'>),
            id: d.id,
          }));
          setStudentOverrides(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'students'),
      ),
    );

    // Saved Official Reports & Exit Permits
    unsubs.push(
      onSnapshot(
        query(collection(db, 'official_reports'), where('orgId', '==', ORG_ID), limit(150)),
        (snap) => {
          const rows = snap.docs
            .map((d) => ({
              ...(d.data() as Omit<OfficialReport, 'id'>),
              id: d.id,
            }))
            .sort((a, b) => {
              const ta = a.updatedAt?.toMillis?.() ?? a.createdAt?.toMillis?.() ?? 0;
              const tb = b.updatedAt?.toMillis?.() ?? b.createdAt?.toMillis?.() ?? 0;
              return tb - ta;
            });
          setOfficialReports(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'official_reports'),
      ),
    );

    // Admin-only members PII & Control Room allowlist collections
    if (isAdmin) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'members'), limit(50)),
          (snap) => {
            setMembers(snap.docs.map((d) => d.data() as MemberDoc));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'members'),
        ),
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, 'control_room_access'), limit(100)),
          (snap) => {
            const rows = snap.docs
              .map((d) => d.data() as ControlRoomAccessDoc)
              .sort((a, b) => a.email.localeCompare(b.email));
            setControlRoomList(rows);
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'control_room_access'),
        ),
      );
    }

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, uid, isAuthorized, isAdmin]);

  // Live Control Room policy flags from settings/campus
  const controlRoomAccessMode = settings.controlRoomAccessMode ?? 'any_google';
  const allowAnyGoogle = controlRoomAccessMode === 'any_google';
  const isControlRoom =
    Boolean(user?.emailVerified) &&
    (user?.email?.toLowerCase() || '') === CONTROL_ROOM_EMAIL.toLowerCase();
  const isSupervisor = Boolean(
    memberProfile && memberProfile.active && memberProfile.role === 'supervisor',
  );
  const hasVerifiedGoogle = Boolean(user && !user.isAnonymous && user.emailVerified);
  const hasGoogleSession = Boolean(
    user && !user.isAnonymous && user.providerData.some((p) => p.providerId === 'google.com'),
  );
  const isDisabledMember = Boolean(memberProfile && memberProfile.active === false);

  const canAccessControlRoom =
    isAdmin ||
    isControlRoom ||
    isSupervisor ||
    hasControlRoomGrant ||
    (allowAnyGoogle && (hasVerifiedGoogle || hasGoogleSession) && !isDisabledMember);

  const canEditTime =
    isAdmin || (canAccessControlRoom && (settings.controlRoomCanEditTime ?? true));
  const canBroadcastInstructions =
    isAdmin || (canAccessControlRoom && (settings.controlRoomCanBroadcast ?? true));
  const canManageSosAlerts =
    isAdmin || (canAccessControlRoom && (settings.controlRoomCanManageSos ?? true));

  // If a session loses control_room eligibility (e.g. mode switched to allowlist_only), clear it cleanly
  useEffect(() => {
    if (!authReady || !accessChecked || !user || !isAuthorized) return;
    if (gateSession?.stationId === 'control_room' && !canAccessControlRoom) {
      setGateSession(null);
      try {
        localStorage.removeItem('schutz_gate_session');
      } catch {
        // ignore storage errors
      }
      setAuthError(
        controlRoomAccessMode === 'allowlist_only'
          ? 'غرفة التحكم مقيّدة للحسابات المصرح لها فقط. تواصل مع مدير الأمن لإضافة بريدك أو اختر إحدى البوابات الأربع.'
          : 'غرفة التحكم تتطلب تسجيل الدخول بأي بريد Google موثّق. من فضلك اختر غرفة التحكم وسجّل بـ Google.',
      );
    }
  }, [authReady, accessChecked, user, isAuthorized, gateSession, canAccessControlRoom, controlRoomAccessMode]);

  // Determine Active Operator label (prefers the Name + Gate entered at login)
  const activeOperator: ActiveOperator = useMemo(() => {
    const selected =
      gateSession?.stationId === 'control_room'
        ? teamProfiles.find((p) => p.id === selectedProfileId)
        : undefined;
    if (selected) {
      return {
        name: selected.fullName,
        roleLabel: selected.roleLabel,
        gate: selected.gate,
        shift: selected.shift,
      };
    }
    if (gateSession) {
      return {
        name: gateSession.name,
        roleLabel:
          gateSession.stationId === 'control_room'
            ? isAdmin
              ? 'مدير الأمن'
              : 'غرفة التحكم'
            : isSupervisor
              ? 'مشرف وردية'
              : 'ضابط بوابة',
        gate: STATION_GATE_LABELS[gateSession.stationId],
        shift: memberProfile?.shift || settings.shifts[0] || 'الوردية الصباحية',
      };
    }
    if (memberProfile) {
      return {
        name: memberProfile.displayName,
        roleLabel:
          memberProfile.role === 'admin'
            ? 'مدير الأمن'
            : memberProfile.role === 'supervisor'
              ? 'مشرف وردية'
              : 'ضابط بوابة',
        gate: memberProfile.gate,
        shift: memberProfile.shift,
      };
    }
    const currentEmail = user?.email?.toLowerCase() || '';
    if (currentEmail === CONTROL_ROOM_EMAIL.toLowerCase()) {
      return {
        name: 'غرفة التحكم',
        roleLabel: 'غرفة التحكم',
        gate: settings.gates[0] || 'البوابة الرئيسية',
        shift: settings.shifts[0] || 'الوردية الصباحية',
      };
    }
    if (currentEmail === SECURITY_DIRECTOR_EMAIL.toLowerCase()) {
      return {
        name: user?.displayName || 'مدير الأمن',
        roleLabel: 'مدير الأمن',
        gate: settings.gates[0] || 'البوابة الرئيسية',
        shift: settings.shifts[0] || 'الوردية الصباحية',
      };
    }
    return {
      name: user?.displayName || user?.email?.split('@')[0] || (isAdmin ? 'مدير الأمن' : 'ضابط بوابة'),
      roleLabel: isAdmin ? 'مدير الأمن' : 'ضابط بوابة',
      gate: settings.gates[0] || 'البوابة الرئيسية',
      shift: settings.shifts[0] || 'الوردية الصباحية',
    };
  }, [gateSession, teamProfiles, selectedProfileId, memberProfile, user, isAdmin, isSupervisor, settings]);

  const applyGateSession = (name: string, stationId: StationId) => {
    const cleanName = name.trim().slice(0, 100);
    const nextSession: GateSession = {
      name: cleanName,
      stationId,
      enteredAt: new Date().toISOString(),
    };
    setGateSession(nextSession);
    setActiveStation(stationId);
    setActiveTab(stationId === 'control_room' ? 'dashboard' : 'attendance');
    setSelectedProfileId('');
    setGateSplash({
      title: STATION_GATE_LABELS[stationId],
      subtitle: `${cleanName} — ${stationId === 'control_room' ? 'لوحة العمليات والتحكم' : 'جاري فتح البوابة...'}`,
    });
    try {
      localStorage.setItem('schutz_gate_session', JSON.stringify(nextSession));
      localStorage.setItem('schutz_active_station', stationId);
    } catch {
      // ignore storage errors
    }
  };

  const handleToggleAlertSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    setAlertSoundEnabled(next);
    if (next) {
      playSoundTestChime();
      pushToast('success', tr('تم تفعيل صوت التنبيهات في غرفة التحكم', 'Control Room alert sounds enabled'));
    } else {
      pushToast('info', tr('تم كتم صوت التنبيهات', 'Alert sounds muted'));
    }
  };

  const handleSendSos = async (category: SosAlertCategory, note: string) => {
    if (!uid) return;
    setSendingSos(true);
    const id = createSafeId('sos');
    const now = getCairoParts();
    try {
      await setDoc(doc(db, 'sos_alerts', id), {
        orgId: ORG_ID,
        category,
        gate: clampStr(activeOperator.gate || 'البوابة الرئيسية', 100),
        guardName: clampStr(activeOperator.name || 'حارس البوابة', 120),
        note: clampStr(note, 300),
        dateKey: now.dateKey,
        monthKey: now.monthKey,
        timeStr: now.timeStr,
        status: 'active',
        acknowledgedBy: '',
        resolvedBy: '',
        resolvedTime: '',
        recordedByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      pushToast(
        'warning',
        tr(
          `تم إرسال إنذار SOS (${SOS_CATEGORY_LABELS[category].ar}) فوراً لغرفة التحكم`,
          `SOS alert (${SOS_CATEGORY_LABELS[category].en}) sent immediately to Control Room`,
        ),
      );
    } catch (err) {
      pushToast('error', tr('تعذر إرسال إنذار الطوارئ', 'Failed to send SOS alert'));
      handleFirestoreError(err, OperationType.CREATE, `sos_alerts/${id}`);
    } finally {
      setSendingSos(false);
    }
  };

  const handleAcknowledgeSos = async (alert: SosAlert) => {
    try {
      await updateDoc(doc(db, 'sos_alerts', alert.id), {
        status: 'acknowledged',
        acknowledgedBy: clampStr(activeOperator.name || 'غرفة التحكم', 120),
        updatedAt: serverTimestamp(),
      });
      pushToast('info', tr('تم استلام إنذار الطوارئ وجاري التعامل', 'SOS alert acknowledged'));
    } catch (err) {
      pushToast('error', tr('تعذر تحديث حالة الإنذار', 'Failed to update SOS status'));
      handleFirestoreError(err, OperationType.UPDATE, `sos_alerts/${alert.id}`);
    }
  };

  const handleResolveSos = async (alert: SosAlert) => {
    const now = getCairoParts();
    try {
      await updateDoc(doc(db, 'sos_alerts', alert.id), {
        status: 'resolved',
        resolvedBy: clampStr(activeOperator.name || 'غرفة التحكم', 120),
        resolvedTime: now.timeStr,
        updatedAt: serverTimestamp(),
      });
      pushToast('success', tr('تم إنهاء حالة الطوارئ بنجاح', 'SOS alert marked resolved'));
    } catch (err) {
      pushToast('error', tr('تعذر إنهاء حالة الطوارئ', 'Failed to resolve SOS alert'));
      handleFirestoreError(err, OperationType.UPDATE, `sos_alerts/${alert.id}`);
    }
  };

  const handlePublishInstruction = async (payload: {
    title: string;
    message: string;
    priority: GateInstructionPriority;
    targetGate: GateInstructionTarget;
    pinned: boolean;
  }) => {
    if (!uid) return;
    const id = createSafeId('inst');
    const now = getCairoParts();
    try {
      await setDoc(doc(db, 'gate_instructions', id), {
        orgId: ORG_ID,
        title: clampStr(payload.title, 140),
        message: clampStr(payload.message, 600),
        priority: payload.priority,
        targetGate: payload.targetGate,
        active: true,
        pinned: payload.pinned,
        dateKey: now.dateKey,
        timeStr: now.timeStr,
        authorName: clampStr(activeOperator.name || 'غرفة التحكم', 120),
        createdByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      pushToast('success', tr('تم نشر التعليمات الفورية على البوابات', 'Instruction broadcast immediately'));
    } catch (err) {
      pushToast('error', tr('تعذر نشر التعليمات', 'Failed to publish instruction'));
      handleFirestoreError(err, OperationType.CREATE, `gate_instructions/${id}`);
    }
  };

  const handleToggleInstructionActive = async (inst: GateInstruction) => {
    try {
      await updateDoc(doc(db, 'gate_instructions', inst.id), {
        active: !inst.active,
        updatedAt: serverTimestamp(),
      });
      pushToast(
        'info',
        inst.active
          ? tr('تم إيقاف عرض التعميم على البوابات', 'Instruction paused')
          : tr('تم إعادة تفعيل التعميم على البوابات', 'Instruction reactivated'),
      );
    } catch (err) {
      pushToast('error', tr('تعذر تحديث حالة التعليمات', 'Failed to update instruction'));
      handleFirestoreError(err, OperationType.UPDATE, `gate_instructions/${inst.id}`);
    }
  };

  const handleToggleInstructionPinned = async (inst: GateInstruction) => {
    try {
      await updateDoc(doc(db, 'gate_instructions', inst.id), {
        pinned: !inst.pinned,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      pushToast('error', tr('تعذر تحديث التثبيت', 'Failed to update pin'));
      handleFirestoreError(err, OperationType.UPDATE, `gate_instructions/${inst.id}`);
    }
  };

  const handleDeleteInstruction = (inst: GateInstruction) => {
    if (!isAdmin) return;
    setConfirmState({
      open: true,
      title: tr('حذف التعليمات', 'Delete Instruction'),
      message: tr(
        `هل تريد حذف التعميم "${inst.title}" نهائياً؟`,
        `Permanently delete "${inst.title}"?`,
      ),
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        try {
          await deleteDoc(doc(db, 'gate_instructions', inst.id));
          pushToast('success', tr('تم حذف التعليمات', 'Instruction deleted'));
        } catch (err) {
          pushToast('error', tr('تعذر حذف التعليمات', 'Failed to delete instruction'));
          handleFirestoreError(err, OperationType.DELETE, `gate_instructions/${inst.id}`);
        }
      },
    });
  };

  // Auth Actions
  const handleEnterGate = async (name: string, stationId: StationId) => {
    setAuthError(null);
    const cleanName = name.trim().slice(0, 100);
    if (cleanName.length < 2) {
      setAuthError('من فضلك اكتب اسمك بالكامل.');
      return;
    }

    // Control Room requires verified Google Admin / Control Room account
    if (stationId === 'control_room') {
      if (user && isAuthorized && canAccessControlRoom) {
        applyGateSession(cleanName, 'control_room');
        pushToast('success', `مرحباً ${cleanName} — تم فتح ${STATION_GATE_LABELS.control_room}`);
        return;
      }

      setSigningIn(true);
      try {
        const result = await signInWithPopup(auth, googleLoginProvider);
        const signedEmail = result.user.email?.toLowerCase() || '';
        const isGoogleAccount = result.user.providerData.some((p) => p.providerId === 'google.com');
        let verified = result.user.emailVerified;
        if (!verified && isGoogleAccount) {
          try {
            const tokenResult = await result.user.getIdTokenResult(true);
            if (tokenResult.claims.email_verified === true) {
              verified = true;
            }
          } catch {
            // keep false
          }
        }

        const isBootstrapped =
          verified &&
          BOOTSTRAPPED_ADMIN_EMAILS.some((e) => e.toLowerCase() === signedEmail);

        let isBlocked = false;
        let hasCrAccess = isBootstrapped || (verified && signedEmail === CONTROL_ROOM_EMAIL.toLowerCase());
        let liveMode: CampusSettings['controlRoomAccessMode'] = controlRoomAccessMode;
        if (!hasCrAccess && (verified || isGoogleAccount)) {
          try {
            const settingsSnap = await getDoc(doc(db, 'settings', 'campus'));
            if (settingsSnap.exists()) {
              const sData = settingsSnap.data() as Partial<CampusSettings>;
              if (sData.controlRoomAccessMode === 'allowlist_only' || sData.controlRoomAccessMode === 'any_google') {
                liveMode = sData.controlRoomAccessMode;
              }
            }
          } catch {
            // fallback to current state mode
          }

          if (liveMode === 'allowlist_only') {
            if (verified) {
              try {
                const adminSnap = await getDoc(doc(db, 'admins', result.user.uid));
                if (adminSnap.exists()) {
                  hasCrAccess = true;
                }
              } catch {
                // ignore
              }
              if (!hasCrAccess) {
                try {
                  const memberSnap = await getDoc(doc(db, 'members', result.user.uid));
                  const memData = memberSnap.exists() ? (memberSnap.data() as MemberDoc) : null;
                  if (memData && memData.active === false) {
                    isBlocked = true;
                  } else if (memData && memData.active && memData.role === 'supervisor') {
                    hasCrAccess = true;
                  }
                } catch {
                  // ignore
                }
              }
              if (!hasCrAccess && !isBlocked && signedEmail) {
                try {
                  const accessSnap = await getDoc(
                    doc(db, 'control_room_access', emailToAccessId(signedEmail)),
                  );
                  if (accessSnap.exists()) {
                    const accessData = accessSnap.data() as ControlRoomAccessDoc;
                    if (accessData.active) {
                      hasCrAccess = true;
                    } else {
                      isBlocked = true;
                    }
                  }
                } catch {
                  // ignore
                }
              }
            }
          } else {
            // any_google mode: allow any Google-authenticated session unless explicitly disabled in members
            if (verified) {
              try {
                const memberSnap = await getDoc(doc(db, 'members', result.user.uid));
                const memData = memberSnap.exists() ? (memberSnap.data() as MemberDoc) : null;
                if (memData && memData.active === false) {
                  isBlocked = true;
                } else {
                  hasCrAccess = true;
                }
              } catch {
                hasCrAccess = true;
              }
            } else if (isGoogleAccount) {
              hasCrAccess = true;
            }
          }
        }

        if (isBlocked) {
          setAuthError('تم إيقاف هذا الحساب من قِبل مدير الأمن (active=false). تواصل معه لإعادة التفعيل.');
        } else if (hasCrAccess && (verified || (isGoogleAccount && liveMode === 'any_google'))) {
          applyGateSession(cleanName, 'control_room');
          pushToast('success', `مرحباً ${cleanName} — تم فتح غرفة التحكم`);
        } else if (liveMode === 'allowlist_only') {
          setAuthError(`غرفة التحكم مقيّدة حالياً للحسابات المضافة فقط. تواصل مع مدير الأمن لإضافة بريدك: ${signedEmail}`);
        } else {
          setAuthError(`يرجى تسجيل الدخول بحساب Google لدخول غرفة التحكم (${signedEmail || result.user.uid}).`);
        }
      } catch (err) {
        const code = (err as { code?: string })?.code || '';
        const msg = (err as { message?: string })?.message || '';
        if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
          setAuthError(
            'يلزم تفعيل تسجيل الدخول عبر Google من لوحة Firebase: Authentication ← Sign-in method ← Google ← Enable، ثم المحاولة مرة أخرى.',
          );
        } else if (code === 'auth/unauthorized-domain') {
          const host = typeof window !== 'undefined' ? window.location.hostname : '';
          setAuthError(
            `هذا النطاق غير مضاف في Authorized domains داخل Firebase Authentication: ${host}`,
          );
        } else if (code === 'auth/popup-blocked') {
          setAuthError('تم حجب نافذة Google المنبثقة. اسمح بالنوافذ المنبثقة ثم حاول مرة أخرى.');
        } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
          setAuthError(
            `تعذر تسجيل دخول الإدارة عبر Google${code ? ` (${code})` : ''}${msg ? ` — ${msg.slice(0, 120)}` : ''}`,
          );
        }
      } finally {
        setSigningIn(false);
      }
      return;
    }

    // Standard gates: enter directly with Name + Gate (NO Google / email verification required)
    if (user && isAuthorized) {
      applyGateSession(cleanName, stationId);
      pushToast('success', `مرحباً ${cleanName} — تم فتح ${STATION_GATE_LABELS[stationId]}`);
      return;
    }

    setSigningIn(true);
    try {
      if (auth.currentUser && !auth.currentUser.isAnonymous && !auth.currentUser.emailVerified) {
        await signOut(auth);
      }
      await signInAnonymously(auth);
      applyGateSession(cleanName, stationId);
      pushToast('success', `مرحباً ${cleanName} — تم فتح ${STATION_GATE_LABELS[stationId]}`);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
        setAuthError(
          'يلزم تفعيل الدخول المباشر (Anonymous) مرة واحدة من لوحة Firebase: Authentication ← Sign-in method ← Anonymous ← Enable، ثم المحاولة مرة أخرى.',
        );
      } else if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setAuthError(
          `هذا النطاق غير مضاف في Authorized domains داخل Firebase Authentication: ${host}`,
        );
      } else if (code === 'auth/network-request-failed') {
        setAuthError('تعذر الاتصال بالإنترنت. تحقق من الشبكة وحاول مرة أخرى.');
      } else {
        setAuthError(
          `تعذر فتح البوابة حالياً${code ? ` (${code})` : ''}. حاول مرة أخرى بعد لحظات.`,
        );
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSwitchGate = () => {
    setAuthError(null);
    setGateSession(null);
    setSelectedProfileId('');
    try {
      localStorage.removeItem('schutz_gate_session');
    } catch {
      // ignore storage errors
    }
  };

  const handleSignOut = async () => {
    clearDriveAccessToken();
    await signOut(auth);
    setGateSession(null);
    setActiveTab('dashboard');
    setSelectedProfileId('');
    try {
      localStorage.removeItem('schutz_gate_session');
    } catch {
      // ignore storage errors
    }
  };

  const handleCopyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      pushToast('success', 'تم النسخ إلى الحافظة');
    } catch {
      pushToast('warning', 'تعذر النسخ التلقائي — يرجى النسخ يدوياً');
    }
  };

  // Campus Initializer (explicit button only)
  const handleInitializeDefaults = async () => {
    if (!uid) return;
    await initializeCampusDefaults(uid);
    pushToast('success', 'تمت تهيئة إعدادات المدرسة والمفاتيح وفريق الورديات بنجاح');
  };

  // Attendance CRUD
  const handleCheckIn = async (payload: {
    personName: string;
    department: string;
    roleType: AttendanceRoleType;
    checkInTime: string;
    gate: string;
    notes: string;
    lateThreshold?: string;
  }) => {
    if (!uid) return;
    const id = createSafeId('att');
    const threshold =
      payload.lateThreshold && VALIDATION.timePattern.test(payload.lateThreshold)
        ? payload.lateThreshold
        : '';
    const effectiveCheckInTime =
      canEditTime && VALIDATION.timePattern.test(payload.checkInTime)
        ? payload.checkInTime
        : cairoNow.timeStr;
    const lateMins = threshold ? computeLateMinutes(effectiveCheckInTime, threshold) : 0;
    const cleanPersonName = clampStr(payload.personName, VALIDATION.maxName);
    const cleanDepartment = clampStr(payload.department, VALIDATION.maxDepartment);
    const cleanGate = clampStr(payload.gate, VALIDATION.maxGate);
    const cleanNotes = clampStr(payload.notes, VALIDATION.maxNotes);
    const cleanRecorderName = clampStr(activeOperator.name, VALIDATION.maxName);
    const recordData: AttendanceRecord = {
      id,
      orgId: ORG_ID,
      personName: cleanPersonName,
      department: cleanDepartment,
      roleType: payload.roleType,
      dateKey: cairoNow.dateKey,
      monthKey: cairoNow.monthKey,
      checkInTime: effectiveCheckInTime,
      checkOutTime: '',
      isLate: lateMins > 0,
      lateMinutes: clampInt(lateMins, 0, 1440),
      gate: cleanGate,
      notes: cleanNotes,
      overtimeMinutes: 0,
      overtimeReason: '',
      earlyReason: '',
      status: 'in',
      recordedByUid: uid,
      recordedByName: cleanRecorderName,
    };
    try {
      await setDoc(doc(db, 'attendance', id), {
        orgId: ORG_ID,
        personName: cleanPersonName,
        department: cleanDepartment,
        roleType: payload.roleType,
        dateKey: cairoNow.dateKey,
        monthKey: cairoNow.monthKey,
        checkInTime: effectiveCheckInTime,
        checkOutTime: '',
        isLate: lateMins > 0,
        lateMinutes: clampInt(lateMins, 0, 1440),
        gate: cleanGate,
        notes: cleanNotes,
        overtimeMinutes: 0,
        overtimeReason: '',
        earlyReason: '',
        status: 'in',
        recordedByUid: uid,
        recordedByName: cleanRecorderName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected(
        getAttendanceTabKey(recordData.roleType),
        formatAttendanceRow(recordData),
      );
      pushToast('success', `تم تسجيل حضور ${payload.personName}`);
    } catch (err) {
      pushToast('error', 'تعذر حفظ سجل الحضور');
      handleFirestoreError(err, OperationType.CREATE, `attendance/${id}`);
    }
  };

  const handleAttendanceCheckOut = async (record: AttendanceRecord, customCheckOutTime?: string) => {
    const effectiveOutTime =
      canEditTime && customCheckOutTime && VALIDATION.timePattern.test(customCheckOutTime)
        ? customCheckOutTime
        : cairoNow.timeStr;
    try {
      await updateDoc(doc(db, 'attendance', record.id), {
        checkOutTime: effectiveOutTime,
        status: 'out',
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected(
        getAttendanceTabKey(record.roleType),
        formatAttendanceRow({
          ...record,
          checkOutTime: effectiveOutTime,
          status: 'out',
        }),
      );
      pushToast('success', `تم تسجيل انصراف ${record.personName}`);
    } catch (err) {
      pushToast('error', 'تعذر تسجيل الانصراف');
      handleFirestoreError(err, OperationType.UPDATE, `attendance/${record.id}`);
    }
  };

  const handleUpdateAttendanceTimes = async (
    record: AttendanceRecord,
    next: {
      checkInTime: string;
      checkOutTime: string;
      exitPermitTime?: string;
      exitReturnTime?: string;
      notes?: string;
      lateThreshold?: string;
    },
  ) => {
    if (!canEditTime) {
      pushToast('error', 'تعديل الوقت متاح للمشرف وغرفة التحكم فقط');
      return;
    }
    if (!VALIDATION.timePattern.test(next.checkInTime)) {
      pushToast('error', 'يرجى إدخال وقت حضور صحيح');
      return;
    }
    const cleanOut =
      next.checkOutTime && VALIDATION.timePattern.test(next.checkOutTime) ? next.checkOutTime : '';
    const cleanExit =
      next.exitPermitTime !== undefined
        ? next.exitPermitTime && VALIDATION.timePattern.test(next.exitPermitTime)
          ? next.exitPermitTime
          : ''
        : record.exitPermitTime || '';
    const cleanReturn =
      cleanExit &&
      (next.exitReturnTime !== undefined
        ? next.exitReturnTime && VALIDATION.timePattern.test(next.exitReturnTime)
          ? next.exitReturnTime
          : ''
        : record.exitReturnTime || '');
    const threshold =
      next.lateThreshold && VALIDATION.timePattern.test(next.lateThreshold)
        ? next.lateThreshold
        : '';
    const lateMins = threshold
      ? clampInt(computeLateMinutes(next.checkInTime, threshold), 0, 1440)
      : 0;
    const nextStatus: 'in' | 'out' = cleanOut ? 'out' : 'in';
    const cleanNotes =
      next.notes !== undefined ? clampStr(next.notes, VALIDATION.maxNotes) : record.notes;

    const patch: Record<string, unknown> = {
      checkInTime: next.checkInTime,
      checkOutTime: cleanOut,
      isLate: lateMins > 0,
      lateMinutes: lateMins,
      status: nextStatus,
      notes: cleanNotes,
      updatedAt: serverTimestamp(),
    };
    if (next.exitPermitTime !== undefined) {
      patch.exitPermitTime = cleanExit;
      patch.exitReturnTime = cleanReturn;
    }
    try {
      await updateDoc(doc(db, 'attendance', record.id), patch);
      void upsertSheetRowIfConnected(
        getAttendanceTabKey(record.roleType),
        formatAttendanceRow({
          ...record,
          checkInTime: next.checkInTime,
          checkOutTime: cleanOut,
          isLate: lateMins > 0,
          lateMinutes: lateMins,
          status: nextStatus,
          exitPermitTime: cleanExit,
          exitReturnTime: cleanReturn,
          notes: cleanNotes,
        }),
      );
      pushToast('success', `تم تعديل توقيت ${record.personName} بنجاح`);
    } catch (err) {
      pushToast('error', 'تعذر تعديل التوقيت — تأكد من الصلاحيات وحاول مرة أخرى');
      handleFirestoreError(err, OperationType.UPDATE, `attendance/${record.id}`);
    }
  };

  const handleUpdateAttendanceOvertime = async (
    record: AttendanceRecord,
    overtimeMinutes: number,
    overtimeReason: string,
  ) => {
    if (!uid) return;
    const mins = clampInt(Math.round(overtimeMinutes), 0, 1440);
    const reason = mins > 0 ? clampStr(overtimeReason, VALIDATION.maxOvertimeReason) : '';
    if (mins > 0 && !reason) {
      pushToast('error', 'يرجى كتابة سبب الأوفر تايم');
      return;
    }
    try {
      await updateDoc(doc(db, 'attendance', record.id), {
        overtimeMinutes: mins,
        overtimeReason: reason,
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected(
        getAttendanceTabKey(record.roleType),
        formatAttendanceRow({
          ...record,
          overtimeMinutes: mins,
          overtimeReason: reason,
        }),
      );
      pushToast(
        'success',
        mins > 0
          ? `تم حفظ أوفر تايم ${record.personName}`
          : `تم إلغاء أوفر تايم ${record.personName}`,
      );
    } catch (err) {
      pushToast('error', 'تعذر حفظ الأوفر تايم — حاول مرة أخرى');
      handleFirestoreError(err, OperationType.UPDATE, `attendance/${record.id}`);
    }
  };

  const handleUpdateAttendanceEarlyReason = async (
    record: AttendanceRecord,
    earlyReason: string,
  ) => {
    if (!uid) return;
    const reason = clampStr(earlyReason, VALIDATION.maxEarlyReason);
    try {
      await updateDoc(doc(db, 'attendance', record.id), {
        earlyReason: reason,
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected(
        getAttendanceTabKey(record.roleType),
        formatAttendanceRow({
          ...record,
          earlyReason: reason,
        }),
      );
      pushToast(
        'success',
        reason
          ? `تم حفظ سبب الحضور المبكر لـ ${record.personName}`
          : `تم حذف سبب الحضور المبكر لـ ${record.personName}`,
      );
    } catch (err) {
      pushToast('error', 'تعذر حفظ سبب الحضور المبكر — حاول مرة أخرى');
      handleFirestoreError(err, OperationType.UPDATE, `attendance/${record.id}`);
    }
  };

  const handleUpdateAttendanceExitPermit = async (
    record: AttendanceRecord,
    exitPermitTime: string,
    exitReturnTime: string,
    exitPermitReason: string,
  ) => {
    const existingExit = record.exitPermitTime || '';
    const existingReturn = record.exitReturnTime || '';
    let cleanExit: string;
    let cleanReturn: string;
    if (canEditTime) {
      cleanExit = exitPermitTime && VALIDATION.timePattern.test(exitPermitTime) ? exitPermitTime : '';
      cleanReturn =
        cleanExit && exitReturnTime && VALIDATION.timePattern.test(exitReturnTime) ? exitReturnTime : '';
    } else {
      cleanExit = existingExit || cairoNow.timeStr;
      cleanReturn = existingReturn || (exitReturnTime ? cairoNow.timeStr : '');
    }
    const cleanReason = cleanExit ? clampStr(exitPermitReason, VALIDATION.maxExitPermitReason) : '';
    try {
      await updateDoc(doc(db, 'attendance', record.id), {
        exitPermitTime: cleanExit,
        exitReturnTime: cleanReturn,
        exitPermitReason: cleanReason,
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected(
        getAttendanceTabKey(record.roleType),
        formatAttendanceRow({
          ...record,
          exitPermitTime: cleanExit,
          exitReturnTime: cleanReturn,
          exitPermitReason: cleanReason,
        }),
      );
      pushToast(
        'success',
        !cleanExit
          ? `تم حذف تصريح الخروج لـ ${record.personName}`
          : cleanReturn
            ? `تم تسجيل عودة ${record.personName} الساعة ${cleanReturn}`
            : `تم تسجيل تصريح خروج لـ ${record.personName} الساعة ${cleanExit}`,
      );
    } catch (err) {
      pushToast('error', 'تعذر حفظ تصريح الخروج والعودة — حاول مرة أخرى');
      handleFirestoreError(err, OperationType.UPDATE, `attendance/${record.id}`);
    }
  };

  const handleDeleteAttendance = (record: AttendanceRecord) => {
    setConfirmState({
      open: true,
      title: 'حذف سجل حضور',
      message: `هل أنت متأكد من حذف سجل حضور "${record.personName}" بتاريخ ${record.dateKey}؟`,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        try {
          await deleteDoc(doc(db, 'attendance', record.id));
          pushToast('success', 'تم حذف السجل');
        } catch (err) {
          pushToast('error', 'تعذر حذف السجل');
          handleFirestoreError(err, OperationType.DELETE, `attendance/${record.id}`);
        }
      },
    });
  };

  // Fixed Attendance Roster CRUD
  const handleAddRosterPerson = async (payload: {
    fullName: string;
    department: string;
    group: AttendanceGroup;
    roleType: AttendanceRoleType;
    phone: string;
    shift?: string;
  }) => {
    if (!uid) return;
    const fullName = clampStr(payload.fullName, VALIDATION.maxName);
    if (fullName.length < 2) {
      pushToast('error', 'الاسم الكامل يجب أن يكون حرفين على الأقل');
      return;
    }
    const id = createSafeId(payload.group === 'worker' ? 'wkr' : 'stf');
    const cleanDept = clampStr(payload.department || 'عام', VALIDATION.maxDepartment);
    const cleanPhone = clampStr(payload.phone, VALIDATION.maxPhone);
    const cleanShift = clampStr(payload.shift || '', VALIDATION.maxShift);
    const rosterRecord: RosterPerson = {
      id,
      orgId: ORG_ID,
      fullName,
      department: cleanDept,
      group: payload.group,
      roleType: payload.roleType,
      phone: cleanPhone,
      ...(cleanShift ? { shift: cleanShift } : {}),
      active: true,
      createdByUid: uid,
    };
    try {
      await setDoc(doc(db, 'roster', id), {
        orgId: ORG_ID,
        fullName,
        department: cleanDept,
        group: payload.group,
        roleType: payload.roleType,
        phone: cleanPhone,
        ...(cleanShift ? { shift: cleanShift } : {}),
        active: true,
        createdByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected(
        getRosterTabKey(rosterRecord.group),
        formatRosterRow(rosterRecord),
      );
      pushToast('success', `تمت إضافة ${fullName} إلى القائمة الثابتة`);
    } catch (err) {
      pushToast('error', 'تعذر إضافة الاسم إلى القائمة الثابتة');
      handleFirestoreError(err, OperationType.CREATE, `roster/${id}`);
    }
  };

  const handleBulkAddRoster = async (
    items: Array<{
      fullName: string;
      department: string;
      group: AttendanceGroup;
      roleType: AttendanceRoleType;
    }>,
    deterministicPrefix?: string,
  ) => {
    if (!uid || items.length === 0) return;
    const batch = writeBatch(db);
    const batchStamp = Date.now().toString(36);
    items.slice(0, 200).forEach((item, idx) => {
      const seq = String(idx + 1).padStart(3, '0');
      const id = deterministicPrefix
        ? `${deterministicPrefix}_${seq}`
        : `${item.group === 'worker' ? 'wkr' : 'stf'}_${batchStamp}_${seq}`;
      batch.set(doc(db, 'roster', id), {
        orgId: ORG_ID,
        fullName: clampStr(item.fullName, VALIDATION.maxName),
        department: clampStr(item.department || 'عام', VALIDATION.maxDepartment),
        group: item.group,
        roleType: item.roleType,
        phone: '',
        active: true,
        createdByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    try {
      await batch.commit();
      pushToast('success', `تم استيراد ${Math.min(items.length, 200)} اسم إلى القائمة الثابتة بنجاح`);
      if (getCachedDriveToken()) {
        pushToast('info', 'لمزامنة القائمة المستوردة مع Google Sheets اضغط «مزامنة جميع السجلات الآن»');
      }
    } catch (err) {
      pushToast('error', 'تعذر استيراد القائمة الثابتة');
      handleFirestoreError(err, OperationType.WRITE, 'roster');
    }
  };

  const handleUpdateRosterPerson = async (
    person: RosterPerson,
    next: {
      fullName: string;
      department: string;
      group: AttendanceGroup;
      roleType: AttendanceRoleType;
      phone: string;
      shift: string;
    },
  ) => {
    if (!uid || !isAdmin) return;
    const fullName = clampStr(next.fullName, VALIDATION.maxName);
    const department = clampStr(next.department, VALIDATION.maxDepartment);
    const phone = clampStr(next.phone, VALIDATION.maxPhone);
    const shift = clampStr(next.shift, VALIDATION.maxShift);
    if (fullName.length < 2) {
      pushToast('error', 'الاسم الكامل يجب أن يكون حرفين على الأقل');
      return;
    }
    if (!department) {
      pushToast('error', 'يرجى كتابة المسمى الوظيفي أو القسم');
      return;
    }
    try {
      await updateDoc(doc(db, 'roster', person.id), {
        fullName,
        department,
        group: next.group,
        roleType: next.roleType,
        phone,
        shift,
        active: person.active,
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected(
        getRosterTabKey(next.group),
        formatRosterRow({
          ...person,
          fullName,
          department,
          group: next.group,
          roleType: next.roleType,
          phone,
          shift,
        }),
      );
      pushToast('success', `تم تحديث بيانات "${fullName}" بنجاح`);
    } catch (err) {
      pushToast('error', 'تعذر تحديث البيانات — تأكد من الصلاحيات وحاول مرة أخرى');
      handleFirestoreError(err, OperationType.UPDATE, `roster/${person.id}`);
    }
  };

  const handleDeleteRosterPerson = (person: RosterPerson) => {
    setConfirmState({
      open: true,
      title: 'حذف من القائمة الثابتة',
      message: `هل تريد حذف "${person.fullName}" من القائمة الثابتة للحضور؟`,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        try {
          await deleteDoc(doc(db, 'roster', person.id));
          pushToast('success', 'تم الحذف من القائمة الثابتة');
        } catch (err) {
          pushToast('error', 'تعذر الحذف');
          handleFirestoreError(err, OperationType.DELETE, `roster/${person.id}`);
        }
      },
    });
  };

  // Gate Permits CRUD
  const handleCreatePermit = async (payload: {
    category: PermitCategory;
    fullName: string;
    companyOrRelation: string;
    idNumber: string;
    phone: string;
    vehiclePlate: string;
    purpose: string;
    hostOrDepartment: string;
    gate: string;
    entryTime: string;
    exitTime?: string;
    expectedHours: number;
    badgeNumber: string;
    notes: string;
    idCardFrontFile?: File | null;
    idCardBackFile?: File | null;
  }) => {
    if (!uid) return;
    let idCardFrontUrl: string | undefined;
    let idCardBackUrl: string | undefined;
    let usedFallbackFolder = false;
    if (payload.idCardFrontFile || payload.idCardBackFile) {
      try {
        const uploaded = await uploadIdCardPhotosToDrive({
          frontFile: payload.idCardFrontFile,
          backFile: payload.idCardBackFile,
          visitorName: payload.fullName,
          idNumber: payload.idNumber,
        });
        idCardFrontUrl = uploaded.frontUrl;
        idCardBackUrl = uploaded.backUrl;
        usedFallbackFolder = Boolean(uploaded.usedFallbackFolder);
      } catch (err) {
        pushToast(
          'error',
          err instanceof Error ? err.message : 'تعذر حفظ صور البطاقة في Google Drive',
        );
        return;
      }
    }
    const id = createSafeId('prm');
    const isStudentPermit =
      payload.category === 'exit_permit' &&
      (payload.badgeNumber.startsWith('STU-') || payload.idNumber.startsWith('stu_'));
    const cleanExitTime =
      (canEditTime || isStudentPermit) && payload.exitTime && VALIDATION.timePattern.test(payload.exitTime)
        ? payload.exitTime
        : '';
    const initialStatus: GatePermit['status'] = cleanExitTime ? 'exited' : 'inside';
    const permitRecord: GatePermit = {
      id,
      orgId: ORG_ID,
      category: payload.category,
      fullName: clampStr(payload.fullName, VALIDATION.maxName),
      companyOrRelation: clampStr(payload.companyOrRelation, VALIDATION.maxName),
      idNumber: clampStr(payload.idNumber, VALIDATION.maxIdNumber),
      phone: clampStr(payload.phone, VALIDATION.maxPhone),
      vehiclePlate: clampStr(payload.vehiclePlate, VALIDATION.maxPlate),
      purpose: clampStr(payload.purpose, VALIDATION.maxPurpose),
      hostOrDepartment: clampStr(payload.hostOrDepartment, VALIDATION.maxName),
      gate: clampStr(payload.gate, VALIDATION.maxGate),
      dateKey: cairoNow.dateKey,
      monthKey: cairoNow.monthKey,
      entryTime:
        (canEditTime || isStudentPermit) && VALIDATION.timePattern.test(payload.entryTime)
          ? payload.entryTime
          : cairoNow.timeStr,
      exitTime: cleanExitTime,
      expectedHours: clampInt(payload.expectedHours, 1, 24),
      badgeNumber: clampStr(payload.badgeNumber, VALIDATION.maxBadge),
      status: initialStatus,
      notes: clampStr(payload.notes, VALIDATION.maxNotes),
      ...(idCardFrontUrl ? { idCardFrontUrl } : {}),
      ...(idCardBackUrl ? { idCardBackUrl } : {}),
      recordedByUid: uid,
      recordedByName: clampStr(activeOperator.name, VALIDATION.maxName),
    };
    try {
      await setDoc(doc(db, 'permits', id), {
        orgId: ORG_ID,
        category: permitRecord.category,
        fullName: permitRecord.fullName,
        companyOrRelation: permitRecord.companyOrRelation,
        idNumber: permitRecord.idNumber,
        phone: permitRecord.phone,
        vehiclePlate: permitRecord.vehiclePlate,
        purpose: permitRecord.purpose,
        hostOrDepartment: permitRecord.hostOrDepartment,
        gate: permitRecord.gate,
        dateKey: permitRecord.dateKey,
        monthKey: permitRecord.monthKey,
        entryTime: permitRecord.entryTime,
        exitTime: permitRecord.exitTime,
        expectedHours: permitRecord.expectedHours,
        badgeNumber: permitRecord.badgeNumber,
        status: permitRecord.status,
        notes: permitRecord.notes,
        ...(idCardFrontUrl ? { idCardFrontUrl } : {}),
        ...(idCardBackUrl ? { idCardBackUrl } : {}),
        recordedByUid: uid,
        recordedByName: permitRecord.recordedByName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected('permits', formatPermitRow(permitRecord));
      const isVehicle = payload.category === 'vehicle';

      // Smart Cross-Tab Sync: if a driver or checked-in employee leaves in a vehicle,
      // automatically record it as a mission (مأمورية) on their today attendance record.
      let linkedMissionNames: string[] = [];
      if (isVehicle) {
        const todayAtt = attendance.filter((a) => a.dateKey === cairoNow.dateKey && a.status === 'in');
        const matchedPeople = findCheckedInPeopleForVehicleTrip(
          { driverName: permitRecord.fullName, passengersText: permitRecord.purpose },
          todayAtt,
        );
        const batch = writeBatch(db);
        let batchOps = 0;
        for (const rec of matchedPeople) {
          if (rec.exitPermitTime) continue; // Respect terminal-fill rule; live pill still shows in UI
          const isDriver = namesMatchTolerant(rec.personName, permitRecord.fullName);
          const reason = buildVehicleMissionReason({
            vehiclePlate: permitRecord.vehiclePlate,
            mission: permitRecord.companyOrRelation,
            passengers: permitRecord.purpose,
            isDriver,
          });
          batch.update(doc(db, 'attendance', rec.id), {
            exitPermitTime: permitRecord.entryTime,
            exitPermitReason: reason,
            ...(cleanExitTime ? { exitReturnTime: cleanExitTime } : {}),
            updatedAt: serverTimestamp(),
          });
          batchOps += 1;
          linkedMissionNames.push(rec.personName);
        }
        if (batchOps > 0) {
          try {
            await batch.commit();
          } catch {
            // Non-blocking: live badge still appears in AttendanceTab even if rule rejects
            linkedMissionNames = [];
          }
        }
      }

      const isStudentExit =
        payload.category === 'exit_permit' &&
        (payload.badgeNumber.startsWith('STU-') || payload.idNumber.startsWith('stu_'));

      pushToast(
        usedFallbackFolder ? 'warning' : 'success',
        idCardFrontUrl || idCardBackUrl
          ? usedFallbackFolder
            ? `تم تسجيل زيارة ${payload.fullName} وحُفظت صور البطاقة في مجلد «صور البطاقات» على Drive (صلاحية التطبيق لا تصل للمجلد الخارجي)`
            : `تم تسجيل زيارة ${payload.fullName} وحفظ صور البطاقة في Google Drive`
          : isVehicle
            ? linkedMissionNames.length > 0
              ? `تم تسجيل خروج السيارة (${payload.vehiclePlate || payload.fullName}) وربط مأمورية تلقائياً لـ: ${linkedMissionNames.join('، ')}`
              : cleanExitTime
                ? `تم تسجيل حركة السيارة (${payload.vehiclePlate || payload.fullName}) خروج وعودة`
                : `تم تسجيل خروج السيارة (${payload.vehiclePlate || payload.fullName})`
            : isStudentExit
              ? cleanExitTime
                ? `تم تسجيل حركة الطالب ${payload.fullName} (دخول ${permitRecord.entryTime} · خروج ${cleanExitTime})`
                : `تم تسجيل دخول الطالب ${payload.fullName} (${permitRecord.entryTime})`
              : `تم تسجيل زيارة ${payload.fullName}`,
      );
    } catch (err) {
      const isStudentExit =
        payload.category === 'exit_permit' &&
        (payload.badgeNumber.startsWith('STU-') || payload.idNumber.startsWith('stu_'));
      pushToast(
        'error',
        payload.category === 'vehicle'
          ? 'تعذر تسجيل حركة السيارة'
          : isStudentExit
            ? 'تعذر تسجيل خروج الطالب'
            : 'تعذر تسجيل الزيارة',
      );
      handleFirestoreError(err, OperationType.CREATE, `permits/${id}`);
    }
  };

  const handlePermitExit = async (
    permit: GatePermit,
    options?: {
      exitTime?: string;
      notes?: string;
      hostOrDepartment?: string;
      companyOrRelation?: string;
    },
  ) => {
    const effectiveExitTime =
      canEditTime && options?.exitTime && VALIDATION.timePattern.test(options.exitTime)
        ? options.exitTime
        : cairoNow.timeStr;
    const patch: Record<string, unknown> = {
      exitTime: effectiveExitTime,
      status: 'exited',
      updatedAt: serverTimestamp(),
    };
    const nextNotes =
      options?.notes !== undefined ? clampStr(options.notes, VALIDATION.maxNotes) : permit.notes;
    if (options?.notes !== undefined) {
      patch.notes = nextNotes;
    }
    const nextHost =
      options?.hostOrDepartment !== undefined
        ? clampStr(options.hostOrDepartment, VALIDATION.maxName)
        : permit.hostOrDepartment;
    if (options?.hostOrDepartment !== undefined) {
      patch.hostOrDepartment = nextHost;
    }
    const nextCompany =
      options?.companyOrRelation !== undefined
        ? clampStr(options.companyOrRelation, VALIDATION.maxName)
        : permit.companyOrRelation;
    if (options?.companyOrRelation !== undefined) {
      patch.companyOrRelation = nextCompany;
    }
    try {
      await updateDoc(doc(db, 'permits', permit.id), patch);
      void upsertSheetRowIfConnected(
        'permits',
        formatPermitRow({
          ...permit,
          exitTime: effectiveExitTime,
          status: 'exited',
          notes: nextNotes,
          hostOrDepartment: nextHost,
          companyOrRelation: nextCompany,
        }),
      );

      // Smart Cross-Tab Sync: close matching open vehicle mission on today's attendance
      if (permit.category === 'vehicle') {
        const openMissions = attendance.filter(
          (a) =>
            a.dateKey === permit.dateKey &&
            a.exitPermitTime === permit.entryTime &&
            !a.exitReturnTime,
        );
        if (openMissions.length > 0) {
          const batch = writeBatch(db);
          openMissions.forEach((rec) => {
            batch.update(doc(db, 'attendance', rec.id), {
              exitReturnTime: effectiveExitTime,
              updatedAt: serverTimestamp(),
            });
          });
          try {
            await batch.commit();
          } catch {
            // Non-blocking secondary sync
          }
        }
      }

      pushToast(
        'success',
        permit.category === 'vehicle'
          ? `تم تسجيل دخول السيارة (${permit.vehiclePlate || permit.fullName})`
          : `تم تسجيل خروج ${permit.fullName}`,
      );
    } catch (err) {
      pushToast('error', permit.category === 'vehicle' ? 'تعذر تسجيل دخول السيارة' : 'تعذر تسجيل الخروج');
      handleFirestoreError(err, OperationType.UPDATE, `permits/${permit.id}`);
    }
  };

  const handlePermitCancel = async (permit: GatePermit) => {
    try {
      await updateDoc(doc(db, 'permits', permit.id), {
        exitTime: cairoNow.timeStr,
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected(
        'permits',
        formatPermitRow({ ...permit, exitTime: cairoNow.timeStr, status: 'cancelled' }),
      );
      pushToast('info', `تم إلغاء تصريح ${permit.fullName}`);
    } catch (err) {
      pushToast('error', 'تعذر إلغاء التصريح');
      handleFirestoreError(err, OperationType.UPDATE, `permits/${permit.id}`);
    }
  };

  const handleUpdatePermitTimes = async (
    permit: GatePermit,
    next: {
      entryTime: string;
      exitTime: string;
      status: GatePermit['status'];
      notes: string;
      hostOrDepartment?: string;
      companyOrRelation?: string;
    },
  ) => {
    if (!canEditTime) {
      pushToast('error', 'تعديل الوقت متاح للمشرف وغرفة التحكم فقط');
      return;
    }
    if (!VALIDATION.timePattern.test(next.entryTime)) {
      pushToast('error', 'يرجى إدخال وقت دخول صحيح');
      return;
    }
    const cleanExit =
      next.exitTime && VALIDATION.timePattern.test(next.exitTime) ? next.exitTime : '';
    const cleanNotes = clampStr(next.notes, VALIDATION.maxNotes);
    const cleanHost =
      next.hostOrDepartment !== undefined
        ? clampStr(next.hostOrDepartment, VALIDATION.maxName)
        : permit.hostOrDepartment;
    const cleanCompany =
      next.companyOrRelation !== undefined
        ? clampStr(next.companyOrRelation, VALIDATION.maxName)
        : permit.companyOrRelation;
    const patch: Record<string, unknown> = {
      entryTime: next.entryTime,
      exitTime: cleanExit,
      status: next.status,
      notes: cleanNotes,
      updatedAt: serverTimestamp(),
    };
    if (next.hostOrDepartment !== undefined) {
      patch.hostOrDepartment = cleanHost;
    }
    if (next.companyOrRelation !== undefined) {
      patch.companyOrRelation = cleanCompany;
    }
    try {
      await updateDoc(doc(db, 'permits', permit.id), patch);
      void upsertSheetRowIfConnected(
        'permits',
        formatPermitRow({
          ...permit,
          entryTime: next.entryTime,
          exitTime: cleanExit,
          status: next.status,
          notes: cleanNotes,
          hostOrDepartment: cleanHost,
          companyOrRelation: cleanCompany,
        }),
      );
      pushToast('success', `تم تعديل توقيت تصريح ${permit.fullName}`);
    } catch (err) {
      pushToast('error', 'تعذر تعديل توقيت التصريح — تأكد من الصلاحيات وحاول مرة أخرى');
      handleFirestoreError(err, OperationType.UPDATE, `permits/${permit.id}`);
    }
  };

  const handleDeletePermit = (permit: GatePermit) => {
    setConfirmState({
      open: true,
      title: 'حذف تصريح حركة',
      message: `هل تريد حذف تصريح "${permit.fullName}" نهائياً من السجل؟`,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        try {
          await deleteDoc(doc(db, 'permits', permit.id));
          pushToast('success', 'تم حذف التصريح');
        } catch (err) {
          pushToast('error', 'تعذر حذف التصريح');
          handleFirestoreError(err, OperationType.DELETE, `permits/${permit.id}`);
        }
      },
    });
  };

  // Permanent Daily Visitors CRUD
  const handleAddRegularVisitor = async (payload: {
    fullName: string;
    role: string;
    purpose: string;
    phone: string;
  }) => {
    if (!uid) return;
    const id = createSafeId('rvis');
    const visitorRecord: RegularVisitor = {
      id,
      orgId: ORG_ID,
      fullName: clampStr(payload.fullName, VALIDATION.maxName),
      role: clampStr(payload.role, VALIDATION.maxDepartment),
      purpose: clampStr(payload.purpose, VALIDATION.maxPurpose),
      phone: clampStr(payload.phone, VALIDATION.maxPhone),
      active: true,
      createdByUid: uid,
    };
    try {
      await setDoc(doc(db, 'regular_visitors', id), {
        orgId: ORG_ID,
        fullName: visitorRecord.fullName,
        role: visitorRecord.role,
        purpose: visitorRecord.purpose,
        phone: visitorRecord.phone,
        active: true,
        createdByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected('regularVisitors', formatRegularVisitorRow(visitorRecord));
      pushToast('success', `تمت إضافة ${payload.fullName} للزيارات الأساسية`);
    } catch (err) {
      pushToast('error', 'تعذر إضافة الزيارة الأساسية');
      handleFirestoreError(err, OperationType.CREATE, `regular_visitors/${id}`);
    }
  };

  const handleDeleteRegularVisitor = (visitor: RegularVisitor) => {
    setConfirmState({
      open: true,
      title: 'حذف من الزيارات الأساسية',
      message: `هل تريد إزالة "${visitor.fullName}" من قائمة الزيارات الأساسية اليومية؟`,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        try {
          await deleteDoc(doc(db, 'regular_visitors', visitor.id));
          pushToast('success', 'تمت الإزالة من الزيارات الأساسية');
        } catch (err) {
          pushToast('error', 'تعذر حذف الزيارة الأساسية');
          handleFirestoreError(err, OperationType.DELETE, `regular_visitors/${visitor.id}`);
        }
      },
    });
  };

  // Residents & Registered Vehicles CRUD
  const handleAddResident = async (payload: ResidentFormPayload) => {
    if (!uid) return;
    const id = createSafeId('res');
    const record: ResidentRecord = {
      id,
      orgId: ORG_ID,
      fullName: clampStr(payload.fullName, VALIDATION.maxName),
      residentType: payload.residentType,
      unitOrDept: clampStr(payload.unitOrDept, 120),
      phone: clampStr(payload.phone, VALIDATION.maxPhone),
      vehiclePlate: clampStr(payload.vehiclePlate, VALIDATION.maxPlate),
      vehicleModel: clampStr(payload.vehicleModel, 80),
      vehicleColor: clampStr(payload.vehicleColor, 40),
      stickerNumber: clampStr(payload.stickerNumber, 40),
      status: 'active',
      notes: clampStr(payload.notes, VALIDATION.maxNotes),
      recordedByUid: uid,
      recordedByName: activeOperator.name,
    };
    try {
      await setDoc(doc(db, 'residents', id), {
        orgId: record.orgId,
        fullName: record.fullName,
        residentType: record.residentType,
        unitOrDept: record.unitOrDept,
        phone: record.phone,
        vehiclePlate: record.vehiclePlate,
        vehicleModel: record.vehicleModel,
        vehicleColor: record.vehicleColor,
        stickerNumber: record.stickerNumber,
        status: record.status,
        notes: record.notes,
        recordedByUid: record.recordedByUid,
        recordedByName: record.recordedByName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected('residents', formatResidentRow(record));
      pushToast('success', `تم تسجيل ${record.fullName} في دليل المقيمين والسيارات`);
    } catch (err) {
      pushToast('error', 'تعذر تسجيل المقيم أو السيارة');
      handleFirestoreError(err, OperationType.CREATE, `residents/${id}`);
    }
  };

  const handleUpdateResident = async (
    resident: ResidentRecord,
    next: ResidentFormPayload & { status: ResidentStatus },
  ) => {
    if (!uid || !(isAdmin || isSupervisor)) {
      pushToast('error', 'تعديل بيانات المقيمين متاح للمشرفين ومدير النظام فقط');
      return;
    }
    const patch = {
      fullName: clampStr(next.fullName, VALIDATION.maxName),
      residentType: next.residentType,
      unitOrDept: clampStr(next.unitOrDept, 120),
      phone: clampStr(next.phone, VALIDATION.maxPhone),
      vehiclePlate: clampStr(next.vehiclePlate, VALIDATION.maxPlate),
      vehicleModel: clampStr(next.vehicleModel, 80),
      vehicleColor: clampStr(next.vehicleColor, 40),
      stickerNumber: clampStr(next.stickerNumber, 40),
      status: next.status,
      notes: clampStr(next.notes, VALIDATION.maxNotes),
    };
    try {
      await updateDoc(doc(db, 'residents', resident.id), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected('residents', formatResidentRow({ ...resident, ...patch }));
      pushToast('success', `تم تحديث بيانات ${patch.fullName}`);
    } catch (err) {
      pushToast('error', 'تعذر تحديث بيانات المقيم');
      handleFirestoreError(err, OperationType.UPDATE, `residents/${resident.id}`);
    }
  };

  const handleToggleResidentStatus = async (resident: ResidentRecord) => {
    if (!uid || !(isAdmin || isSupervisor)) {
      pushToast('error', 'تغيير الحالة متاح للمشرفين ومدير النظام فقط');
      return;
    }
    const nextStatus: ResidentStatus = resident.status === 'active' ? 'inactive' : 'active';
    try {
      await updateDoc(doc(db, 'residents', resident.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected(
        'residents',
        formatResidentRow({ ...resident, status: nextStatus }),
      );
      pushToast(
        'success',
        nextStatus === 'active' ? `تم تفعيل ${resident.fullName}` : `تم إيقاف ${resident.fullName}`,
      );
    } catch (err) {
      pushToast('error', 'تعذر تغيير حالة السجل');
      handleFirestoreError(err, OperationType.UPDATE, `residents/${resident.id}`);
    }
  };

  const handleDeleteResident = (resident: ResidentRecord) => {
    setConfirmState({
      open: true,
      title: 'حذف سجل مقيم / سيارة',
      message: `هل تريد حذف "${resident.fullName}"${resident.vehiclePlate ? ` (${resident.vehiclePlate})` : ''} نهائياً من الدليل؟`,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        try {
          await deleteDoc(doc(db, 'residents', resident.id));
          pushToast('success', 'تم حذف السجل من المقيمين والسيارات');
        } catch (err) {
          pushToast('error', 'تعذر حذف السجل');
          handleFirestoreError(err, OperationType.DELETE, `residents/${resident.id}`);
        }
      },
    });
  };

  // Resident Exit & Travel Logs CRUD
  const handleAddResidentLog = async (payload: ResidentMovementFormPayload) => {
    if (!uid) return;
    const id = createSafeId('rlog');
    const dateKey = payload.dateKey || cairoNow.dateKey;
    const monthKey = dateKey.slice(0, 7);
    const exitTime =
      canEditTime && VALIDATION.timePattern.test(payload.exitTime)
        ? payload.exitTime
        : cairoNow.timeStr;
    const record: ResidentLog = {
      id,
      orgId: ORG_ID,
      residentName: clampStr(payload.residentName, VALIDATION.maxName),
      buildingApt: clampStr(payload.buildingApt, 120),
      movementType: payload.movementType,
      dateKey,
      monthKey,
      exitTime,
      returnDateKey:
        payload.movementType === 'travel' && VALIDATION.dateKeyPattern.test(payload.returnDateKey)
          ? payload.returnDateKey
          : '',
      returnTime: '',
      destination:
        payload.movementType === 'travel' ? clampStr(payload.destination, 160) : '',
      status: 'out',
      notes: clampStr(payload.notes, VALIDATION.maxNotes),
      recordedByUid: uid,
      recordedByName: activeOperator.name,
    };
    try {
      await setDoc(doc(db, 'resident_logs', id), {
        orgId: record.orgId,
        residentName: record.residentName,
        buildingApt: record.buildingApt,
        movementType: record.movementType,
        dateKey: record.dateKey,
        monthKey: record.monthKey,
        exitTime: record.exitTime,
        returnDateKey: record.returnDateKey,
        returnTime: record.returnTime,
        destination: record.destination,
        status: record.status,
        notes: record.notes,
        recordedByUid: record.recordedByUid,
        recordedByName: record.recordedByName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected('residentLogs', formatResidentLogRow(record));
      pushToast(
        'success',
        record.movementType === 'travel'
          ? `تم تسجيل سفر ${record.residentName}`
          : `تم تسجيل خروج ${record.residentName}`,
      );
    } catch (err) {
      pushToast('error', 'تعذر حفظ حركة المقيم');
      handleFirestoreError(err, OperationType.CREATE, `resident_logs/${id}`);
    }
  };

  const handleMarkResidentReturned = async (log: ResidentLog) => {
    if (!uid) return;
    const returnDateKey = cairoNow.dateKey;
    const returnTime = cairoNow.timeStr;
    try {
      await updateDoc(doc(db, 'resident_logs', log.id), {
        status: 'returned',
        returnDateKey,
        returnTime,
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected(
        'residentLogs',
        formatResidentLogRow({
          ...log,
          status: 'returned',
          returnDateKey,
          returnTime,
        }),
      );
      pushToast('success', `تم تسجيل عودة ${log.residentName} إلى الحرم`);
    } catch (err) {
      pushToast('error', 'تعذر تسجيل عودة المقيم');
      handleFirestoreError(err, OperationType.UPDATE, `resident_logs/${log.id}`);
    }
  };

  const handleDeleteResidentLog = (log: ResidentLog) => {
    setConfirmState({
      open: true,
      title: 'حذف سجل خروج / سفر مقيم',
      message: `هل تريد حذف سجل "${log.residentName}" (${log.dateKey}) نهائياً؟`,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        try {
          await deleteDoc(doc(db, 'resident_logs', log.id));
          pushToast('success', 'تم حذف السجل');
        } catch (err) {
          pushToast('error', 'تعذر حذف السجل');
          handleFirestoreError(err, OperationType.DELETE, `resident_logs/${log.id}`);
        }
      },
    });
  };

  // Security Company & Police Service Duty Shifts CRUD
  const effectiveCompanySecurityNames = useMemo(
    () => ({
      ...(settings.companySecurityNames || {}),
      ...localCompanyNames,
    }),
    [settings.companySecurityNames, localCompanyNames],
  );

  const handleRenameCompanyMember = async (username: string, newName: string) => {
    const clean = clampStr(newName, VALIDATION.maxName);
    if (clean.length < 2) {
      pushToast('error', 'الرجاء إدخال اسم صحيح (حرفين على الأقل)');
      return;
    }
    if (isAdmin && uid) {
      const nextMap: Record<string, string> = {
        ...(settings.companySecurityNames || {}),
        [username]: clean,
      };
      try {
        if (hasCampusSettings) {
          await updateDoc(doc(db, 'settings', 'campus'), {
            companySecurityNames: nextMap,
            updatedByUid: uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'settings', 'campus'), {
            ...DEFAULT_SETTINGS,
            ...settings,
            companySecurityNames: nextMap,
            orgId: ORG_ID,
            schoolNameAr: clampStr(settings.schoolNameAr, VALIDATION.maxName),
            schoolNameEn: clampStr(settings.schoolNameEn, VALIDATION.maxName),
            workerOvertimeHours: clampInt(settings.workerOvertimeHours, 1, 24),
            whatsappNumber: clampStr(settings.whatsappNumber, 24),
            emergencyPhone: clampStr(settings.emergencyPhone, 24),
            gates: settings.gates.slice(0, VALIDATION.maxGates),
            shifts: settings.shifts.slice(0, VALIDATION.maxShifts),
            updatedByUid: uid,
            updatedAt: serverTimestamp(),
          });
        }
        setLocalCompanyNames((prev) => {
          if (!(username in prev)) return prev;
          const next = { ...prev };
          delete next[username];
          try {
            localStorage.setItem('schutz_company_security_names', JSON.stringify(next));
          } catch {
            // ignore storage errors
          }
          return next;
        });
        pushToast('success', 'تم تحديث الاسم وحفظه');
      } catch (err) {
        pushToast('error', 'تعذر حفظ الاسم الجديد');
        handleFirestoreError(err, OperationType.WRITE, 'settings/campus');
      }
      return;
    }

    setLocalCompanyNames((prev) => {
      const next = { ...prev, [username]: clean };
      try {
        localStorage.setItem('schutz_company_security_names', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
    pushToast('success', 'تم تعديل الاسم على هذا الجهاز');
  };

  const handleAddSecurityShift = async (payload: SecurityShiftPayload) => {
    if (!uid) return;
    const id = createSafeId('ssh');
    const cleanDate = VALIDATION.dateKeyPattern.test(payload.dateKey)
      ? payload.dateKey
      : cairoNow.dateKey;
    const monthKey = cleanDate.slice(0, 7);
    const cleanStatus: SecurityShift['status'] =
      payload.status === 'completed' && payload.endTime.length === 5
        ? 'completed'
        : 'on_duty';
    const cleanName = clampStr(payload.personName, VALIDATION.maxName);
    const cleanPost = clampStr(
      payload.postOrGate.trim() ||
        (payload.unit === 'police_service'
          ? 'نقطة الشرطة'
          : settings.gates[0] || 'البوابة الرئيسية'),
      VALIDATION.maxGate,
    );
    const cleanShift = clampStr(payload.shiftLabel, VALIDATION.maxShift);
    const cleanEndDate = cleanStatus === 'completed' ? payload.endDateKey : '';
    const cleanEndTime = cleanStatus === 'completed' ? payload.endTime : '';
    const cleanMins =
      cleanStatus === 'completed' ? clampInt(payload.durationMinutes, 0, 2880) : 0;
    const cleanNotes = clampStr(payload.notes, VALIDATION.maxNotes);
    try {
      await setDoc(doc(db, 'security_shifts', id), {
        orgId: ORG_ID,
        unit: payload.unit,
        personName: cleanName,
        postOrGate: cleanPost,
        shiftLabel: cleanShift,
        dateKey: cleanDate,
        monthKey,
        startTime: payload.startTime,
        endDateKey: cleanEndDate,
        endTime: cleanEndTime,
        durationMinutes: cleanMins,
        status: cleanStatus,
        notes: cleanNotes,
        recordedByUid: uid,
        recordedByName: activeOperator.name,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const synced = await upsertSheetRowIfConnected(
        'securityShifts',
        formatSecurityShiftRow({
          id,
          orgId: ORG_ID,
          unit: payload.unit,
          personName: cleanName,
          postOrGate: cleanPost,
          shiftLabel: cleanShift,
          dateKey: cleanDate,
          monthKey,
          startTime: payload.startTime,
          endDateKey: cleanEndDate,
          endTime: cleanEndTime,
          durationMinutes: cleanMins,
          status: cleanStatus,
          notes: cleanNotes,
          recordedByUid: uid,
          recordedByName: activeOperator.name,
        }),
      );
      if (synced) {
        pushToast(
          'success',
          cleanStatus === 'completed'
            ? `تم حفظ وقت خدمة ${cleanName} + Google Sheets`
            : `تم تسجيل ${cleanName} وحفظه في Google Sheets`,
        );
      } else if (payload.unit === 'police_service') {
        pushToast(
          'success',
          `تم تسجيل خدمة الشرطة: ${cleanName} — اضغط «حفظ في Google Sheets» للربط مرة واحدة`,
        );
      } else {
        pushToast(
          'success',
          cleanStatus === 'completed'
            ? `تم حفظ وقت خدمة ${cleanName}`
            : `تم بدء خدمة ${cleanName}`,
        );
      }
    } catch (err) {
      pushToast('error', 'تعذر حفظ وقت الخدمة');
      handleFirestoreError(err, OperationType.CREATE, `security_shifts/${id}`);
    }
  };

  const handleEndSecurityShift = async (
    shift: SecurityShift,
    payload: {
      endDateKey: string;
      endTime: string;
      durationMinutes: number;
      notes: string;
    },
  ) => {
    if (!uid) return;
    const cleanMins = clampInt(payload.durationMinutes, 0, 2880);
    const cleanNotes = clampStr(payload.notes, VALIDATION.maxNotes);
    try {
      await updateDoc(doc(db, 'security_shifts', shift.id), {
        endDateKey: payload.endDateKey,
        endTime: payload.endTime,
        durationMinutes: cleanMins,
        status: 'completed',
        notes: cleanNotes,
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected(
        'securityShifts',
        formatSecurityShiftRow({
          ...shift,
          endDateKey: payload.endDateKey,
          endTime: payload.endTime,
          durationMinutes: cleanMins,
          status: 'completed',
          notes: cleanNotes,
        }),
      );
      pushToast('success', `تم إنهاء وحفظ خدمة ${shift.personName}`);
    } catch (err) {
      pushToast('error', 'تعذر إنهاء الخدمة');
      handleFirestoreError(err, OperationType.UPDATE, `security_shifts/${shift.id}`);
    }
  };

  const handleUpdateSecurityShift = async (
    shift: SecurityShift,
    payload: {
      personName?: string;
      postOrGate: string;
      shiftLabel: string;
      startTime: string;
      endDateKey: string;
      endTime: string;
      durationMinutes: number;
      status: 'on_duty' | 'completed';
      notes: string;
    },
  ) => {
    if (!uid) return;
    const isCompleted = payload.status === 'completed' && payload.endTime.length === 5;
    const cleanName =
      typeof payload.personName === 'string' && payload.personName.trim().length > 0
        ? clampStr(payload.personName, VALIDATION.maxName)
        : '';
    const cleanPost = clampStr(payload.postOrGate, VALIDATION.maxGate);
    const cleanShift = clampStr(payload.shiftLabel, VALIDATION.maxShift);
    const cleanEndDate = isCompleted ? payload.endDateKey : '';
    const cleanEndTime = isCompleted ? payload.endTime : '';
    const cleanMins = isCompleted ? clampInt(payload.durationMinutes, 0, 2880) : 0;
    const cleanStatus: SecurityShift['status'] = isCompleted ? 'completed' : 'on_duty';
    const cleanNotes = clampStr(payload.notes, VALIDATION.maxNotes);
    try {
      await updateDoc(doc(db, 'security_shifts', shift.id), {
        ...(cleanName ? { personName: cleanName } : {}),
        postOrGate: cleanPost,
        shiftLabel: cleanShift,
        startTime: payload.startTime,
        endDateKey: cleanEndDate,
        endTime: cleanEndTime,
        durationMinutes: cleanMins,
        status: cleanStatus,
        notes: cleanNotes,
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected(
        'securityShifts',
        formatSecurityShiftRow({
          ...shift,
          personName: cleanName || shift.personName,
          postOrGate: cleanPost,
          shiftLabel: cleanShift,
          startTime: payload.startTime,
          endDateKey: cleanEndDate,
          endTime: cleanEndTime,
          durationMinutes: cleanMins,
          status: cleanStatus,
          notes: cleanNotes,
        }),
      );
      pushToast('success', `تم تحديث سجل خدمة ${cleanName || shift.personName}`);
    } catch (err) {
      pushToast('error', 'تعذر تعديل سجل الخدمة');
      handleFirestoreError(err, OperationType.UPDATE, `security_shifts/${shift.id}`);
    }
  };

  const handleDeleteSecurityShift = (shift: SecurityShift) => {
    setConfirmState({
      open: true,
      title: 'حذف سجل خدمة',
      message: `هل تريد حذف سجل خدمة "${shift.personName}" (${shift.dateKey}) نهائياً؟`,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        try {
          await deleteDoc(doc(db, 'security_shifts', shift.id));
          pushToast('success', 'تم حذف سجل الخدمة');
        } catch (err) {
          pushToast('error', 'تعذر حذف سجل الخدمة');
          handleFirestoreError(err, OperationType.DELETE, `security_shifts/${shift.id}`);
        }
      },
    });
  };

  // Editable Student Overrides & Custom Students CRUD
  const handleSaveStudent = async (payload: {
    id: string;
    name: string;
    grade: string;
    photoUrl: string;
    gate: string;
    gateTags: Array<'main' | 'gate2' | 'bus' | 'resident'>;
    drivers: Array<{ name: string; phone: string; photoUrl: string }>;
    notes: string[];
    isCustom: boolean;
  }) => {
    if (!uid) return;
    if (!isAdmin && !isSupervisor) {
      pushToast('error', 'تعديل بيانات الطلاب متاح للمشرف وغرفة التحكم فقط');
      return;
    }
    const cleanId = VALIDATION.idPattern.test(payload.id) ? payload.id : createSafeId('stu');
    const cleanName = clampStr(payload.name, 120);
    if (cleanName.length < 2) {
      pushToast('error', 'يرجى إدخال اسم الطالب');
      return;
    }
    const cleanPhoto = payload.photoUrl.trim().slice(0, 500);
    if (cleanPhoto && !/^https:\/\/.{4,}$/i.test(cleanPhoto)) {
      pushToast('error', 'يجب أن يبدأ رابط الصورة بـ https://');
      return;
    }
    const cleanDrivers = payload.drivers
      .slice(0, 10)
      .map((d) => ({
        name: clampStr(d.name, 120),
        phone: clampStr(d.phone, 32),
        photoUrl: /^https:\/\/.{4,}$/i.test(d.photoUrl.trim()) ? d.photoUrl.trim().slice(0, 500) : '',
      }))
      .filter((d) => d.name || d.phone || d.photoUrl);
    const cleanNotes = payload.notes
      .map((n) => clampStr(n, 200))
      .filter(Boolean)
      .slice(0, 10);
    const cleanGateTags = payload.gateTags.slice(0, 4);
    const existsInCloud = studentOverrides.some((s) => s.id === cleanId);
    const docData = {
      name: cleanName,
      grade: clampStr(payload.grade, 40) || 'KG',
      photoUrl: cleanPhoto,
      gate: clampStr(payload.gate, 80),
      gateTags: cleanGateTags,
      drivers: cleanDrivers,
      notes: cleanNotes,
      updatedByUid: uid,
      updatedByName: clampStr(activeOperator.name, VALIDATION.maxName),
      updatedAt: serverTimestamp(),
    };
    try {
      if (existsInCloud) {
        await updateDoc(doc(db, 'students', cleanId), docData);
      } else {
        await setDoc(doc(db, 'students', cleanId), {
          orgId: ORG_ID,
          ...docData,
          isCustom: payload.isCustom,
          createdAt: serverTimestamp(),
        });
      }
      pushToast(
        'success',
        existsInCloud || !payload.isCustom
          ? `تم حفظ تعديلات بيانات الطالب ${cleanName}`
          : `تم إضافة الطالب ${cleanName} بنجاح`,
      );
    } catch (err) {
      pushToast('error', 'تعذر حفظ بيانات الطالب');
      handleFirestoreError(
        err,
        existsInCloud ? OperationType.UPDATE : OperationType.CREATE,
        `students/${cleanId}`,
      );
    }
  };

  const handleDeleteStudentOverride = (studentId: string, studentName: string, isCustom: boolean) => {
    setConfirmState({
      open: true,
      title: isCustom ? 'حذف الطالب' : 'استعادة البيانات الأصلية',
      message: isCustom
        ? `هل تريد حذف الطالب "${studentName}" نهائياً؟`
        : `هل تريد إلغاء التعديلات المحفوظة واستعادة البيانات الأصلية للطالب "${studentName}"؟`,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        try {
          await deleteDoc(doc(db, 'students', studentId));
          pushToast(
            'success',
            isCustom ? 'تم حذف الطالب' : `تمت استعادة البيانات الأصلية للطالب ${studentName}`,
          );
        } catch (err) {
          pushToast('error', 'تعذر تنفيذ العملية');
          handleFirestoreError(err, OperationType.DELETE, `students/${studentId}`);
        }
      },
    });
  };

  // Keys & Key Audit Logs CRUD (atomic writeBatch)
  const handleAddKey = async (payload: {
    keyCode: string;
    roomName: string;
    building: string;
    totalCopies: number;
    notes: string;
  }) => {
    if (!uid) return;
    const id = createSafeId('key');
    const keyRecord: SecurityKey = {
      id,
      orgId: ORG_ID,
      keyCode: clampStr(payload.keyCode, VALIDATION.maxKeyCode),
      roomName: clampStr(payload.roomName, VALIDATION.maxName),
      building: clampStr(payload.building, VALIDATION.maxDepartment),
      totalCopies: clampInt(payload.totalCopies, 1, 50),
      status: 'available',
      currentHolder: '',
      holderDepartment: '',
      holderPhone: '',
      checkedOutAt: '',
      lastGate: activeOperator.gate,
      notes: clampStr(payload.notes, VALIDATION.maxShortNotes),
      updatedByUid: uid,
    };
    try {
      await setDoc(doc(db, 'keys', id), {
        orgId: ORG_ID,
        keyCode: keyRecord.keyCode,
        roomName: keyRecord.roomName,
        building: keyRecord.building,
        totalCopies: keyRecord.totalCopies,
        status: 'available',
        currentHolder: '',
        holderDepartment: '',
        holderPhone: '',
        checkedOutAt: '',
        lastGate: keyRecord.lastGate,
        notes: keyRecord.notes,
        updatedByUid: uid,
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected('keys', formatKeyRow(keyRecord));
      pushToast('success', `تمت إضافة المفتاح ${payload.keyCode}`);
    } catch (err) {
      pushToast('error', 'تعذر إضافة المفتاح');
      handleFirestoreError(err, OperationType.CREATE, `keys/${id}`);
    }
  };

  const handleCheckoutKey = async (
    key: SecurityKey,
    holderName: string,
    holderDept: string,
    holderPhone: string,
    gate: string,
    notes: string,
  ) => {
    if (!uid) return;
    const batch = writeBatch(db);
    const logId = createSafeId('klog');
    const cleanHolder = clampStr(holderName, VALIDATION.maxName);
    const cleanDept = clampStr(holderDept, VALIDATION.maxDepartment);
    const cleanPhone = clampStr(holderPhone, VALIDATION.maxPhone);
    const cleanGate = clampStr(gate, VALIDATION.maxGate);
    const cleanNotes = clampStr(notes, VALIDATION.maxShortNotes);
    const checkedOutAt = `${cairoNow.dateKey} ${cairoNow.timeStr}`;
    const recorderName = clampStr(activeOperator.name, VALIDATION.maxName);

    const alreadyInFirestore = keys.some((k) => k.id === key.id);
    if (alreadyInFirestore) {
      batch.update(doc(db, 'keys', key.id), {
        status: 'checked_out',
        currentHolder: cleanHolder,
        holderDepartment: cleanDept,
        holderPhone: cleanPhone,
        checkedOutAt,
        lastGate: cleanGate,
        notes: cleanNotes,
        updatedByUid: uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(doc(db, 'keys', key.id), {
        orgId: ORG_ID,
        keyCode: clampStr(key.keyCode, VALIDATION.maxKeyCode),
        roomName: clampStr(key.roomName, VALIDATION.maxName),
        building: clampStr(key.building, VALIDATION.maxDepartment),
        totalCopies: clampInt(key.totalCopies || 1, 1, 50),
        status: 'checked_out',
        currentHolder: cleanHolder,
        holderDepartment: cleanDept,
        holderPhone: cleanPhone,
        checkedOutAt,
        lastGate: cleanGate,
        notes: cleanNotes,
        updatedByUid: uid,
        updatedAt: serverTimestamp(),
      });
    }
    batch.set(doc(db, 'key_logs', logId), {
      orgId: ORG_ID,
      keyId: key.id,
      keyCode: key.keyCode,
      roomName: key.roomName,
      action: 'checkout',
      holderName: cleanHolder,
      holderDepartment: cleanDept,
      gate: cleanGate,
      dateKey: cairoNow.dateKey,
      monthKey: cairoNow.monthKey,
      timeStr: cairoNow.timeStr,
      notes: cleanNotes,
      recordedByUid: uid,
      recordedByName: recorderName,
      createdAt: serverTimestamp(),
    });
    try {
      await batch.commit();
      void upsertSheetRowIfConnected(
        'keys',
        formatKeyRow({
          ...key,
          status: 'checked_out',
          currentHolder: cleanHolder,
          holderDepartment: cleanDept,
          holderPhone: cleanPhone,
          checkedOutAt,
          lastGate: cleanGate,
          notes: cleanNotes,
          updatedByUid: uid,
        }),
      );
      void upsertSheetRowIfConnected(
        'keyLogs',
        formatKeyLogRow({
          id: logId,
          orgId: ORG_ID,
          keyId: key.id,
          keyCode: key.keyCode,
          roomName: key.roomName,
          action: 'checkout',
          holderName: cleanHolder,
          holderDepartment: cleanDept,
          gate: cleanGate,
          dateKey: cairoNow.dateKey,
          monthKey: cairoNow.monthKey,
          timeStr: cairoNow.timeStr,
          notes: cleanNotes,
          recordedByUid: uid,
          recordedByName: recorderName,
        }),
      );
      pushToast('success', `تم صرف مفتاح ${key.keyCode} لـ ${holderName}`);
    } catch (err) {
      pushToast('error', 'تعذر صرف المفتاح');
      handleFirestoreError(err, OperationType.WRITE, `keys/${key.id}`);
    }
  };

  const handleReturnKey = async (key: SecurityKey, gate: string, notes: string) => {
    if (!uid) return;
    const batch = writeBatch(db);
    const logId = createSafeId('klog');
    const cleanGate = clampStr(gate || key.lastGate, VALIDATION.maxGate);
    const cleanLogGate = clampStr(gate || key.lastGate || activeOperator.gate, VALIDATION.maxGate);
    const cleanHolder = clampStr(key.currentHolder || 'مستلم', VALIDATION.maxName);
    const cleanDept = clampStr(key.holderDepartment, VALIDATION.maxDepartment);
    const cleanNotes = clampStr(notes, VALIDATION.maxShortNotes);
    const recorderName = clampStr(activeOperator.name, VALIDATION.maxName);

    batch.update(doc(db, 'keys', key.id), {
      status: 'available',
      currentHolder: '',
      holderDepartment: '',
      holderPhone: '',
      checkedOutAt: '',
      lastGate: cleanGate,
      notes: cleanNotes,
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'key_logs', logId), {
      orgId: ORG_ID,
      keyId: key.id,
      keyCode: key.keyCode,
      roomName: key.roomName,
      action: 'return',
      holderName: cleanHolder,
      holderDepartment: cleanDept,
      gate: cleanLogGate,
      dateKey: cairoNow.dateKey,
      monthKey: cairoNow.monthKey,
      timeStr: cairoNow.timeStr,
      notes: cleanNotes,
      recordedByUid: uid,
      recordedByName: recorderName,
      createdAt: serverTimestamp(),
    });
    try {
      await batch.commit();
      void upsertSheetRowIfConnected(
        'keys',
        formatKeyRow({
          ...key,
          status: 'available',
          currentHolder: '',
          holderDepartment: '',
          holderPhone: '',
          checkedOutAt: '',
          lastGate: cleanGate,
          notes: cleanNotes,
          updatedByUid: uid,
        }),
      );
      void upsertSheetRowIfConnected(
        'keyLogs',
        formatKeyLogRow({
          id: logId,
          orgId: ORG_ID,
          keyId: key.id,
          keyCode: key.keyCode,
          roomName: key.roomName,
          action: 'return',
          holderName: cleanHolder,
          holderDepartment: cleanDept,
          gate: cleanLogGate,
          dateKey: cairoNow.dateKey,
          monthKey: cairoNow.monthKey,
          timeStr: cairoNow.timeStr,
          notes: cleanNotes,
          recordedByUid: uid,
          recordedByName: recorderName,
        }),
      );
      pushToast('success', `تم استلام مفتاح ${key.keyCode} بنجاح`);
    } catch (err) {
      pushToast('error', 'تعذر استلام المفتاح');
      handleFirestoreError(err, OperationType.WRITE, `keys/${key.id}`);
    }
  };

  const handleDeleteKey = (key: SecurityKey) => {
    setConfirmState({
      open: true,
      title: 'حذف مفتاح',
      message: `هل تريد حذف المفتاح ${key.keyCode} (${key.roomName}) من قائمة المفاتيح؟`,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        try {
          await deleteDoc(doc(db, 'keys', key.id));
          pushToast('success', 'تم حذف المفتاح');
        } catch (err) {
          pushToast('error', 'تعذر حذف المفتاح');
          handleFirestoreError(err, OperationType.DELETE, `keys/${key.id}`);
        }
      },
    });
  };

  // Patrols CRUD
  const handleAddPatrol = async (payload: {
    checkpoint: string;
    zone: string;
    inspectorName: string;
    gate: string;
    result: PatrolResult;
    notes: string;
    timeStr?: string;
  }) => {
    if (!uid) return;
    const id = createSafeId('ptr');
    const effectiveTime =
      canEditTime && payload.timeStr && VALIDATION.timePattern.test(payload.timeStr)
        ? payload.timeStr
        : cairoNow.timeStr;
    const patrolRecord: PatrolRound = {
      id,
      orgId: ORG_ID,
      checkpoint: clampStr(payload.checkpoint, VALIDATION.maxName),
      zone: clampStr(payload.zone, VALIDATION.maxDepartment),
      inspectorName: clampStr(payload.inspectorName, VALIDATION.maxName),
      gate: clampStr(payload.gate, VALIDATION.maxGate),
      dateKey: cairoNow.dateKey,
      monthKey: cairoNow.monthKey,
      timeStr: effectiveTime,
      result: payload.result,
      notes: clampStr(payload.notes, VALIDATION.maxNotes),
      recordedByUid: uid,
    };
    try {
      await setDoc(doc(db, 'patrols', id), {
        orgId: ORG_ID,
        checkpoint: patrolRecord.checkpoint,
        zone: patrolRecord.zone,
        inspectorName: patrolRecord.inspectorName,
        gate: patrolRecord.gate,
        dateKey: patrolRecord.dateKey,
        monthKey: patrolRecord.monthKey,
        timeStr: patrolRecord.timeStr,
        result: patrolRecord.result,
        notes: patrolRecord.notes,
        recordedByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected('patrols', formatPatrolRow(patrolRecord));
      pushToast('success', 'تم توثيق الجولة الأمنية');
    } catch (err) {
      pushToast('error', 'تعذر حفظ الجولة');
      handleFirestoreError(err, OperationType.CREATE, `patrols/${id}`);
    }
  };

  const handleUpdatePatrolResult = async (patrol: PatrolRound, result: PatrolResult) => {
    try {
      await updateDoc(doc(db, 'patrols', patrol.id), {
        result,
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected('patrols', formatPatrolRow({ ...patrol, result }));
      pushToast('success', 'تم تحديث حالة الجولة');
    } catch (err) {
      pushToast('error', 'تعذر تحديث الحالة');
      handleFirestoreError(err, OperationType.UPDATE, `patrols/${patrol.id}`);
    }
  };

  const handleUpdatePatrolTime = async (patrol: PatrolRound, timeStr: string) => {
    if (!canEditTime) {
      pushToast('error', 'تعديل الوقت متاح للمشرف وغرفة التحكم فقط');
      return;
    }
    if (!VALIDATION.timePattern.test(timeStr)) {
      pushToast('error', 'يرجى إدخال وقت صحيح');
      return;
    }
    try {
      await updateDoc(doc(db, 'patrols', patrol.id), {
        timeStr,
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected('patrols', formatPatrolRow({ ...patrol, timeStr }));
      pushToast('success', 'تم تعديل وقت الجولة الأمنية');
    } catch (err) {
      pushToast('error', 'تعذر تعديل وقت الجولة — تأكد من الصلاحيات وحاول مرة أخرى');
      handleFirestoreError(err, OperationType.UPDATE, `patrols/${patrol.id}`);
    }
  };

  const handleDeletePatrol = (patrol: PatrolRound) => {
    setConfirmState({
      open: true,
      title: 'حذف جولة تفقد',
      message: `هل تريد حذف جولة "${patrol.checkpoint}"؟`,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        try {
          await deleteDoc(doc(db, 'patrols', patrol.id));
          pushToast('success', 'تم حذف الجولة');
        } catch (err) {
          pushToast('error', 'تعذر حذف الجولة');
          handleFirestoreError(err, OperationType.DELETE, `patrols/${patrol.id}`);
        }
      },
    });
  };

  // Incidents CRUD
  // Gate Shift Custody CRUD (Cash, Packages, Temporary Items during gate duty)
  const handleAddGateCustody = async (payload: {
    custodyType: GateCustodyType;
    description: string;
    gate: string;
    fromPerson: string;
    notes: string;
    receivedTime?: string;
  }) => {
    if (!uid) return;
    const id = createSafeId('gcust');
    const resolvedTime =
      canEditTime && payload.receivedTime && VALIDATION.timePattern.test(payload.receivedTime)
        ? payload.receivedTime
        : cairoNow.timeStr;
    const record: GateCustody = {
      id,
      orgId: ORG_ID,
      custodyType: payload.custodyType,
      description: clampStr(payload.description, VALIDATION.maxShortNotes),
      gate: clampStr(payload.gate, VALIDATION.maxGate),
      fromPerson: clampStr(payload.fromPerson, VALIDATION.maxName),
      dateKey: cairoNow.dateKey,
      monthKey: cairoNow.monthKey,
      receivedTime: resolvedTime,
      status: 'held',
      deliveredTo: '',
      deliveredDateKey: '',
      deliveredTime: '',
      notes: clampStr(payload.notes, VALIDATION.maxShortNotes),
      deliveredNotes: '',
      recordedByUid: uid,
      recordedByName: clampStr(activeOperator.name, VALIDATION.maxName),
    };
    try {
      await setDoc(doc(db, 'gate_custodies', id), {
        orgId: ORG_ID,
        custodyType: record.custodyType,
        description: record.description,
        gate: record.gate,
        fromPerson: record.fromPerson,
        dateKey: record.dateKey,
        monthKey: record.monthKey,
        receivedTime: record.receivedTime,
        status: 'held',
        deliveredTo: '',
        deliveredDateKey: '',
        deliveredTime: '',
        notes: record.notes,
        deliveredNotes: '',
        recordedByUid: uid,
        recordedByName: record.recordedByName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected('gateCustodies', formatGateCustodyRow(record));
      pushToast('success', 'تم تسجيل استلام العهدة في أحوال البوابة');
    } catch (err) {
      pushToast('error', 'تعذر تسجيل العهدة');
      handleFirestoreError(err, OperationType.CREATE, `gate_custodies/${id}`);
    }
  };

  const handleDeliverGateCustody = async (
    custody: GateCustody,
    deliveredTo: string,
    deliveredNotes: string,
    deliveredTimeOverride?: string,
  ) => {
    const cleanRecipient = clampStr(deliveredTo, VALIDATION.maxName);
    if (!cleanRecipient) return;
    const resolvedTime =
      canEditTime && deliveredTimeOverride && VALIDATION.timePattern.test(deliveredTimeOverride)
        ? deliveredTimeOverride
        : cairoNow.timeStr;
    const cleanNotes = clampStr(deliveredNotes, VALIDATION.maxShortNotes);
    const updated: GateCustody = {
      ...custody,
      status: 'handed_over',
      deliveredTo: cleanRecipient,
      deliveredDateKey: cairoNow.dateKey,
      deliveredTime: resolvedTime,
      deliveredNotes: cleanNotes,
    };
    try {
      await updateDoc(doc(db, 'gate_custodies', custody.id), {
        status: 'handed_over',
        deliveredTo: cleanRecipient,
        deliveredDateKey: updated.deliveredDateKey,
        deliveredTime: resolvedTime,
        deliveredNotes: cleanNotes,
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected('gateCustodies', formatGateCustodyRow(updated));
      pushToast('success', `تم التسلم إلى ${cleanRecipient}`);
    } catch (err) {
      pushToast('error', 'تعذر تسجيل التسلم');
      handleFirestoreError(err, OperationType.UPDATE, `gate_custodies/${custody.id}`);
    }
  };

  const handleUpdateGateCustody = async (
    custody: GateCustody,
    patch: {
      custodyType: GateCustodyType;
      description: string;
      fromPerson: string;
      receivedTime: string;
      deliveredTo: string;
      deliveredTime: string;
      notes: string;
      deliveredNotes: string;
    },
  ) => {
    if (!canEditTime) {
      pushToast('error', 'التعديل متاح للمشرف وغرفة التحكم فقط');
      return;
    }
    if (!VALIDATION.timePattern.test(patch.receivedTime)) return;
    const cleanDeliveredTime =
      patch.deliveredTime && VALIDATION.timePattern.test(patch.deliveredTime)
        ? patch.deliveredTime
        : '';
    const cleanDeliveredTo = clampStr(patch.deliveredTo, VALIDATION.maxName);
    const nextStatus: 'held' | 'handed_over' = cleanDeliveredTo ? 'handed_over' : 'held';
    const nextDeliveredDateKey = cleanDeliveredTo ? custody.deliveredDateKey || cairoNow.dateKey : '';
    const updated: GateCustody = {
      ...custody,
      custodyType: patch.custodyType,
      description: clampStr(patch.description, VALIDATION.maxShortNotes),
      fromPerson: clampStr(patch.fromPerson, VALIDATION.maxName),
      receivedTime: patch.receivedTime,
      deliveredTo: cleanDeliveredTo,
      deliveredDateKey: nextDeliveredDateKey,
      deliveredTime: cleanDeliveredTime,
      notes: clampStr(patch.notes, VALIDATION.maxShortNotes),
      deliveredNotes: clampStr(patch.deliveredNotes, VALIDATION.maxShortNotes),
      status: nextStatus,
    };
    try {
      await updateDoc(doc(db, 'gate_custodies', custody.id), {
        custodyType: updated.custodyType,
        description: updated.description,
        fromPerson: updated.fromPerson,
        receivedTime: updated.receivedTime,
        deliveredTo: updated.deliveredTo,
        deliveredDateKey: updated.deliveredDateKey,
        deliveredTime: updated.deliveredTime,
        notes: updated.notes,
        deliveredNotes: updated.deliveredNotes,
        status: updated.status,
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected('gateCustodies', formatGateCustodyRow(updated));
      pushToast('success', 'تم تحديث سجل العهدة');
    } catch (err) {
      pushToast('error', 'تعذر تحديث سجل العهدة');
      handleFirestoreError(err, OperationType.UPDATE, `gate_custodies/${custody.id}`);
    }
  };

  const handleDeleteGateCustody = (custody: GateCustody) => {
    setConfirmState({
      open: true,
      title: 'حذف سجل عهدة',
      message: `هل تريد حذف العهدة «${custody.description}»؟`,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        try {
          await deleteDoc(doc(db, 'gate_custodies', custody.id));
          pushToast('success', 'تم حذف سجل العهدة');
        } catch (err) {
          pushToast('error', 'تعذر حذف سجل العهدة');
          handleFirestoreError(err, OperationType.DELETE, `gate_custodies/${custody.id}`);
        }
      },
    });
  };

  // Gate Status & Shift Handover CRUD
  const handleAddHandover = async (payload: {
    gate: string;
    shift: string;
    gateCondition: GateCondition;
    statusDetails: string;
    handedOverBy: string;
    receivedBy: string;
    custodyItems: string;
    durationNote?: string;
    timeStr?: string;
  }) => {
    if (!uid) return;
    const id = createSafeId('hnd');
    const resolvedTime =
      canEditTime && payload.timeStr && VALIDATION.timePattern.test(payload.timeStr)
        ? payload.timeStr
        : cairoNow.timeStr;
    const handoverRecord: GateHandover = {
      id,
      orgId: ORG_ID,
      gate: clampStr(payload.gate, VALIDATION.maxGate),
      shift: clampStr(payload.shift, VALIDATION.maxShift),
      dateKey: cairoNow.dateKey,
      monthKey: cairoNow.monthKey,
      timeStr: resolvedTime,
      gateCondition: payload.gateCondition,
      statusDetails: clampStr(payload.statusDetails, VALIDATION.maxDescription),
      handedOverBy: clampStr(payload.handedOverBy, VALIDATION.maxName),
      receivedBy: clampStr(payload.receivedBy, VALIDATION.maxName),
      custodyItems: clampStr(payload.custodyItems, VALIDATION.maxShortNotes),
      status: 'active',
      endDateKey: '',
      endTime: '',
      durationNote: clampStr(payload.durationNote || '', VALIDATION.maxNotes),
      reportedIncidentId: '',
      recordedByUid: uid,
      recordedByName: clampStr(activeOperator.name, VALIDATION.maxName),
    };
    try {
      await setDoc(doc(db, 'gate_handovers', id), {
        orgId: ORG_ID,
        gate: handoverRecord.gate,
        shift: handoverRecord.shift,
        dateKey: handoverRecord.dateKey,
        monthKey: handoverRecord.monthKey,
        timeStr: handoverRecord.timeStr,
        gateCondition: handoverRecord.gateCondition,
        statusDetails: handoverRecord.statusDetails,
        handedOverBy: handoverRecord.handedOverBy,
        receivedBy: handoverRecord.receivedBy,
        custodyItems: handoverRecord.custodyItems,
        status: 'active',
        endDateKey: '',
        endTime: '',
        durationNote: handoverRecord.durationNote,
        reportedIncidentId: '',
        recordedByUid: uid,
        recordedByName: handoverRecord.recordedByName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected('handovers', formatGateHandoverRow(handoverRecord));
      pushToast('success', 'تم تسجيل أحوال البوابة في سجل التسليم والتسلم');
    } catch (err) {
      pushToast('error', 'تعذر تسجيل أحوال البوابة');
      handleFirestoreError(err, OperationType.CREATE, `gate_handovers/${id}`);
    }
  };

  const handleEndHandover = async (
    handover: GateHandover,
    durationNote: string,
    endTimeOverride?: string,
  ) => {
    const resolvedEndTime =
      canEditTime && endTimeOverride && VALIDATION.timePattern.test(endTimeOverride)
        ? endTimeOverride
        : cairoNow.timeStr;
    const cleanNote = clampStr(durationNote, VALIDATION.maxNotes);
    const updated: GateHandover = {
      ...handover,
      status: 'ended',
      endDateKey: cairoNow.dateKey,
      endTime: resolvedEndTime,
      durationNote: cleanNote,
    };
    try {
      await updateDoc(doc(db, 'gate_handovers', handover.id), {
        status: 'ended',
        endDateKey: updated.endDateKey,
        endTime: updated.endTime,
        durationNote: updated.durationNote,
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected('handovers', formatGateHandoverRow(updated));
      pushToast('success', `تم تسجيل الانتهاء الساعة ${resolvedEndTime}`);
    } catch (err) {
      pushToast('error', 'تعذر تسجيل الانتهاء');
      handleFirestoreError(err, OperationType.UPDATE, `gate_handovers/${handover.id}`);
    }
  };

  const handleUpdateHandoverDurationNote = async (
    handover: GateHandover,
    durationNote: string,
  ) => {
    const cleanNote = clampStr(durationNote, VALIDATION.maxNotes);
    const updated: GateHandover = {
      ...handover,
      durationNote: cleanNote,
    };
    try {
      await updateDoc(doc(db, 'gate_handovers', handover.id), {
        durationNote: cleanNote,
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected('handovers', formatGateHandoverRow(updated));
      pushToast('success', 'تم حفظ أحوال طول المدة');
    } catch (err) {
      pushToast('error', 'تعذر تحديث أحوال طول المدة');
      handleFirestoreError(err, OperationType.UPDATE, `gate_handovers/${handover.id}`);
    }
  };

  const handleReportHandoverIncident = async (
    handover: GateHandover,
    payload: {
      title: string;
      severity: IncidentSeverity;
      description: string;
      actionTaken: string;
      photoFiles?: File[];
    },
  ) => {
    if (!uid) return;
    let photoUrls: string[] = [];
    if (payload.photoFiles && payload.photoFiles.length > 0) {
      try {
        photoUrls = await uploadIncidentPhotosToDrive(payload.photoFiles, payload.title || 'بلاغ-بوابة');
      } catch (err) {
        pushToast(
          'error',
          err instanceof Error ? err.message : 'تعذر رفع صور البلاغ إلى Google Drive',
        );
        return;
      }
    }
    const incId = createSafeId('inc');
    const incidentRecord: IncidentReport = {
      id: incId,
      orgId: ORG_ID,
      title: clampStr(payload.title, 140),
      severity: payload.severity,
      zone: clampStr(handover.gate, VALIDATION.maxDepartment),
      dateKey: cairoNow.dateKey,
      monthKey: cairoNow.monthKey,
      timeStr: cairoNow.timeStr,
      description: clampStr(payload.description, VALIDATION.maxDescription),
      actionTaken: clampStr(payload.actionTaken, VALIDATION.maxActionTaken),
      status: 'open',
      ...(photoUrls.length > 0 ? { photoUrls } : {}),
      recordedByUid: uid,
      recordedByName: clampStr(activeOperator.name, VALIDATION.maxName),
    };
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'incidents', incId), {
        orgId: ORG_ID,
        title: incidentRecord.title,
        severity: incidentRecord.severity,
        zone: incidentRecord.zone,
        dateKey: incidentRecord.dateKey,
        monthKey: incidentRecord.monthKey,
        timeStr: incidentRecord.timeStr,
        description: incidentRecord.description,
        actionTaken: incidentRecord.actionTaken,
        status: 'open',
        ...(photoUrls.length > 0 ? { photoUrls } : {}),
        recordedByUid: uid,
        recordedByName: incidentRecord.recordedByName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'gate_handovers', handover.id), {
        reportedIncidentId: incId,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      void upsertSheetRowIfConnected('incidents', formatIncidentRow(incidentRecord));
      void upsertSheetRowIfConnected(
        'handovers',
        formatGateHandoverRow({ ...handover, reportedIncidentId: incId }),
      );
      pushToast(
        'success',
        photoUrls.length > 0
          ? `تم رفع البلاغ مع ${photoUrls.length} صور في سجل البلاغات وGoogle Drive`
          : 'تم رفع البلاغ وحفظه في سجل البلاغات والحوادث',
      );
    } catch (err) {
      pushToast('error', 'تعذر رفع البلاغ');
      handleFirestoreError(err, OperationType.WRITE, `gate_handovers/${handover.id}`);
    }
  };

  const handleUpdateHandover = async (
    handover: GateHandover,
    patch: {
      timeStr: string;
      gateCondition: GateCondition;
      statusDetails: string;
      handedOverBy: string;
      receivedBy: string;
      custodyItems: string;
      durationNote: string;
      endTime: string;
    },
  ) => {
    if (!canEditTime) {
      pushToast('error', 'التعديل متاح للمشرف وغرفة التحكم فقط');
      return;
    }
    if (!VALIDATION.timePattern.test(patch.timeStr)) return;
    const cleanEndTime =
      patch.endTime && VALIDATION.timePattern.test(patch.endTime) ? patch.endTime : '';
    const nextStatus: 'active' | 'ended' = cleanEndTime ? 'ended' : 'active';
    const nextEndDateKey = cleanEndTime ? handover.endDateKey || cairoNow.dateKey : '';
    const updated: GateHandover = {
      ...handover,
      timeStr: patch.timeStr,
      gateCondition: patch.gateCondition,
      statusDetails: clampStr(patch.statusDetails, VALIDATION.maxDescription),
      handedOverBy: clampStr(patch.handedOverBy, VALIDATION.maxName),
      receivedBy: clampStr(patch.receivedBy, VALIDATION.maxName),
      custodyItems: clampStr(patch.custodyItems, VALIDATION.maxShortNotes),
      durationNote: clampStr(patch.durationNote, VALIDATION.maxNotes),
      endTime: cleanEndTime,
      endDateKey: nextEndDateKey,
      status: nextStatus,
    };
    try {
      await updateDoc(doc(db, 'gate_handovers', handover.id), {
        timeStr: updated.timeStr,
        gateCondition: updated.gateCondition,
        statusDetails: updated.statusDetails,
        handedOverBy: updated.handedOverBy,
        receivedBy: updated.receivedBy,
        custodyItems: updated.custodyItems,
        durationNote: updated.durationNote,
        endTime: updated.endTime,
        endDateKey: updated.endDateKey,
        status: updated.status,
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected('handovers', formatGateHandoverRow(updated));
      pushToast('success', 'تم تحديث سجل التسليم والتسلم');
    } catch (err) {
      pushToast('error', 'تعذر تحديث سجل التسليم والتسلم');
      handleFirestoreError(err, OperationType.UPDATE, `gate_handovers/${handover.id}`);
    }
  };

  const handleDeleteHandover = (handover: GateHandover) => {
    setConfirmState({
      open: true,
      title: 'حذف سجل تسليم واستلام',
      message: `هل تريد حذف سجل أحوال البوابة «${handover.gate}» بتاريخ ${handover.dateKey}؟`,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        try {
          await deleteDoc(doc(db, 'gate_handovers', handover.id));
          pushToast('success', 'تم حذف السجل');
        } catch (err) {
          pushToast('error', 'تعذر حذف السجل');
          handleFirestoreError(err, OperationType.DELETE, `gate_handovers/${handover.id}`);
        }
      },
    });
  };

  const handleCreateIncident = async (payload: {
    title: string;
    severity: IncidentSeverity;
    zone: string;
    description: string;
    actionTaken: string;
    photoFiles?: File[];
  }) => {
    if (!uid) return;
    let photoUrls: string[] = [];
    if (payload.photoFiles && payload.photoFiles.length > 0) {
      try {
        photoUrls = await uploadIncidentPhotosToDrive(payload.photoFiles, payload.title || 'بلاغ');
      } catch (err) {
        pushToast(
          'error',
          err instanceof Error ? err.message : 'تعذر رفع صور البلاغ إلى Google Drive',
        );
        return;
      }
    }
    const id = createSafeId('inc');
    const incidentRecord: IncidentReport = {
      id,
      orgId: ORG_ID,
      title: clampStr(payload.title, 140),
      severity: payload.severity,
      zone: clampStr(payload.zone, VALIDATION.maxDepartment),
      dateKey: cairoNow.dateKey,
      monthKey: cairoNow.monthKey,
      timeStr: cairoNow.timeStr,
      description: clampStr(payload.description, VALIDATION.maxDescription),
      actionTaken: clampStr(payload.actionTaken, VALIDATION.maxActionTaken),
      status: 'open',
      ...(photoUrls.length > 0 ? { photoUrls } : {}),
      recordedByUid: uid,
      recordedByName: clampStr(activeOperator.name, VALIDATION.maxName),
    };
    try {
      await setDoc(doc(db, 'incidents', id), {
        orgId: ORG_ID,
        title: incidentRecord.title,
        severity: incidentRecord.severity,
        zone: incidentRecord.zone,
        dateKey: incidentRecord.dateKey,
        monthKey: incidentRecord.monthKey,
        timeStr: incidentRecord.timeStr,
        description: incidentRecord.description,
        actionTaken: incidentRecord.actionTaken,
        status: 'open',
        ...(photoUrls.length > 0 ? { photoUrls } : {}),
        recordedByUid: uid,
        recordedByName: incidentRecord.recordedByName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected('incidents', formatIncidentRow(incidentRecord));
      pushToast(
        'success',
        photoUrls.length > 0
          ? `تم تسجيل بلاغ الوردية مع ${photoUrls.length} صور`
          : 'تم تسجيل بلاغ الوردية',
      );
    } catch (err) {
      pushToast('error', 'تعذر تسجيل البلاغ');
      handleFirestoreError(err, OperationType.CREATE, `incidents/${id}`);
    }
  };

  const handleResolveIncident = async (incident: IncidentReport) => {
    const nextAction = incident.actionTaken || `تم الإغلاق بواسطة ${activeOperator.name}`;
    try {
      await updateDoc(doc(db, 'incidents', incident.id), {
        status: 'resolved',
        actionTaken: nextAction,
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected(
        'incidents',
        formatIncidentRow({ ...incident, status: 'resolved', actionTaken: nextAction }),
      );
      pushToast('success', 'تم إغلاق البلاغ');
    } catch (err) {
      pushToast('error', 'تعذر إغلاق البلاغ');
      handleFirestoreError(err, OperationType.UPDATE, `incidents/${incident.id}`);
    }
  };

  const handleAttachIncidentPhotos = async (incident: IncidentReport, files: File[]) => {
    if (!files || files.length === 0) return;
    try {
      const uploaded = await uploadIncidentPhotosToDrive(files, incident.title || 'بلاغ');
      if (uploaded.length === 0) {
        pushToast('warning', tr('لم يتم رفع أي صور — تأكد من الربط مع Google Drive', 'No photos uploaded — check Google Drive connection'));
        return;
      }
      const nextUrls = [...(incident.photoUrls || []), ...uploaded].slice(0, 5);
      await updateDoc(doc(db, 'incidents', incident.id), {
        photoUrls: nextUrls,
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected(
        'incidents',
        formatIncidentRow({ ...incident, photoUrls: nextUrls }),
      );
      pushToast(
        'success',
        tr(`تم إرفاق ${uploaded.length} صورة بالبلاغ`, `Attached ${uploaded.length} photo(s) to incident`),
      );
    } catch (err) {
      pushToast('error', tr('تعذر إرفاق الصور بالبلاغ', 'Failed to attach photos'));
      handleFirestoreError(err, OperationType.UPDATE, `incidents/${incident.id}`);
    }
  };

  // Admin Settings & RBAC
  const handleSaveSettings = async (next: Omit<CampusSettings, 'updatedByUid' | 'updatedAt'>) => {
    if (!uid) return;
    try {
      await setDoc(doc(db, 'settings', 'campus'), {
        ...next,
        orgId: ORG_ID,
        schoolNameAr: clampStr(next.schoolNameAr, VALIDATION.maxName),
        schoolNameEn: clampStr(next.schoolNameEn, VALIDATION.maxName),
        workerOvertimeHours: clampInt(next.workerOvertimeHours, 1, 24),
        whatsappNumber: clampStr(next.whatsappNumber, 24),
        emergencyPhone: clampStr(next.emergencyPhone, 24),
        gates: next.gates.slice(0, VALIDATION.maxGates),
        shifts: next.shifts.slice(0, VALIDATION.maxShifts),
        controlRoomAccessMode: next.controlRoomAccessMode ?? settings.controlRoomAccessMode ?? 'any_google',
        controlRoomCanEditTime: next.controlRoomCanEditTime ?? settings.controlRoomCanEditTime ?? true,
        controlRoomCanBroadcast: next.controlRoomCanBroadcast ?? settings.controlRoomCanBroadcast ?? true,
        controlRoomCanManageSos: next.controlRoomCanManageSos ?? settings.controlRoomCanManageSos ?? true,
        companySecurityNames: next.companySecurityNames ?? settings.companySecurityNames ?? {},
        updatedByUid: uid,
        updatedAt: serverTimestamp(),
      });
      pushToast('success', 'تم حفظ إعدادات النظام بنجاح');
    } catch (err) {
      pushToast('error', 'تعذر حفظ الإعدادات');
      handleFirestoreError(err, OperationType.WRITE, 'settings/campus');
    }
  };

  const handleUpdateControlRoomPolicy = async (
    patch: Partial<
      Pick<
        CampusSettings,
        | 'controlRoomAccessMode'
        | 'controlRoomCanEditTime'
        | 'controlRoomCanBroadcast'
        | 'controlRoomCanManageSos'
      >
    >,
  ) => {
    if (!uid || !isAdmin) return;
    try {
      if (hasCampusSettings) {
        await updateDoc(doc(db, 'settings', 'campus'), {
          ...patch,
          updatedByUid: uid,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'settings', 'campus'), {
          ...DEFAULT_SETTINGS,
          ...settings,
          ...patch,
          orgId: ORG_ID,
          schoolNameAr: clampStr(settings.schoolNameAr, VALIDATION.maxName),
          schoolNameEn: clampStr(settings.schoolNameEn, VALIDATION.maxName),
          workerOvertimeHours: clampInt(settings.workerOvertimeHours, 1, 24),
          whatsappNumber: clampStr(settings.whatsappNumber, 24),
          emergencyPhone: clampStr(settings.emergencyPhone, 24),
          gates: settings.gates.slice(0, VALIDATION.maxGates),
          shifts: settings.shifts.slice(0, VALIDATION.maxShifts),
          updatedByUid: uid,
          updatedAt: serverTimestamp(),
        });
      }
      pushToast('success', 'تم تحديث صلاحيات غرفة التحكم فوراً');
    } catch (err) {
      pushToast('error', 'تعذر تحديث صلاحيات غرفة التحكم');
      handleFirestoreError(err, OperationType.UPDATE, 'settings/campus');
    }
  };

  const handleSaveMember = async (m: {
    uid: string;
    email: string;
    displayName: string;
    role: MemberRole;
    gate: string;
    shift: string;
    phone: string;
    active: boolean;
  }) => {
    if (!uid) return;
    if (!VALIDATION.idPattern.test(m.uid)) {
      pushToast('error', 'معرف الحساب UID غير صالح');
      return;
    }
    try {
      await setDoc(doc(db, 'members', m.uid), {
        uid: m.uid,
        email: clampStr(m.email, VALIDATION.maxEmail),
        displayName: clampStr(m.displayName, VALIDATION.maxName),
        role: m.role,
        gate: clampStr(m.gate, VALIDATION.maxGate),
        shift: clampStr(m.shift, VALIDATION.maxShift),
        phone: clampStr(m.phone, VALIDATION.maxPhone),
        active: m.active,
        createdByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      pushToast('success', `تم اعتماد حساب ${m.displayName}`);
    } catch (err) {
      pushToast('error', 'تعذر اعتماد الحساب');
      handleFirestoreError(err, OperationType.WRITE, `members/${m.uid}`);
    }
  };

  const handleToggleMemberActive = async (m: MemberDoc) => {
    try {
      await updateDoc(doc(db, 'members', m.uid), {
        active: !m.active,
        updatedAt: serverTimestamp(),
      });
      pushToast('info', m.active ? `تم إيقاف ${m.displayName}` : `تم تفعيل ${m.displayName}`);
    } catch (err) {
      pushToast('error', 'تعذر تعديل حالة الحساب');
      handleFirestoreError(err, OperationType.UPDATE, `members/${m.uid}`);
    }
  };

  const handleDeleteMember = (m: MemberDoc) => {
    setConfirmState({
      open: true,
      title: 'حذف حساب معتمد',
      message: `هل تريد إلغاء صلاحيات الحساب ${m.displayName} (${m.email}) نهائياً؟`,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        try {
          await deleteDoc(doc(db, 'members', m.uid));
          pushToast('success', 'تم حذف الحساب');
        } catch (err) {
          pushToast('error', 'تعذر حذف الحساب');
          handleFirestoreError(err, OperationType.DELETE, `members/${m.uid}`);
        }
      },
    });
  };

  const handleSaveControlRoomAccess = async (entry: {
    email: string;
    displayName: string;
    role: ControlRoomAccessRole;
  }) => {
    if (!uid || !isAdmin) return;
    const cleanEmail = entry.email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail) || cleanEmail.length > 120) {
      pushToast('error', 'يرجى إدخال بريد Google إلكتروني صحيح');
      return;
    }
    const cleanName = clampStr(entry.displayName.trim(), VALIDATION.maxName);
    if (cleanName.length < 2) {
      pushToast('error', 'يرجى إدخال الاسم');
      return;
    }
    const id = emailToAccessId(cleanEmail);
    if (!VALIDATION.idPattern.test(id)) {
      pushToast('error', 'تعذر إنشاء معرف صالح لهذا البريد');
      return;
    }
    const existing = controlRoomList.find((item) => item.id === id);
    try {
      if (existing) {
        await updateDoc(doc(db, 'control_room_access', id), {
          displayName: cleanName,
          role: entry.role,
          active: true,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'control_room_access', id), {
          id,
          email: cleanEmail,
          displayName: cleanName,
          role: entry.role,
          active: true,
          createdByUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      pushToast('success', `تم السماح لـ ${cleanName} (${cleanEmail}) بدخول غرفة التحكم`);
    } catch (err) {
      pushToast('error', 'تعذر إضافة البريد إلى غرفة التحكم');
      handleFirestoreError(err, OperationType.WRITE, `control_room_access/${id}`);
    }
  };

  const handleToggleControlRoomAccess = async (entry: ControlRoomAccessDoc) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'control_room_access', entry.id), {
        active: !entry.active,
        updatedAt: serverTimestamp(),
      });
      pushToast('info', entry.active ? `تم إيقاف دخول ${entry.displayName}` : `تم تفعيل دخول ${entry.displayName}`);
    } catch (err) {
      pushToast('error', 'تعذر تحديث حالة الصلاحية');
      handleFirestoreError(err, OperationType.UPDATE, `control_room_access/${entry.id}`);
    }
  };

  const handleChangeControlRoomRole = async (entry: ControlRoomAccessDoc, role: ControlRoomAccessRole) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'control_room_access', entry.id), {
        role,
        updatedAt: serverTimestamp(),
      });
      pushToast('success', `تم تحديث صلاحية ${entry.displayName}`);
    } catch (err) {
      pushToast('error', 'تعذر تحديث الصلاحية');
      handleFirestoreError(err, OperationType.UPDATE, `control_room_access/${entry.id}`);
    }
  };

  const handleDeleteControlRoomAccess = (entry: ControlRoomAccessDoc) => {
    if (!isAdmin) return;
    setConfirmState({
      open: true,
      title: 'إزالة صلاحية غرفة التحكم',
      message: `هل تريد منع "${entry.displayName}" (${entry.email}) من دخول غرفة التحكم؟`,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        try {
          await deleteDoc(doc(db, 'control_room_access', entry.id));
          pushToast('success', 'تمت الإزالة من قائمة غرفة التحكم');
        } catch (err) {
          pushToast('error', 'تعذر الإزالة');
          handleFirestoreError(err, OperationType.DELETE, `control_room_access/${entry.id}`);
        }
      },
    });
  };

  const handleAddTeamProfile = async (p: {
    fullName: string;
    username: string;
    roleLabel: string;
    gate: string;
    shift: string;
    phone: string;
  }) => {
    if (!uid) return;
    const fullName = clampStr(p.fullName, VALIDATION.maxName);
    const username = clampStr(p.username, 40);
    const roleLabel = clampStr(p.roleLabel, 80);
    const gate = clampStr(p.gate, VALIDATION.maxGate);
    const shift = clampStr(p.shift, VALIDATION.maxShift);

    if (fullName.length < 2) {
      pushToast('error', 'الاسم الكامل يجب أن يكون حرفين على الأقل');
      return;
    }
    if (!username || !VALIDATION.usernamePattern.test(username)) {
      pushToast('error', 'المعرف يجب أن يحتوي على حروف إنجليزية وأرقام فقط (مثال: gate3)');
      return;
    }
    if (roleLabel.length < 2) {
      pushToast('error', 'المسمى الوظيفي يجب أن يكون حرفين على الأقل');
      return;
    }

    const id = createSafeId('prof');
    try {
      await setDoc(doc(db, 'team_profiles', id), {
        orgId: ORG_ID,
        fullName,
        username,
        roleLabel,
        gate,
        shift,
        phone: clampStr(p.phone, VALIDATION.maxPhone),
        active: true,
        createdByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      pushToast('success', `تمت إضافة ${fullName} لفريق الورديات`);
    } catch (err) {
      pushToast('error', 'تعذر إضافة الملف — تأكد من الصلاحيات وحاول مرة أخرى');
      handleFirestoreError(err, OperationType.CREATE, `team_profiles/${id}`);
    }
  };

  const handleUpdateTeamProfile = async (
    profile: TeamProfile,
    next: {
      fullName: string;
      roleLabel: string;
      gate: string;
      shift: string;
      phone?: string;
    },
  ) => {
    if (!uid || !isAdmin) return;
    const fullName = clampStr(next.fullName, VALIDATION.maxName);
    const roleLabel = clampStr(next.roleLabel, 80);
    const gate = clampStr(next.gate, VALIDATION.maxGate);
    const shift = clampStr(next.shift, VALIDATION.maxShift);
    const phone = clampStr(next.phone ?? profile.phone ?? '', VALIDATION.maxPhone);

    if (fullName.length < 2) {
      pushToast('error', 'الاسم الكامل يجب أن يكون حرفين على الأقل');
      return;
    }
    if (roleLabel.length < 2) {
      pushToast('error', 'المسمى الوظيفي يجب أن يكون حرفين على الأقل');
      return;
    }

    try {
      await updateDoc(doc(db, 'team_profiles', profile.id), {
        fullName,
        roleLabel,
        gate,
        shift,
        phone,
        active: profile.active,
        updatedAt: serverTimestamp(),
      });
      pushToast('success', `تم تحديث المسمى الوظيفي لـ "${fullName}" بنجاح`);
    } catch (err) {
      pushToast('error', 'تعذر تحديث بيانات العضو — تأكد من الصلاحيات وحاول مرة أخرى');
      handleFirestoreError(err, OperationType.UPDATE, `team_profiles/${profile.id}`);
    }
  };

  const handleDeleteTeamProfile = (p: TeamProfile) => {
    setConfirmState({
      open: true,
      title: 'حذف عضو من دليل الورديات',
      message: `هل تريد حذف "${p.fullName}" من قائمة تبديل الوردية؟`,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        try {
          await deleteDoc(doc(db, 'team_profiles', p.id));
          pushToast('success', 'تم الحذف');
        } catch (err) {
          pushToast('error', 'تعذر الحذف');
          handleFirestoreError(err, OperationType.DELETE, `team_profiles/${p.id}`);
        }
      },
    });
  };

  // Saved Official Security Reports & Personal Exit Permits CRUD
  const handleSaveOfficialReport = async (payload: {
    id?: string;
    reportType: OfficialReportType;
    docNumber: string;
    docDate: string;
    docDay: string;
    docTime: string;
    officerName: string;
    partyPrimary: string;
    partySecondary: string;
    partyTertiary: string;
    detailPrimary: string;
    detailSecondary: string;
    detailTertiary: string;
    notes: string;
    items: OfficialReportItem[];
  }): Promise<string | null> => {
    if (!uid) return null;

    const cleanItems = payload.items
      .filter((item) =>
        [item.code, item.name, item.spec, item.unit, item.qty, item.notes].some((v) => v.trim()),
      )
      .slice(0, 40)
      .map((item) => ({
        code: clampStr(item.code, 40),
        name: clampStr(item.name, 160),
        spec: clampStr(item.spec, 200),
        unit: clampStr(item.unit, 40),
        qty: clampStr(item.qty, 40),
        notes: clampStr(item.notes, 200),
      }));

    const cleanDocDate =
      payload.docDate && VALIDATION.dateKeyPattern.test(payload.docDate) ? payload.docDate : '';
    const cleanDocTime =
      payload.docTime && VALIDATION.timePattern.test(payload.docTime) ? payload.docTime : '';

    const sharedFields = {
      docNumber: clampStr(payload.docNumber, 40),
      docDate: cleanDocDate,
      docDay: clampStr(payload.docDay, 30),
      docTime: cleanDocTime,
      officerName: clampStr(payload.officerName, VALIDATION.maxName),
      partyPrimary: clampStr(payload.partyPrimary, VALIDATION.maxName),
      partySecondary: clampStr(payload.partySecondary, VALIDATION.maxName),
      partyTertiary: clampStr(payload.partyTertiary, VALIDATION.maxName),
      detailPrimary: clampStr(payload.detailPrimary, 200),
      detailSecondary: clampStr(payload.detailSecondary, 200),
      detailTertiary: clampStr(payload.detailTertiary, 300),
      notes: clampStr(payload.notes, 1200),
      items: cleanItems,
      updatedAt: serverTimestamp(),
    };

    const { updatedAt: _ignoredUpdatedAt, ...sheetFields } = sharedFields;
    void _ignoredUpdatedAt;

    if (payload.id) {
      try {
        await updateDoc(doc(db, 'official_reports', payload.id), sharedFields);
        const existing = officialReports.find((r) => r.id === payload.id);
        void upsertSheetRowIfConnected(
          'officialReports',
          formatOfficialReportRow({
            id: payload.id,
            orgId: existing?.orgId || ORG_ID,
            reportType: existing?.reportType || payload.reportType,
            dateKey: existing?.dateKey || cleanDocDate || cairoNow.dateKey,
            monthKey: existing?.monthKey || (cleanDocDate || cairoNow.dateKey).slice(0, 7),
            ...sheetFields,
            recordedByUid: existing?.recordedByUid || uid,
            recordedByName: existing?.recordedByName || clampStr(activeOperator.name, VALIDATION.maxName),
          }),
        );
        pushToast('success', 'تم تحديث المحضر المحفوظ بنجاح');
        return payload.id;
      } catch (err) {
        pushToast('error', 'تعذر تحديث المحضر — تأكد من الصلاحيات وحاول مرة أخرى');
        handleFirestoreError(err, OperationType.UPDATE, `official_reports/${payload.id}`);
      }
    }

    const id = createSafeId('rep');
    const dateKey = cleanDocDate || cairoNow.dateKey;
    const monthKey = dateKey.slice(0, 7);
    const recordedByName = clampStr(activeOperator.name, VALIDATION.maxName);
    try {
      await setDoc(doc(db, 'official_reports', id), {
        orgId: ORG_ID,
        reportType: payload.reportType,
        dateKey,
        monthKey,
        ...sharedFields,
        recordedByUid: uid,
        recordedByName,
        createdAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected(
        'officialReports',
        formatOfficialReportRow({
          id,
          orgId: ORG_ID,
          reportType: payload.reportType,
          dateKey,
          monthKey,
          ...sheetFields,
          recordedByUid: uid,
          recordedByName,
        }),
      );
      pushToast('success', 'تم حفظ المحضر في السجل السحابي بنجاح');
      return id;
    } catch (err) {
      pushToast('error', 'تعذر حفظ المحضر — حاول مرة أخرى');
      handleFirestoreError(err, OperationType.CREATE, `official_reports/${id}`);
    }
  };

  const handleDeleteOfficialReport = (report: OfficialReport) => {
    setConfirmState({
      open: true,
      title: 'حذف محضر محفوظ',
      message: `هل تريد حذف المحضر رقم "${report.docNumber || report.id}" نهائياً من السجل؟`,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        try {
          await deleteDoc(doc(db, 'official_reports', report.id));
          pushToast('success', 'تم حذف المحضر المحفوظ');
        } catch (err) {
          pushToast('error', 'تعذر حذف المحضر');
          handleFirestoreError(err, OperationType.DELETE, `official_reports/${report.id}`);
        }
      },
    });
  };

  // =========================================================================
  // Fire Alarm Log Handlers (Loops 1-4 Detectors & Call Points)
  // =========================================================================
  const handleCreateFireAlarm = async (payload: FireAlarmPayload) => {
    if (!uid) return;
    const id = createSafeId('fa');
    const now = getCairoParts();
    const recordedByName = clampStr(activeOperator.name || 'غرفة التحكم', 120) || 'غرفة التحكم';
    const dateKey = payload.dateKey || now.dateKey;
    const monthKey = dateKey.slice(0, 7);
    const timeStr = payload.timeStr || now.timeStr;
    const isResolved = payload.status !== 'active';
    const resolvedBy = isResolved ? recordedByName : '';
    const resolvedTime = isResolved ? now.timeStr : '';

    const fields = {
      orgId: ORG_ID,
      loop: payload.loop,
      detectorNo: clampStr(payload.detectorNo, 20),
      zoneAr: clampStr(payload.zoneAr, 140),
      zoneEn: clampStr(payload.zoneEn, 140),
      floorAr: clampStr(payload.floorAr, 40),
      placeAr: clampStr(payload.placeAr, 180),
      placeEn: clampStr(payload.placeEn, 180),
      placeNumber: clampStr(payload.placeNumber, 40),
      isCallPoint: Boolean(payload.isCallPoint),
      dateKey,
      monthKey,
      timeStr,
      status: payload.status,
      cause: payload.cause,
      actionTaken: clampStr(payload.actionTaken, 500),
      notes: clampStr(payload.notes, 400),
      resolvedBy,
      resolvedTime,
      recordedByUid: uid,
      recordedByName,
    };

    try {
      await setDoc(doc(db, 'fire_alarms', id), {
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected(
        'fireAlarms',
        formatFireAlarmRow({ id, ...fields }),
      );
      pushToast(
        payload.status === 'active' ? 'warning' : 'success',
        `تم تسجيل إنذار الحريق (LOOP ${fields.loop} — #${fields.detectorNo})`,
      );
    } catch (err) {
      pushToast('error', 'تعذر تسجيل إنذار الحريق — تحقق من البيانات وحاول مرة أخرى');
      handleFirestoreError(err, OperationType.CREATE, `fire_alarms/${id}`);
    }
  };

  const handleUpdateFireAlarm = async (id: string, payload: FireAlarmPayload) => {
    const existing = fireAlarms.find((r) => r.id === id);
    if (!existing) return;
    const now = getCairoParts();
    const operatorLabel = clampStr(activeOperator.name || 'غرفة التحكم', 120) || 'غرفة التحكم';
    const dateKey = payload.dateKey || existing.dateKey;
    const monthKey = dateKey.slice(0, 7);
    const timeStr = payload.timeStr || existing.timeStr;
    const isResolved = payload.status !== 'active';
    const resolvedBy = isResolved ? existing.resolvedBy || operatorLabel : '';
    const resolvedTime = isResolved ? existing.resolvedTime || now.timeStr : '';

    const patch = {
      loop: payload.loop,
      detectorNo: clampStr(payload.detectorNo, 20),
      zoneAr: clampStr(payload.zoneAr, 140),
      zoneEn: clampStr(payload.zoneEn, 140),
      floorAr: clampStr(payload.floorAr, 40),
      placeAr: clampStr(payload.placeAr, 180),
      placeEn: clampStr(payload.placeEn, 180),
      placeNumber: clampStr(payload.placeNumber, 40),
      isCallPoint: Boolean(payload.isCallPoint),
      dateKey,
      monthKey,
      timeStr,
      status: payload.status,
      cause: payload.cause,
      actionTaken: clampStr(payload.actionTaken, 500),
      notes: clampStr(payload.notes, 400),
      resolvedBy,
      resolvedTime,
    };

    try {
      await updateDoc(doc(db, 'fire_alarms', id), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected(
        'fireAlarms',
        formatFireAlarmRow({ ...existing, ...patch }),
      );
      pushToast('success', 'تم تحديث سجل إنذار الحريق بنجاح');
    } catch (err) {
      pushToast('error', 'تعذر تحديث سجل إنذار الحريق');
      handleFirestoreError(err, OperationType.UPDATE, `fire_alarms/${id}`);
    }
  };

  const handleQuickFireAlarmStatus = async (
    record: FireAlarmRecord,
    nextStatus: FireAlarmStatus,
  ) => {
    const now = getCairoParts();
    const operatorLabel = clampStr(activeOperator.name || 'غرفة التحكم', 120) || 'غرفة التحكم';
    const patch = {
      status: nextStatus,
      cause: record.cause,
      actionTaken: clampStr(record.actionTaken || '', 500),
      notes: clampStr(record.notes || '', 400),
      resolvedBy: nextStatus === 'active' ? '' : operatorLabel,
      resolvedTime: nextStatus === 'active' ? '' : now.timeStr,
    };
    try {
      await updateDoc(doc(db, 'fire_alarms', record.id), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
      void upsertSheetRowIfConnected(
        'fireAlarms',
        formatFireAlarmRow({ ...record, ...patch }),
      );
      pushToast(
        'success',
        `تم تحديث حالة الإنذار (#${record.detectorNo}) إلى: ${FIRE_ALARM_STATUS_LABELS[nextStatus]}`,
      );
    } catch (err) {
      pushToast('error', 'تعذر تحديث حالة الإنذار');
      handleFirestoreError(err, OperationType.UPDATE, `fire_alarms/${record.id}`);
    }
  };

  const handleDeleteFireAlarm = async (record: FireAlarmRecord) => {
    setConfirmState({
      open: true,
      title: 'حذف سجل إنذار حريق',
      message: `هل تريد حذف سجل الإنذار (LOOP ${record.loop} — #${record.detectorNo} / ${record.placeAr}) نهائياً؟`,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        try {
          await deleteDoc(doc(db, 'fire_alarms', record.id));
          pushToast('success', 'تم حذف سجل إنذار الحريق');
        } catch (err) {
          pushToast('error', 'تعذر حذف سجل إنذار الحريق');
          handleFirestoreError(err, OperationType.DELETE, `fire_alarms/${record.id}`);
        }
      },
    });
  };

  // =========================================================================
  // School Events & Parties Handlers (Reminders + Drive Links)
  // =========================================================================
  const mergedSchoolEvents = useMemo(
    () => mergeSchoolEvents(schoolEventOverrides),
    [schoolEventOverrides],
  );

  const upcomingEventReminders = useMemo(
    () => getUpcomingReminders(mergedSchoolEvents, cairoNow.dateKey),
    [mergedSchoolEvents, cairoNow.dateKey],
  );

  const cleanOptionalTime = (t: string): string =>
    VALIDATION.timePattern.test((t || '').trim()) ? t.trim() : '';

  const handleSaveSchoolEvent = async (id: string | null, payload: SchoolEventPayload) => {
    if (!uid) return;
    const targetId = id || createSafeId('evt');
    const existingCloud = schoolEventOverrides.find((r) => r.id === targetId);
    const recordedByName = clampStr(activeOperator.name || 'غرفة التحكم', 120) || 'غرفة التحكم';
    const fields = {
      title: clampStr(payload.title, 160) || 'فعالية مدرسية',
      dayLabel: clampStr(payload.dayLabel, 60),
      startDate: payload.startDate,
      endDate: VALIDATION.dateKeyPattern.test(payload.endDate) ? payload.endDate : '',
      startTime: cleanOptionalTime(payload.startTime),
      endTime: cleanOptionalTime(payload.endTime),
      audience: clampStr(payload.audience, 180),
      location: clampStr(payload.location, 160),
      driveLinks: (payload.driveLinks || [])
        .map((u) => clampStr(u, 500))
        .filter(Boolean)
        .slice(0, 5),
      posterUrl: clampStr(payload.posterUrl, 500),
      notes: clampStr(payload.notes, 600),
      status: payload.status,
      reminderDaysBefore: clampInt(payload.reminderDaysBefore, 0, 365),
      isDeleted: false,
    };

    try {
      if (existingCloud) {
        await updateDoc(doc(db, 'school_events', targetId), {
          ...fields,
          updatedAt: serverTimestamp(),
        });
        void upsertSheetRowIfConnected(
          'schoolEvents',
          formatSchoolEventRow({ ...existingCloud, ...fields }),
        );
        pushToast('success', `تم تحديث الفعالية: ${fields.title}`);
      } else {
        const docData = {
          orgId: ORG_ID,
          ...fields,
          recordedByUid: uid,
          recordedByName,
        };
        await setDoc(doc(db, 'school_events', targetId), {
          ...docData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        void upsertSheetRowIfConnected(
          'schoolEvents',
          formatSchoolEventRow({ id: targetId, ...docData }),
        );
        pushToast('success', `تم حفظ الفعالية وتفعيل التذكير قبل ${fields.reminderDaysBefore} يوم`);
      }
    } catch (err) {
      pushToast('error', 'تعذر حفظ الفعالية — تأكد من البيانات والصلاحيات');
      handleFirestoreError(
        err,
        existingCloud ? OperationType.UPDATE : OperationType.CREATE,
        `school_events/${targetId}`,
      );
    }
  };

  const handleQuickSchoolEventStatus = async (
    event: SchoolEvent,
    nextStatus: SchoolEventStatus,
  ) => {
    await handleSaveSchoolEvent(event.id, {
      title: event.title,
      dayLabel: event.dayLabel,
      startDate: event.startDate,
      endDate: event.endDate,
      startTime: event.startTime,
      endTime: event.endTime,
      audience: event.audience,
      location: event.location,
      driveLinks: event.driveLinks,
      posterUrl: event.posterUrl,
      notes: event.notes,
      status: nextStatus,
      reminderDaysBefore: event.reminderDaysBefore,
    });
    pushToast('info', `تم تغيير حالة «${event.title}» إلى: ${EVENT_STATUS_LABELS[nextStatus]}`);
  };

  const handleDeleteSchoolEvent = async (event: SchoolEvent) => {
    setConfirmState({
      open: true,
      title: 'حذف حفلة / إيفنت',
      message: `هل تريد حذف «${event.title}» (${event.startDate}) من الجدول؟`,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        const existingCloud = schoolEventOverrides.find((r) => r.id === event.id);
        try {
          if (DEFAULT_EVENT_IDS.has(event.id)) {
            if (existingCloud) {
              await updateDoc(doc(db, 'school_events', event.id), {
                isDeleted: true,
                updatedAt: serverTimestamp(),
              });
            } else if (uid) {
              await setDoc(doc(db, 'school_events', event.id), {
                orgId: ORG_ID,
                title: clampStr(event.title, 160) || 'فعالية',
                dayLabel: clampStr(event.dayLabel, 60),
                startDate: event.startDate,
                endDate: event.endDate || '',
                startTime: cleanOptionalTime(event.startTime),
                endTime: cleanOptionalTime(event.endTime),
                audience: clampStr(event.audience, 180),
                location: clampStr(event.location, 160),
                driveLinks: (event.driveLinks || []).slice(0, 5),
                posterUrl: clampStr(event.posterUrl, 500),
                notes: clampStr(event.notes, 600),
                status: event.status,
                reminderDaysBefore: clampInt(event.reminderDaysBefore, 0, 365),
                isDeleted: true,
                recordedByUid: uid,
                recordedByName: clampStr(activeOperator.name || 'غرفة التحكم', 120) || 'غرفة التحكم',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          } else {
            await deleteDoc(doc(db, 'school_events', event.id));
          }
          pushToast('success', `تم حذف «${event.title}»`);
        } catch (err) {
          pushToast('error', 'تعذر حذف الفعالية');
          handleFirestoreError(err, OperationType.DELETE, `school_events/${event.id}`);
        }
      },
    });
  };

  const totalBackupRecords =
    attendance.length +
    permits.length +
    keys.length +
    keyLogs.length +
    patrols.length +
    handovers.length +
    gateCustodies.length +
    incidents.length +
    officialReports.length +
    roster.length +
    regularVisitors.length +
    residents.length +
    residentLogs.length +
    securityShifts.length +
    studentOverrides.length +
    teamProfiles.length +
    sosAlerts.length +
    gateInstructions.length +
    fireAlarms.length +
    mergedSchoolEvents.length;

  const buildFullBackupPayload = (): FullDriveBackupPayload => {
    const now = getCairoParts();
    return {
      schemaVersion: 1,
      orgId: ORG_ID,
      schoolNameAr: settings.schoolNameAr,
      schoolNameEn: settings.schoolNameEn,
      exportedAt: new Date().toISOString(),
      dateKey: now.dateKey,
      timeStr: now.timeStr,
      exportedBy: activeOperator.name || user?.email || 'Control Room',
      totalRecords: totalBackupRecords,
      data: {
        settings,
        attendance,
        permits,
        keys,
        keyLogs,
        patrols,
        gateHandovers: handovers,
        gateCustodies,
        incidents,
        officialReports,
        roster,
        regularVisitors,
        residents,
        residentLogs,
        securityShifts,
        students: studentOverrides,
        teamProfiles,
        sosAlerts,
        gateInstructions,
        fireAlarms,
        schoolEvents: mergedSchoolEvents,
      },
    };
  };

  const handleToggleAutoDriveBackup = () => {
    setAutoDriveBackup((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('schutz_auto_drive_backup', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleRefreshDriveBackups = async () => {
    setLoadingDriveBackups(true);
    try {
      const res = await listDriveBackups();
      setDriveFolderUrl(res.folderUrl);
      setDriveBackups(res.files);
      pushToast(
        'info',
        res.files.length > 0
          ? `تم تحديث قائمة النسخ (${res.files.length} ملف في Google Drive)`
          : 'مجلد النسخ جاهز — لا توجد نسخ محفوظة بعد.',
      );
    } catch (err) {
      pushToast(
        'error',
        err instanceof Error ? err.message : 'تعذر قراءة مجلد النسخ في Google Drive',
      );
    } finally {
      setLoadingDriveBackups(false);
    }
  };

  const handleBackupToDrive = () => {
    const payload = buildFullBackupPayload();
    setConfirmState({
      open: true,
      title: 'حفظ نسخة كاملة على Google Drive',
      message: `سيتم حفظ نسخة احتياطية كاملة (${payload.totalRecords} سجل + الإعدادات) داخل مجلد «النسخ الاحتياطية الكاملة» في Google Drive وتحديث ملف schutz-latest-backup.json. هل تريد المتابعة؟`,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        setDriveBackingUp(true);
        try {
          const res = await uploadFullBackupToDrive(payload);
          setDriveFolderUrl(res.folderUrl);
          setDriveBackups((prev) => {
            const next = [res.file, res.latestFile, ...prev.filter((f) => f.id !== res.file.id && f.id !== res.latestFile.id)];
            return next.slice(0, 25);
          });
          pushToast('success', `تم حفظ ${payload.totalRecords} سجل بنجاح في Google Drive`);
        } catch (err) {
          pushToast(
            'error',
            err instanceof Error ? err.message : 'تعذر حفظ النسخة الاحتياطية في Google Drive',
          );
        } finally {
          setDriveBackingUp(false);
        }
      },
    });
  };

  const handleDownloadDriveBackup = async (file: DriveFileSummary) => {
    try {
      const jsonText = await downloadDriveBackupJson(file.id);
      const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name.endsWith('.json') ? file.name : `${file.name}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      pushToast('success', `تم تحميل ${file.name}`);
    } catch (err) {
      pushToast(
        'error',
        err instanceof Error ? err.message : 'تعذر تحميل النسخة من Google Drive',
      );
    }
  };

  const handleDeleteDriveBackup = (file: DriveFileSummary) => {
    setConfirmState({
      open: true,
      title: 'حذف نسخة احتياطية من Google Drive',
      message: `هل تريد حذف الملف "${file.name}" نهائياً من Google Drive؟ لا يمكن التراجع عن هذا الإجراء.`,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        try {
          await deleteDriveFile(file.id);
          setDriveBackups((prev) => prev.filter((f) => f.id !== file.id));
          pushToast('success', 'تم حذف النسخة الاحتياطية من Google Drive');
        } catch (err) {
          pushToast(
            'error',
            err instanceof Error ? err.message : 'تعذر حذف الملف من Google Drive',
          );
        }
      },
    });
  };

  const handleDownloadLocalBackup = () => {
    const payload = buildFullBackupPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `schutz-backup-${payload.dateKey}_${payload.timeStr.replace(/:/g, '-')}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    pushToast('success', `تم تحميل نسخة كاملة (${payload.totalRecords} سجل) على جهازك`);
  };

  // Google Sheets Full Sync (explicit confirmation before overwriting tabs + optional Drive backup)
  const handleSyncAllSheets = () => {
    setConfirmState({
      open: true,
      title: 'مزامنة جميع السجلات مع Google Sheets و Google Drive',
      message: autoDriveBackup
        ? `سيتم تحديث ملف «SCHUTZ SECURITY - السجل الكامل» (22 ورقة مستقلة) وحفظ نسخة احتياطية كاملة (${totalBackupRecords} سجل) في Google Drive تلقائياً. هل تريد المتابعة؟`
        : 'سيتم إنشاء أو تحديث ملف «SCHUTZ SECURITY - السجل الكامل» وتقسيم كل البيانات في 22 ورقة مستقلة (بما فيها الموردين والأمن والشرطة والطلاب والطوارئ والتوجيهات وإنذارات الحريق والحفلات). هل تريد المتابعة؟',
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }));
        setSheetsSyncing(true);
        try {
          const res = await syncAllToGoogleSheets({
            attendance,
            permits,
            keys,
            keyLogs,
            patrols,
            handovers,
            gateCustodies,
            incidents,
            officialReports,
            roster,
            regularVisitors,
            residents,
            residentLogs,
            securityShifts,
            suppliers: SCHOOL_SUPPLIERS,
            students: studentOverrides,
            sosAlerts,
            gateInstructions,
            fireAlarms,
            schoolEvents: mergedSchoolEvents,
          });
          setSheetUrl(res.spreadsheetUrl);

          if (autoDriveBackup) {
            const payload = buildFullBackupPayload();
            const driveRes = await uploadFullBackupToDrive(payload);
            setDriveFolderUrl(driveRes.folderUrl);
            setDriveBackups((prev) => {
              const next = [
                driveRes.file,
                driveRes.latestFile,
                ...prev.filter((f) => f.id !== driveRes.file.id && f.id !== driveRes.latestFile.id),
              ];
              return next.slice(0, 25);
            });
            pushToast(
              'success',
              `تمت مزامنة ${res.totalRows} سجل في Sheets + حفظ نسخة كاملة (${payload.totalRecords} سجل) في Google Drive`,
            );
          } else {
            pushToast('success', `تمت مزامنة ${res.totalRows} سجل في 22 ورقة داخل Google Sheets`);
          }
        } catch (err) {
          pushToast(
            'error',
            err instanceof Error ? err.message : 'تعذر المزامنة مع Google Sheets / Drive',
          );
        } finally {
          setSheetsSyncing(false);
        }
      },
    });
  };

  // Live separated tab counts for Google Sheets modal
  const sheetsCounts = useMemo(
    () => ({
      staffAttendance: attendance.filter((a) => !isWorkerRoleType(a.roleType)).length,
      workerAttendance: attendance.filter((a) => isWorkerRoleType(a.roleType)).length,
      permits: permits.length,
      keys: keys.length,
      keyLogs: keyLogs.length,
      patrols: patrols.length,
      handovers: handovers.length,
      gateCustodies: gateCustodies.length,
      incidents: incidents.length,
      officialReports: officialReports.length,
      staffRoster: roster.filter((r) => r.group !== 'worker').length,
      workerRoster: roster.filter((r) => r.group === 'worker').length,
      regularVisitors: regularVisitors.length,
      residents: residents.length,
      residentLogs: residentLogs.length,
      securityShifts: securityShifts.length,
      suppliers: SCHOOL_SUPPLIERS.length,
      students: studentOverrides.length,
      sosAlerts: sosAlerts.length,
      gateInstructions: gateInstructions.length,
      fireAlarms: fireAlarms.length,
      schoolEvents: mergedSchoolEvents.length,
    }),
    [attendance, permits, keys, keyLogs, patrols, handovers, gateCustodies, incidents, officialReports, roster, regularVisitors, residents, residentLogs, securityShifts, studentOverrides, sosAlerts, gateInstructions, fireAlarms, mergedSchoolEvents],
  );

  // Live badge counters
  const isStudentExit = (p: GatePermit) =>
    p.category === 'exit_permit' &&
    ((p.badgeNumber || '').startsWith('STU-') || (p.idNumber || '').startsWith('stu_'));
  const todayAttCount = attendance.filter((a) => a.dateKey === cairoNow.dateKey).length;
  const insideVisitsCount = permits.filter(
    (p) => p.status === 'inside' && p.category !== 'vehicle' && !isStudentExit(p),
  ).length;
  const todayStudentExitsCount = permits.filter(
    (p) => isStudentExit(p) && p.dateKey === cairoNow.dateKey,
  ).length;
  const insideVehiclesCount = permits.filter((p) => p.status === 'inside' && p.category === 'vehicle').length;
  const outKeysCount = keys.filter((k) => k.status === 'checked_out').length;
  const openIncidentsCount = incidents.filter((i) => i.status === 'open').length;
  const activeFireAlarmsCount = fireAlarms.filter((a) => a.status === 'active').length;
  const activeEventRemindersCount = upcomingEventReminders.length;

  // WhatsApp Shift Summary Text
  const whatsAppSummary = useMemo(() => {
    const todayAtt = attendance.filter((a) => a.dateKey === cairoNow.dateKey);
    const lateCount = todayAtt.filter((a) => a.isLate).length;
    const workersIn = permits.filter((p) => p.category === 'worker' && p.status === 'inside');
    const visitorsIn = permits.filter(
      (p) => p.category !== 'worker' && p.category !== 'vehicle' && !isStudentExit(p) && p.status === 'inside',
    );
    const vehiclesIn = permits.filter((p) => p.category === 'vehicle' && p.status === 'inside');
    const todayPatrols = patrols.filter((p) => p.dateKey === cairoNow.dateKey);
    const openInc = incidents.filter((i) => i.status === 'open');
    const outKeys = keys.filter((k) => k.status === 'checked_out');

    const criticalOpen = openInc.filter((i) => i.severity === 'critical');

    const incidentLines = openInc.flatMap((i) => {
      const photos = i.photoUrls || [];
      const sevLabel = i.severity === 'critical' ? '🚨 قصوى' : i.severity === 'high' ? 'عاجلة' : i.severity === 'medium' ? 'متوسطة' : 'منخفضة';
      const head = `  • [${sevLabel}] ${i.title}`;
      if (photos.length === 0) return [head];
      return [head, ...photos.map((url, idx) => `    📸 صورة ${idx + 1}: ${url}`)];
    });

    return [
      `🛡️ تقرير أمن مدرسة شودس الأمريكية (SCHUTZ SECURITY M D T)`,
      `📅 التاريخ: ${cairoNow.dateKey} | الساعة: ${cairoNow.timeStr}`,
      `👤 المسؤول المناوب: ${activeOperator.name} (${activeOperator.gate})`,
      `━━━━━━━━━━━━━━`,
      `✅ حضور اليوم: ${todayAtt.length} (متأخرون: ${lateCount})`,
      `👷 عمال ومقاولون بالداخل: ${workersIn.length}`,
      `👥 زوار بالداخل: ${visitorsIn.length}`,
      `🚗 سيارات بالخارج (في مشوار): ${vehiclesIn.length}`,
      `🔑 مفاتيح مصروفة (عهدة): ${outKeys.length}/${keys.length}`,
      `🚓 جولات تفقد اليوم: ${todayPatrols.length}`,
      `⚠️ بلاغات مفتوحة: ${openInc.length}${criticalOpen.length > 0 ? ` (منها ${criticalOpen.length} أهمية قصوى 🚨)` : ''}`,
      outKeys.length > 0
        ? `— مفاتيح بالخارج: ${outKeys.map((k) => `${k.keyCode} (${k.currentHolder})`).join('، ')}`
        : '',
      ...(openInc.length > 0 ? ['— البلاغات المفتوحة:', ...incidentLines] : []),
    ]
      .filter(Boolean)
      .join('\n');
  }, [attendance, permits, patrols, incidents, keys, cairoNow, activeOperator]);

  const activityEntries = useMemo(
    () =>
      buildActivityLogEntries({
        attendance,
        permits,
        keyLogs,
        patrols,
        handovers,
        gateCustodies,
        incidents,
        securityShifts,
        residentLogs,
        officialReports,
        studentOverrides,
      }),
    [
      attendance,
      permits,
      keyLogs,
      patrols,
      handovers,
      gateCustodies,
      incidents,
      securityShifts,
      residentLogs,
      officialReports,
      studentOverrides,
    ],
  );
  const todayActivityCount = useMemo(
    () => activityEntries.filter((e) => e.dateKey === cairoNow.dateKey).length,
    [activityEntries, cairoNow.dateKey],
  );

  // Loading state while auth initializes
  if (!authReady || (user && !accessChecked)) {
    return (
      <div className="min-h-screen bg-[#070D1F] flex flex-col items-center justify-center gap-4 p-4">
        <div className="w-16 h-16 rounded-2xl bg-white border border-sky-400/40 p-1.5 overflow-hidden shadow-lg animate-pulse">
          <SchutzLogo />
        </div>
        <p className="text-xs font-semibold text-teal-300">
          {tr('جاري تحميل SCHUTZ SECURITY M D T...', 'Loading SCHUTZ SECURITY M D T...')}
        </p>
      </div>
    );
  }

  const needsGateEntry =
    !gateSession || (gateSession.stationId === 'control_room' && !canAccessControlRoom);

  // Show Name + Gate Login (or Pending Approval / Gate Picker screen)
  if (!user || !isAuthorized || needsGateEntry) {
    const memberGateText = memberProfile?.gate || '';
    const inferredMemberStation: StationId =
      memberGateText.includes('الحضانة')
        ? 'nursery_gate'
        : memberGateText.includes('العمال')
          ? 'workers_gate'
          : memberGateText.includes('الجراج')
            ? 'garage_gate'
            : 'main_gate';

    return (
      <>
        {!bootSplashDone && (
          <SplashScreen durationMs={1650} onDone={() => setBootSplashDone(true)} />
        )}
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
        <LoginScreen
          connectionState={connectionState}
          signingIn={signingIn}
          authError={authError}
          pendingUser={
            user && !isAuthorized && !user.isAnonymous && (Boolean(user.email) || user.emailVerified)
              ? user
              : null
          }
          signedInUser={user && isAuthorized ? user : null}
          canAccessControlRoom={canAccessControlRoom}
          controlRoomAccessMode={controlRoomAccessMode}
          defaultName={gateSession?.name || memberProfile?.displayName || ''}
          defaultStation={
            gateSession?.stationId && (gateSession.stationId !== 'control_room' || canAccessControlRoom)
              ? gateSession.stationId
              : inferredMemberStation
          }
          suggestedNames={teamProfiles.map((tp) => tp.fullName)}
          onEnterGate={handleEnterGate}
          onSignOut={handleSignOut}
          onCopyUid={handleCopyText}
        />
      </>
    );
  }

  const isLockedToSingleGate = gateSession.stationId !== 'control_room';
  isControlRoomViewRef.current = !isLockedToSingleGate;
  const myActiveSosAlert =
    sosAlerts.find((a) => a.status === 'active' && a.recordedByUid === uid) ?? null;

  interface StationTool {
    id: AppTab;
    key: string;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
    amber?: boolean;
    handoverFocus?: 'all' | 'keys_only' | 'handover_only';
  }

  interface GateStation {
    id: StationId;
    label: string;
    shortDesc: string;
    icon: typeof LayoutDashboard;
    accentActive: string;
    items: StationTool[];
  }

  const securityOnDutyCount = securityShifts.filter((s) => s.status === 'on_duty').length;
  const residentsOutCount = residentLogs.filter((l) => l.status === 'out').length;
  const workersInsideCount = permits.filter((p) => p.status === 'inside' && p.category === 'worker').length;
  const visitorsInsideCount = permits.filter(
    (p) => p.status === 'inside' && p.category === 'visitor',
  ).length;

  const stations: GateStation[] = [
    {
      id: 'main_gate',
      label: tr('البوابة الرئيسية', 'Main Gate'),
      shortDesc: tr('موظفين · حركة المقيمين · الزيارات · أحوال البوابة · الأمن والشرطة · الطلاب', 'Staff · Residents Movement · Visits · Gate Status · Security & Police · Students'),
      icon: ShieldCheck,
      accentActive: 'bg-sky-500 text-slate-950',
      items: [
        { id: 'attendance', key: 'main_att', label: tr('تسجيل الموظفين', 'Staff Check-in'), icon: UserCheck, badge: todayAttCount },
        { id: 'residents', key: 'main_res', label: tr('حركة المقيمين', 'Residents Movement'), icon: Home, badge: residentsOutCount },
        { id: 'permits_gates', key: 'main_vis', label: tr('الزيارات', 'Visits'), icon: Car, badge: visitorsInsideCount },
        { id: 'handover', key: 'main_hnd', label: tr('أحوال البوابة', 'Gate Status'), icon: ArrowLeftRight },
        { id: 'security_service', key: 'main_sec', label: tr('الأمن والشرطة', 'Security & Police'), icon: ShieldCheck, badge: securityOnDutyCount },
        { id: 'students', key: 'main_stu', label: tr('الطلاب', 'Students'), icon: GraduationCap, badge: todayStudentExitsCount },
      ],
    },
    {
      id: 'nursery_gate',
      label: tr('بوابة الحضانة 2', 'Nursery Gate 2'),
      shortDesc: tr('موظفين · بلاغات', 'Staff · Incidents'),
      icon: Users,
      accentActive: 'bg-pink-400 text-slate-950',
      items: [
        { id: 'attendance', key: 'nur_att', label: tr('تسجيل الموظفين', 'Staff Check-in'), icon: UserCheck, badge: todayAttCount },
        { id: 'keys_patrols', key: 'nur_inc', label: tr('البلاغات والتفقدات', 'Incidents & Patrols'), icon: ClipboardCheck, badge: openIncidentsCount },
      ],
    },
    {
      id: 'workers_gate',
      label: tr('بوابة العمال', 'Workers Gate'),
      shortDesc: tr('تسجيل الموظفين والعمال · زيارات · مفاتيح · أحوال · حركة السيارات · البلاغات', 'Staff & Workers · Visits · Keys · Gate Status · Vehicles · Incidents'),
      icon: HardHat,
      accentActive: 'bg-amber-400 text-slate-950',
      items: [
        { id: 'attendance', key: 'wrk_att', label: tr('تسجيل الموظفين والعمال', 'Staff & Workers Check-in'), icon: UserCheck, badge: todayAttCount },
        { id: 'permits_gates', key: 'wrk_wrk', label: tr('زيارات', 'Visits'), icon: HardHat, badge: workersInsideCount },
        { id: 'handover', key: 'wrk_key', label: tr('مفاتيح', 'Keys'), icon: KeyRound, badge: outKeysCount, handoverFocus: 'keys_only' },
        { id: 'handover', key: 'wrk_hnd', label: tr('أحوال', 'Gate Status'), icon: ArrowLeftRight, handoverFocus: 'handover_only' },
        { id: 'vehicles', key: 'wrk_veh', label: tr('حركة السيارات', 'Vehicles'), icon: CarFront, badge: insideVehiclesCount },
        { id: 'keys_patrols', key: 'wrk_inc', label: tr('البلاغات', 'Incidents'), icon: ClipboardCheck, badge: openIncidentsCount },
      ],
    },
    {
      id: 'garage_gate',
      label: tr('بوابة الجراج', 'Garage Gate'),
      shortDesc: tr('موظفين · سيارات · زوار · بلاغات', 'Staff · Vehicles · Visitors · Incidents'),
      icon: CarFront,
      accentActive: 'bg-emerald-500 text-slate-950',
      items: [
        { id: 'attendance', key: 'gar_att', label: tr('تسجيل الموظفين', 'Staff Check-in'), icon: UserCheck, badge: todayAttCount },
        { id: 'vehicles', key: 'gar_veh', label: tr('السيارات', 'Vehicles'), icon: CarFront, badge: insideVehiclesCount },
        { id: 'permits_gates', key: 'gar_vis', label: tr('الزوار', 'Visitors'), icon: Car, badge: visitorsInsideCount },
        { id: 'keys_patrols', key: 'gar_inc', label: tr('البلاغات والتفقدات', 'Incidents & Patrols'), icon: ClipboardCheck, badge: openIncidentsCount },
      ],
    },
    {
      id: 'control_room',
      label: tr('غرفة التحكم', 'Control Room'),
      shortDesc: tr('كل النظام بالكامل', 'Full System'),
      icon: Radio,
      accentActive: 'bg-teal-400 text-slate-950',
      items: [
        { id: 'dashboard', key: 'ctl_dsh', label: tr('لوحة القيادة', 'Dashboard'), icon: LayoutDashboard },
        { id: 'attendance', key: 'ctl_att', label: tr('الموظفين', 'Staff'), icon: UserCheck, badge: todayAttCount },
        { id: 'students', key: 'ctl_stu', label: tr('الطلاب', 'Students'), icon: GraduationCap, badge: todayStudentExitsCount },
        { id: 'security_service', key: 'ctl_sec', label: tr('الأمن والشرطة', 'Security & Police'), icon: ShieldCheck, badge: securityOnDutyCount },
        { id: 'permits_gates', key: 'ctl_vis', label: tr('الزوار والعمال', 'Visitors & Workers'), icon: Car, badge: insideVisitsCount },
        { id: 'vehicles', key: 'ctl_veh', label: tr('السيارات', 'Vehicles'), icon: CarFront, badge: insideVehiclesCount },
        { id: 'residents', key: 'ctl_res', label: tr('المقيمين', 'Residents'), icon: Home, badge: residentsOutCount },
        { id: 'handover', key: 'ctl_hnd', label: tr('الأحوال والمفاتيح', 'Status & Keys'), icon: ArrowLeftRight, badge: outKeysCount },
        { id: 'keys_patrols', key: 'ctl_inc', label: tr('البلاغات والتفقدات', 'Incidents & Patrols'), icon: ClipboardCheck, badge: openIncidentsCount },
        { id: 'fire_alarms', key: 'ctl_fire', label: tr('إنذارات الحريق', 'Fire Alarms'), icon: Flame, badge: activeFireAlarmsCount },
        { id: 'events', key: 'ctl_evt', label: tr('الحفلات والإيفنتات', 'Events'), icon: PartyPopper, badge: activeEventRemindersCount },
        { id: 'forms_print', key: 'ctl_frm', label: tr('المحاضر والطباعة', 'Reports & Print'), icon: Printer },
        { id: 'activity_log', key: 'ctl_log', label: tr('سجل التسجيل', 'Activity Log'), icon: History, badge: todayActivityCount },
        { id: 'archive', key: 'ctl_arc', label: tr('الأرشيف', 'Archive'), icon: Archive },
        { id: 'app_download', key: 'ctl_app', label: tr('تحميل التطبيق', 'Get App'), icon: MonitorDown },
        ...(isAdmin
          ? [{ id: 'admin' as AppTab, key: 'ctl_adm', label: tr('الإعدادات', 'Settings'), icon: Settings, amber: true }]
          : []),
      ],
    },
  ];

  const effectiveStationId: StationId = isLockedToSingleGate
    ? gateSession.stationId
    : activeStation;
  effectiveStationRef.current = effectiveStationId;

  const currentStation =
    stations.find((s) => s.id === effectiveStationId) ?? stations[stations.length - 1];

  const persistStation = (stationId: StationId) => {
    if (isLockedToSingleGate) return;
    setActiveStation(stationId);
    try {
      localStorage.setItem('schutz_active_station', stationId);
    } catch {
      // ignore storage errors
    }
  };

  const handleSelectStation = (station: GateStation) => {
    if (isLockedToSingleGate) return;
    persistStation(station.id);
    const remembered = lastTabByGroup[station.id];
    const valid = remembered && station.items.some((i) => i.id === remembered);
    setActiveTab(valid ? remembered : station.items[0].id);
  };

  const navigateToTab = (tab: AppTab, stationOverride?: StationId) => {
    if (isLockedToSingleGate) {
      if (currentStation.items.some((i) => i.id === tab)) {
        setActiveTab(tab);
        setLastTabByGroup((prev) => ({ ...prev, [currentStation.id]: tab }));
      } else {
        setActiveTab(currentStation.items[0].id);
      }
      return;
    }
    if (stationOverride) {
      persistStation(stationOverride);
      setActiveTab(tab);
      setLastTabByGroup((prev) => ({ ...prev, [stationOverride]: tab }));
      return;
    }
    setActiveTab(tab);
    if (currentStation.items.some((i) => i.id === tab)) {
      setLastTabByGroup((prev) => ({ ...prev, [currentStation.id]: tab }));
    } else {
      persistStation('control_room');
      setLastTabByGroup((prev) => ({ ...prev, control_room: tab }));
    }
  };

  const permitsInitialCategory: PermitCategory =
    effectiveStationId === 'workers_gate' ? 'worker' : 'visitor';
  const handoverFocusMode: 'all' | 'keys_only' | 'handover_only' =
    effectiveStationId === 'workers_gate'
      ? workersHandoverFocus
      : effectiveStationId === 'main_gate'
        ? 'handover_only'
        : 'all';

  const openQuickSearch = (startScanner = false) => {
    setQuickSearchStartScanner(startScanner);
    setQuickSearchOpen(true);
  };

  const syncTone = !isOnline || connectionState === 'offline'
    ? 'offline'
    : connectionState === 'checking'
      ? 'syncing'
      : 'connected';

  return (
    <div className="min-h-screen flex flex-col">
      {!bootSplashDone && (
        <SplashScreen durationMs={1650} onDone={() => setBootSplashDone(true)} />
      )}
      {bootSplashDone && gateSplash && (
        <SplashScreen
          title={gateSplash.title}
          subtitle={gateSplash.subtitle}
          durationMs={950}
          onDone={() => setGateSplash(null)}
        />
      )}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />
      <WhatsAppModal
        open={waOpen}
        title={tr('ملخص الوردية للواتساب', 'Shift WhatsApp Summary')}
        message={whatsAppSummary}
        phone={settings.whatsappNumber}
        onCopy={(text) => handleCopyText(text ?? whatsAppSummary)}
        onClose={() => setWaOpen(false)}
      />
      <GoogleSheetsModal
        open={sheetsModalOpen}
        syncing={sheetsSyncing}
        backingUp={driveBackingUp}
        loadingBackups={loadingDriveBackups}
        sheetUrl={sheetUrl}
        driveFolderUrl={driveFolderUrl}
        driveBackups={driveBackups}
        autoDriveBackup={autoDriveBackup}
        totalBackupRecords={totalBackupRecords}
        connected={Boolean(getCachedDriveToken())}
        counts={sheetsCounts}
        onSyncAll={handleSyncAllSheets}
        onBackupToDrive={handleBackupToDrive}
        onRefreshBackups={handleRefreshDriveBackups}
        onDownloadDriveBackup={handleDownloadDriveBackup}
        onDeleteDriveBackup={handleDeleteDriveBackup}
        onDownloadLocalBackup={handleDownloadLocalBackup}
        onToggleAutoDriveBackup={handleToggleAutoDriveBackup}
        onSheetLinkChanged={setSheetUrl}
        onNotify={pushToast}
        onClose={() => setSheetsModalOpen(false)}
      />
      {installModalOpen && (
        <div
          className="no-print fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm overflow-y-auto p-3 sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) setInstallModalOpen(false);
          }}
        >
          <div className="max-w-4xl mx-auto my-2">
            <AppDownloadPanel
              asModal
              onNotify={pushToast}
              onClose={() => setInstallModalOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Auto-Shrinking Compact Sticky Header & Navigation */}
      <header
        className={`no-print glass-panel border-b border-slate-700/80 sticky top-0 z-30 transition-all duration-200 ${
          isScrolled ? 'shadow-lg shadow-slate-950/60 backdrop-blur-xl' : ''
        }`}
      >
        <div
          className={`max-w-7xl mx-auto px-3 sm:px-4 flex flex-wrap items-center justify-between gap-2 transition-all duration-200 ${
            isScrolled ? 'py-1.5' : 'py-2'
          }`}
        >
          {/* Brand */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`rounded-xl bg-white border border-sky-400/40 flex items-center justify-center p-1 overflow-hidden shrink-0 shadow-sm transition-all ${
                isScrolled ? 'w-8 h-8' : 'w-10 h-10'
              }`}
            >
              <SchutzLogo />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1
                  className={`font-black text-white tracking-wide whitespace-nowrap transition-all ${
                    isScrolled ? 'text-sm sm:text-base' : 'text-sm sm:text-lg'
                  }`}
                >
                  SCHUTZ SECURITY M D T
                </h1>
              </div>
              {!isScrolled && (
                <p className="text-[11px] text-slate-400 hidden sm:block truncate">
                  {settings.schoolNameEn} — {tr('غرفة العمليات والأمن', 'Operations & Security Control')}
                </p>
              )}
            </div>
          </div>

          {/* Live Cairo Clock + Real-time Sync Status */}
          <div className="flex items-center gap-2">
            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[10px] font-bold whitespace-nowrap ${
                syncTone === 'offline'
                  ? 'bg-red-500/15 border-red-500/35 text-red-300'
                  : syncTone === 'syncing'
                    ? 'bg-amber-500/15 border-amber-500/35 text-amber-200'
                    : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              }`}
              title={
                syncTone === 'offline'
                  ? tr('وضع غير متصل — تحقق من الإنترنت قبل إعادة التسجيل', 'Offline — check connection before re-submitting')
                  : syncTone === 'syncing'
                    ? tr('جاري المزامنة اللحظية مع السحابة...', 'Syncing with cloud...')
                    : tr('متصل لحظياً بين كل البوابات وغرفة التحكم', 'Live cloud sync active across all gates')
              }
            >
              {syncTone === 'offline' ? (
                <WifiOff className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Wifi className={`w-3.5 h-3.5 shrink-0 ${syncTone === 'syncing' ? 'animate-pulse' : ''}`} />
              )}
              <span className="hidden md:inline">
                {syncTone === 'offline'
                  ? tr('غير متصل', 'Offline')
                  : syncTone === 'syncing'
                    ? tr('جاري المزامنة', 'Syncing')
                    : tr('متصل لحظياً', 'Live Sync')}
              </span>
            </div>

            <div className="flex items-center gap-2 bg-slate-950/85 px-3 py-1 rounded-xl border border-slate-700/70">
              <div className="text-left">
                <div className={`font-mono tabular-nums font-bold text-teal-400 leading-none ${isScrolled ? 'text-sm' : 'text-sm sm:text-base'}`}>
                  {cairoNow.clockStr}
                </div>
                {!isScrolled && (
                  <div className="text-[10px] text-slate-400 mt-0.5 whitespace-nowrap hidden sm:block">
                    {isEn
                      ? new Date().toLocaleDateString('en-US', {
                          weekday: 'short',
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          timeZone: 'Africa/Cairo',
                        })
                      : cairoNow.displayDateAr}
                  </div>
                )}
              </div>
              <Clock className="w-4 h-4 text-slate-400 hidden sm:block" />
            </div>
          </div>

          {/* Search/QR, Operator Switcher, Language Toggle, App Install & Switch Gate */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {!isScrolled && (
              <div className={`${isEn ? 'text-left' : 'text-right'} hidden xl:block`}>
                <div className={`flex items-center ${isEn ? 'justify-start' : 'justify-end'} gap-1.5`}>
                  {!isLockedToSingleGate && teamProfiles.length > 0 ? (
                    <select
                      aria-label={tr('تبديل الضابط المناوب', 'Switch active operator')}
                      value={selectedProfileId}
                      onChange={(e) => setSelectedProfileId(e.target.value)}
                      className="bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-lg px-2 py-1 text-xs font-bold text-white outline-none max-w-[160px]"
                    >
                      <option value="">{gateSession.name}</option>
                      {teamProfiles.map((tp) => (
                        <option key={tp.id} value={tp.id}>
                          {tp.fullName} — {translateGateName(tp.gate, isEn)}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="text-xs font-bold text-white">{activeOperator.name}</span>
                  )}
                </div>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  {translateRoleLabel(activeOperator.roleLabel, isEn)} · {translateGateName(activeOperator.gate, isEn)}
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={() => setSosModalOpen(true)}
              className={`p-2 px-2.5 rounded-xl border transition flex items-center gap-1.5 text-xs font-black cursor-pointer whitespace-nowrap ${
                myActiveSosAlert
                  ? 'pulse-danger bg-red-600 text-white border-red-300'
                  : 'bg-red-600/20 hover:bg-red-600/35 text-red-200 border-red-500/50'
              }`}
              title={tr('إرسال إنذار طوارئ فوري لغرفة التحكم (SOS)', 'Send Emergency SOS to Control Room')}
            >
              <Siren className="w-4 h-4 shrink-0" />
              <span>SOS</span>
            </button>
            <button
              type="button"
              onClick={() => openQuickSearch(false)}
              className="p-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/35 transition flex items-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
              title={tr('بحث سريع ومسح QR', 'Quick Search & QR Scan')}
            >
              <Search className="w-4 h-4" />
              <span className="hidden lg:inline">{tr('بحث', 'Search')}</span>
            </button>
            <LanguageToggle />
            {!pwaInstalled && (
              <button
                type="button"
                onClick={() => setInstallModalOpen(true)}
                className="p-2 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/35 transition flex items-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
                title={tr('تثبيت التطبيق (APK / EXE / PWA)', 'Install App (APK / EXE / PWA)')}
              >
                <MonitorDown className="w-4 h-4" />
                <span className="hidden lg:inline">{tr('التطبيق', 'Get App')}</span>
                {pwaInstallable && (
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-300 animate-pulse" aria-hidden="true" />
                )}
              </button>
            )}
            {!isLockedToSingleGate && (
              <button
                type="button"
                onClick={() => setSheetsModalOpen(true)}
                className="p-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/35 transition flex items-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
                title={tr('النسخ الاحتياطي الكامل على Google Drive و Google Sheets', 'Google Drive Backup & Google Sheets Sync')}
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span className="hidden xl:inline">Drive / Sheets</span>
                {Boolean(getCachedDriveToken()) && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                )}
              </button>
            )}
            <button
              type="button"
              onClick={handleSwitchGate}
              className="p-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 transition flex items-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
              title={tr('تغيير الاسم أو البوابة', 'Switch Name or Gate')}
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden md:inline">{tr('تغيير البوابة', 'Switch Gate')}</span>
            </button>
          </div>
        </div>

        {/* Gate Station Switcher (Control Room only) & Unclipped Tool Tabs */}
        <div className="max-w-7xl mx-auto pb-1.5 space-y-1.5">
          {!isLockedToSingleGate && (
            <div className="overflow-x-auto px-3 sm:px-4">
              <nav className="flex items-center gap-1.5 min-w-max pe-4">
                {stations.map((station) => {
                  const Icon = station.icon;
                  const isStationActive = currentStation.id === station.id;
                  return (
                    <button
                      key={station.id}
                      type="button"
                      onClick={() => handleSelectStation(station)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition whitespace-nowrap shrink-0 cursor-pointer border ${
                        isStationActive
                          ? `${station.accentActive} border-transparent shadow-sm`
                          : 'bg-slate-900/60 text-slate-200 border-slate-700/70 hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{station.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          )}

          {/* Tools inside the active gate station — extra trailing padding prevents edge clipping */}
          <div className={`overflow-x-auto px-3 sm:px-4 ${isLockedToSingleGate ? 'pt-0.5' : 'pt-1 border-t border-slate-800/80'}`}>
            <div className="flex items-center gap-1.5 min-w-max pe-6">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-black whitespace-nowrap shrink-0 ${
                  isLockedToSingleGate
                    ? `${currentStation.accentActive} shadow-sm`
                    : 'text-teal-300/85'
                }`}
              >
                {(() => {
                  const StationIcon = currentStation.icon;
                  return <StationIcon className="w-3.5 h-3.5 shrink-0" />;
                })()}
                <span>{currentStation.label}</span>
                {isLockedToSingleGate && <span className="sm:hidden opacity-80">· {gateSession.name}</span>}
              </span>
              {currentStation.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  activeTab === item.id &&
                  (!item.handoverFocus || handoverFocusMode === item.handoverFocus);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      if (
                        currentStation.id === 'workers_gate' &&
                        (item.handoverFocus === 'keys_only' || item.handoverFocus === 'handover_only')
                      ) {
                        setWorkersHandoverFocus(item.handoverFocus);
                      }
                      navigateToTab(item.id, currentStation.id);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? item.amber
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-teal-500 text-slate-950'
                        : item.amber
                          ? 'text-amber-300 hover:bg-slate-800/90 border border-amber-500/25'
                          : 'text-slate-300 hover:bg-slate-800/90 bg-slate-900/50 border border-slate-800'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.label}</span>
                    {typeof item.badge === 'number' && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono tabular-nums shrink-0 ${
                          isActive ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      {/* Live SOS & Overdue Alerts Strip (Control Room) */}
      {!isLockedToSingleGate && (
        <ControlRoomAlertBanner
          todayKey={cairoNow.dateKey}
          nowTimeStr={cairoNow.timeStr}
          workerOvertimeHours={settings.workerOvertimeHours}
          sosAlerts={sosAlerts}
          permits={permits}
          keys={keys}
          soundEnabled={soundEnabled}
          canManageSos={canManageSosAlerts}
          onToggleSound={handleToggleAlertSound}
          onAcknowledgeSos={handleAcknowledgeSos}
          onResolveSos={handleResolveSos}
          onNavigate={(tab) => navigateToTab(tab, 'control_room')}
        />
      )}

      {/* Live Instant Instructions Board (Visible on ALL 4 Gates + Control Room) */}
      <GateInstructionsBanner
        instructions={gateInstructions}
        stationId={effectiveStationId}
        canManage={canBroadcastInstructions}
        onOpenManager={() => setInstructionsModalOpen(true)}
      />

      {/* Live Upcoming School Events Reminder Banner */}
      <UpcomingEventsBanner
        reminders={upcomingEventReminders}
        canOpenTab={!isLockedToSingleGate}
        onOpenEventsTab={() => navigateToTab('events', 'control_room')}
      />

      {/* Main Content */}
      <main className="max-w-7xl w-full mx-auto px-3 sm:px-4 py-4 pb-24 lg:pb-6 flex-1">
        {activeTab === 'dashboard' && (
          <DashboardTab
            todayKey={cairoNow.dateKey}
            nowTimeStr={cairoNow.timeStr}
            settings={settings}
            hasCampusSettings={hasCampusSettings}
            isAdmin={isAdmin}
            operator={activeOperator}
            attendance={attendance}
            permits={permits}
            keys={keys}
            patrols={patrols}
            incidents={incidents}
            securityShifts={securityShifts}
            residentLogs={residentLogs}
            activityEntries={activityEntries}
            sosAlerts={sosAlerts}
            onNavigate={navigateToTab}
            onInitializeDefaults={handleInitializeDefaults}
            onCreateIncident={handleCreateIncident}
            onResolveIncident={handleResolveIncident}
            onOpenWhatsAppSummary={() => setWaOpen(true)}
            onOpenQuickSearch={openQuickSearch}
            onQuickExitPermit={(permit) => handlePermitExit(permit)}
            onAttachIncidentPhotos={handleAttachIncidentPhotos}
            onOpenShiftReport={() => setShiftReportOpen(true)}
          />
        )}

        {activeTab === 'attendance' && (
          <AttendanceTab
            todayKey={cairoNow.dateKey}
            nowTimeStr={cairoNow.timeStr}
            settings={settings}
            operator={activeOperator}
            isAdmin={isAdmin}
            canEditTime={canEditTime}
            records={attendance}
            roster={roster}
            vehiclePermits={permits.filter((p) => p.category === 'vehicle')}
            onCheckIn={handleCheckIn}
            onCheckOut={handleAttendanceCheckOut}
            onUpdateTimes={handleUpdateAttendanceTimes}
            onUpdateOvertime={handleUpdateAttendanceOvertime}
            onUpdateEarlyReason={handleUpdateAttendanceEarlyReason}
            onUpdateExitPermit={handleUpdateAttendanceExitPermit}
            onDelete={handleDeleteAttendance}
            onAddRosterPerson={handleAddRosterPerson}
            onBulkAddRoster={handleBulkAddRoster}
            onUpdateRosterPerson={handleUpdateRosterPerson}
            onDeleteRosterPerson={handleDeleteRosterPerson}
          />
        )}

        {activeTab === 'security_service' && (
          <SecurityServiceTab
            todayKey={cairoNow.dateKey}
            nowTimeStr={cairoNow.timeStr}
            settings={settings}
            operator={activeOperator}
            isAdmin={isAdmin}
            canEdit={isAdmin || isSupervisor}
            shifts={securityShifts}
            keys={keys}
            companySecurityNames={effectiveCompanySecurityNames}
            onRenameCompanyMember={handleRenameCompanyMember}
            onSyncToSheets={handleSyncAllSheets}
            sheetsConnected={Boolean(getCachedDriveToken())}
            sheetsSyncing={sheetsSyncing}
            onAddShift={handleAddSecurityShift}
            onEndShift={handleEndSecurityShift}
            onUpdateShift={handleUpdateSecurityShift}
            onDeleteShift={handleDeleteSecurityShift}
          />
        )}

        {activeTab === 'permits_gates' && (
          <PermitsGatesTab
            key={`${effectiveStationId}:${permitsInitialCategory}`}
            initialCategory={permitsInitialCategory}
            todayKey={cairoNow.dateKey}
            nowTimeStr={cairoNow.timeStr}
            settings={settings}
            operator={activeOperator}
            isAdmin={isAdmin}
            canEditTime={canEditTime}
            permits={permits}
            regularVisitors={regularVisitors}
            onCreatePermit={handleCreatePermit}
            onMarkExited={handlePermitExit}
            onCancelPermit={handlePermitCancel}
            onUpdatePermitTimes={handleUpdatePermitTimes}
            onDelete={handleDeletePermit}
            onAddRegularVisitor={handleAddRegularVisitor}
            onDeleteRegularVisitor={handleDeleteRegularVisitor}
          />
        )}

        {activeTab === 'vehicles' && (
          <VehiclesTab
            todayKey={cairoNow.dateKey}
            nowTimeStr={cairoNow.timeStr}
            settings={settings}
            operator={activeOperator}
            isAdmin={isAdmin}
            canEdit={isAdmin || isSupervisor}
            canEditTime={canEditTime}
            permits={permits}
            residents={residents}
            todayAttendance={attendance.filter((a) => a.dateKey === cairoNow.dateKey)}
            initialVehiclePrefill={vehiclePrefill}
            onClearPrefill={() => setVehiclePrefill(null)}
            onCreatePermit={handleCreatePermit}
            onMarkExited={handlePermitExit}
            onCancelPermit={handlePermitCancel}
            onUpdatePermitTimes={handleUpdatePermitTimes}
            onDeletePermit={handleDeletePermit}
            onAddResident={handleAddResident}
            onUpdateResident={handleUpdateResident}
            onToggleStatus={handleToggleResidentStatus}
            onDeleteResident={handleDeleteResident}
          />
        )}

        {activeTab === 'residents' && (
          <ResidentsTab
            todayKey={cairoNow.dateKey}
            nowTimeStr={cairoNow.timeStr}
            isAdmin={isAdmin}
            canEdit={isAdmin || isSupervisor}
            residentLogs={residentLogs}
            onAddResidentLog={handleAddResidentLog}
            onMarkResidentReturned={handleMarkResidentReturned}
            onDeleteResidentLog={handleDeleteResidentLog}
            onJumpToVehicleRegistry={(prefill) => {
              setVehiclePrefill({ ...prefill, subTab: 'registry' });
              setActiveTab('vehicles');
            }}
          />
        )}

        {activeTab === 'students' && (
          <StudentsTab
            todayKey={cairoNow.dateKey}
            nowTimeStr={cairoNow.timeStr}
            settings={settings}
            operator={activeOperator}
            isAdmin={isAdmin}
            canEditStudents={isAdmin || isSupervisor}
            canEditTime={canEditTime}
            permits={permits}
            studentOverrides={studentOverrides}
            onCreatePermit={handleCreatePermit}
            onMarkExited={handlePermitExit}
            onUpdatePermitTimes={handleUpdatePermitTimes}
            onDeletePermit={handleDeletePermit}
            onSaveStudent={handleSaveStudent}
            onDeleteStudentOverride={handleDeleteStudentOverride}
          />
        )}

        {activeTab === 'fire_alarms' && (
          <FireAlarmsTab
            records={fireAlarms}
            todayKey={cairoNow.dateKey}
            nowTimeStr={cairoNow.timeStr}
            isAdmin={isAdmin}
            canEdit={isAdmin || isSupervisor}
            schoolNameAr={settings.schoolNameAr}
            schoolNameEn={settings.schoolNameEn}
            operatorName={activeOperator.name || 'غرفة التحكم'}
            onCreateAlarm={handleCreateFireAlarm}
            onUpdateAlarm={handleUpdateFireAlarm}
            onQuickStatus={handleQuickFireAlarmStatus}
            onDeleteAlarm={handleDeleteFireAlarm}
          />
        )}

        {activeTab === 'events' && (
          <EventsTab
            events={mergedSchoolEvents}
            todayKey={cairoNow.dateKey}
            isAdmin={isAdmin}
            canEdit={isAdmin || isSupervisor}
            schoolNameAr={settings.schoolNameAr}
            schoolNameEn={settings.schoolNameEn}
            operatorName={activeOperator.name || 'غرفة التحكم'}
            onSaveEvent={handleSaveSchoolEvent}
            onQuickStatus={handleQuickSchoolEventStatus}
            onDeleteEvent={handleDeleteSchoolEvent}
          />
        )}

        {activeTab === 'keys_patrols' && (
          <KeysPatrolsTab
            settings={settings}
            operator={activeOperator}
            isAdmin={isAdmin}
            canEditTime={canEditTime}
            patrols={patrols}
            incidents={incidents}
            onAddPatrol={handleAddPatrol}
            onUpdatePatrolResult={handleUpdatePatrolResult}
            onUpdatePatrolTime={handleUpdatePatrolTime}
            onDeletePatrol={handleDeletePatrol}
            onAddIncident={handleCreateIncident}
            onResolveIncident={handleResolveIncident}
          />
        )}

        {activeTab === 'handover' && (
          <GateHandoverTab
            key={`${effectiveStationId}:${handoverFocusMode}`}
            focusMode={handoverFocusMode}
            todayKey={cairoNow.dateKey}
            nowTimeStr={cairoNow.timeStr}
            settings={settings}
            operator={activeOperator}
            isAdmin={isAdmin}
            canEditTime={canEditTime}
            handovers={handovers}
            custodies={gateCustodies}
            keys={keys}
            keyLogs={keyLogs}
            securityShifts={securityShifts}
            onAddKey={handleAddKey}
            onCheckoutKey={handleCheckoutKey}
            onReturnKey={handleReturnKey}
            onDeleteKey={handleDeleteKey}
            onAddCustody={handleAddGateCustody}
            onDeliverCustody={handleDeliverGateCustody}
            onUpdateCustody={handleUpdateGateCustody}
            onDeleteCustody={handleDeleteGateCustody}
            onAddHandover={handleAddHandover}
            onEndHandover={handleEndHandover}
            onUpdateHandoverDurationNote={handleUpdateHandoverDurationNote}
            onReportHandoverIncident={handleReportHandoverIncident}
            onUpdateHandover={handleUpdateHandover}
            onDeleteHandover={handleDeleteHandover}
          />
        )}

        {activeTab === 'forms_print' && (
          <FormsPrintTab
            todayKey={cairoNow.dateKey}
            nowTimeStr={cairoNow.timeStr}
            settings={settings}
            operator={activeOperator}
            attendance={attendance}
            permits={permits}
            keys={keys}
            patrols={patrols}
            incidents={incidents}
            officialReports={officialReports}
            currentUserUid={uid || ''}
            isAdmin={isAdmin}
            onSaveOfficialReport={handleSaveOfficialReport}
            onDeleteOfficialReport={handleDeleteOfficialReport}
            onNotify={pushToast}
            onRequestConfirm={(title, message, onConfirm) =>
              setConfirmState({
                open: true,
                title,
                message,
                onConfirm: async () => {
                  setConfirmState((s) => ({ ...s, open: false }));
                  await onConfirm();
                },
              })
            }
            onOpenWhatsAppSummary={() => setWaOpen(true)}
          />
        )}

        {activeTab === 'activity_log' && !isLockedToSingleGate && (
          <ActivityLogTab
            todayKey={cairoNow.dateKey}
            entries={activityEntries}
          />
        )}

        {activeTab === 'archive' && (
          <ArchiveTab
            currentMonthKey={cairoNow.monthKey}
            attendance={attendance}
            permits={permits}
            patrols={patrols}
            handovers={handovers}
            incidents={incidents}
          />
        )}

        {activeTab === 'app_download' && !isLockedToSingleGate && (
          <AppDownloadPanel onNotify={pushToast} />
        )}

        {activeTab === 'admin' && isAdmin && !isLockedToSingleGate && (
          <AdminTab
            settings={settings}
            members={members}
            controlRoomAccess={controlRoomList}
            teamProfiles={teamProfiles}
            onSaveSettings={handleSaveSettings}
            onUpdateControlRoomPolicy={handleUpdateControlRoomPolicy}
            onSaveMember={handleSaveMember}
            onToggleMemberActive={handleToggleMemberActive}
            onDeleteMember={handleDeleteMember}
            onSaveControlRoomAccess={handleSaveControlRoomAccess}
            onToggleControlRoomAccess={handleToggleControlRoomAccess}
            onChangeControlRoomRole={handleChangeControlRoomRole}
            onDeleteControlRoomAccess={handleDeleteControlRoomAccess}
            onAddTeamProfile={handleAddTeamProfile}
            onUpdateTeamProfile={handleUpdateTeamProfile}
            onDeleteTeamProfile={handleDeleteTeamProfile}
          />
        )}
      </main>

      <QuickSearchModal
        open={quickSearchOpen}
        initialStartScanner={quickSearchStartScanner}
        currentGateName={activeOperator.gate}
        lockToCurrentGate={isLockedToSingleGate}
        schoolNameAr={settings.schoolNameAr}
        schoolNameEn={settings.schoolNameEn}
        operatorName={activeOperator.name}
        attendance={attendance}
        permits={permits}
        keys={keys}
        incidents={incidents}
        securityShifts={securityShifts}
        residents={residents}
        residentLogs={residentLogs}
        officialReports={officialReports}
        gateHandovers={handovers}
        gateCustodies={gateCustodies}
        onClose={() => setQuickSearchOpen(false)}
        onNavigate={(tab) => navigateToTab(tab, currentStation.id)}
        onQuickExitPermit={(permit) => handlePermitExit(permit)}
        onQuickReturnKey={(key) =>
          handleReturnKey(key, activeOperator.gate, tr('رد سريع من البحث', 'Quick return via search'))
        }
      />

      <BottomQuickBar
        activeTab={activeTab}
        stationId={effectiveStationId}
        onNavigate={(tab) => navigateToTab(tab, currentStation.id)}
        onOpenSearch={() => openQuickSearch(false)}
        openIncidentsCount={openIncidentsCount}
        outKeysCount={outKeysCount}
        insideVisitsCount={effectiveStationId === 'workers_gate' ? workersInsideCount : visitorsInsideCount}
      />

      <SosTriggerModal
        open={sosModalOpen}
        gateName={activeOperator.gate}
        guardName={activeOperator.name}
        sending={sendingSos}
        myActiveAlert={myActiveSosAlert}
        onClose={() => setSosModalOpen(false)}
        onSend={handleSendSos}
        onCancelOwnAlert={handleResolveSos}
      />

      <ShiftHandoverReportModal
        open={shiftReportOpen}
        todayKey={cairoNow.dateKey}
        nowTimeStr={cairoNow.timeStr}
        settings={settings}
        operator={activeOperator}
        attendance={attendance}
        permits={permits}
        keys={keys}
        incidents={incidents}
        sosAlerts={sosAlerts}
        onClose={() => setShiftReportOpen(false)}
        onNotify={pushToast}
      />

      <GateInstructionsModal
        open={instructionsModalOpen}
        instructions={gateInstructions}
        isAdmin={isAdmin}
        onClose={() => setInstructionsModalOpen(false)}
        onPublish={handlePublishInstruction}
        onToggleActive={handleToggleInstructionActive}
        onTogglePinned={handleToggleInstructionPinned}
        onDelete={handleDeleteInstruction}
      />
    </div>
  );
}
