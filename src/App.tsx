import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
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
  Car,
  Clock,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Printer,
  Settings,
  UserCheck,
} from 'lucide-react';
import {
  auth,
  createSafeId,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from './lib/firebase';
import { initializeCampusDefaults } from './lib/seedData';
import { computeLateMinutes, getCairoParts } from './lib/time';
import {
  BOOTSTRAPPED_ADMIN_EMAILS,
  clampInt,
  clampStr,
  CONTROL_ROOM_EMAIL,
  DEFAULT_SETTINGS,
  ORG_ID,
  SECURITY_DIRECTOR_EMAIL,
  VALIDATION,
  type ActiveOperator,
  type AppTab,
  type AttendanceGroup,
  type AttendanceRecord,
  type AttendanceRoleType,
  type CampusSettings,
  type GatePermit,
  type IncidentReport,
  type IncidentSeverity,
  type KeyLog,
  type MemberDoc,
  type MemberRole,
  type PatrolResult,
  type PatrolRound,
  type PermitCategory,
  type RegularVisitor,
  type RosterPerson,
  type SecurityKey,
  type TeamProfile,
  type ToastMessage,
} from './types';
import { SchutzLogo } from './components/SchutzLogo';
import { LoginScreen } from './components/LoginScreen';
import { ConfirmModal, ToastContainer, WhatsAppModal } from './components/FeedbackUI';
import { DashboardTab } from './components/DashboardTab';
import { AttendanceTab } from './components/AttendanceTab';
import { PermitsGatesTab } from './components/PermitsGatesTab';
import { KeysPatrolsTab } from './components/KeysPatrolsTab';
import { FormsPrintTab } from './components/FormsPrintTab';
import { ArchiveTab } from './components/ArchiveTab';
import { AdminTab } from './components/AdminTab';

interface ConfirmState {
  open: boolean;
  title: string;
  message: string;
  onConfirm: () => Promise<void> | void;
}

function getAuthErrorMessage(code: string): string {
  switch (code) {
    case 'auth/unauthorized-domain':
      return 'النطاق غير معتمد في إعدادات Firebase. أضف am5644653-prog.github.io إلى النطاقات المصرح بها.';
    case 'auth/popup-blocked':
    case 'auth/operation-not-supported-in-this-environment':
      return 'المتصفح منع نافذة الدخول. اسمح بالنوافذ المنبثقة أو استخدم الانتقال المباشر إلى Google.';
    case 'auth/invalid-api-key':
      return 'مفتاح Firebase غير صحيح أو غير متاح لهذا النطاق.';
    case 'auth/network-request-failed':
      return 'تعذر الاتصال بخدمات Google. تحقق من الإنترنت أو DNS وحاول مرة أخرى.';
    case 'auth/operation-not-allowed':
      return 'تسجيل الدخول عبر Google غير مفعل في إعدادات Firebase Authentication.';
    default:
      return code
        ? `تعذر إتمام تسجيل الدخول (${code}).`
        : 'تعذر إتمام تسجيل الدخول بحساب Google.';
  }
}

export default function App() {
  const [connectionState, setConnectionState] = useState<'checking' | 'connected' | 'offline'>('checking');
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [accessChecked, setAccessChecked] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [memberProfile, setMemberProfile] = useState<MemberDoc | null>(null);

  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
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
  const [incidents, setIncidents] = useState<IncidentReport[]>([]);
  const [teamProfiles, setTeamProfiles] = useState<TeamProfile[]>([]);
  const [roster, setRoster] = useState<RosterPerson[]>([]);
  const [regularVisitors, setRegularVisitors] = useState<RegularVisitor[]>([]);
  const [members, setMembers] = useState<MemberDoc[]>([]);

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

  // Startup Firestore connectivity validation
  useEffect(() => {
    let active = true;
    testConnection().then((ok) => {
      if (active) setConnectionState(ok ? 'connected' : 'offline');
    });
    return () => {
      active = false;
    };
  }, []);

  // Auth State Listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setIsAdmin(false);
        setIsAuthorized(false);
        setMemberProfile(null);
        setAccessChecked(true);
        return;
      }

      setAccessChecked(false);
      const email = nextUser.email?.toLowerCase() || '';
      const verified = nextUser.emailVerified;

      if (verified && BOOTSTRAPPED_ADMIN_EMAILS.some((e) => e.toLowerCase() === email)) {
        setIsAdmin(true);
        setIsAuthorized(true);
        setMemberProfile(null);
        setAccessChecked(true);
        return;
      }

      try {
        const [adminSnap, memberSnap] = await Promise.all([
          getDoc(doc(db, 'admins', nextUser.uid)),
          getDoc(doc(db, 'members', nextUser.uid)),
        ]);

        const adminExists = adminSnap.exists();
        const memData = memberSnap.exists() ? (memberSnap.data() as MemberDoc) : null;
        const memberActive = Boolean(memData && memData.active);

        setIsAdmin(adminExists || Boolean(memData && memData.active && memData.role === 'admin'));
        setIsAuthorized(adminExists || memberActive);
        setMemberProfile(memData);
      } catch (err) {
        console.error('Access lookup failed:', err);
        setIsAdmin(false);
        setIsAuthorized(false);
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
        query(collection(db, 'keys'), where('orgId', '==', ORG_ID), limit(100)),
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

    // Incidents
    unsubs.push(
      onSnapshot(
        query(collection(db, 'incidents'), where('orgId', '==', ORG_ID), limit(120)),
        (snap) => {
          const rows = snap.docs
            .map((d) => ({ ...(d.data() as Omit<IncidentReport, 'id'>), id: d.id }))
            .sort((a, b) => `${b.dateKey} ${b.timeStr}`.localeCompare(`${a.dateKey} ${a.timeStr}`));
          setIncidents(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'incidents'),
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

    // Admin-only members PII collection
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
    }

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, uid, isAuthorized, isAdmin]);

  // Determine Active Operator label
  const activeOperator: ActiveOperator = useMemo(() => {
    const selected = teamProfiles.find((p) => p.id === selectedProfileId);
    if (selected) {
      return {
        name: selected.fullName,
        roleLabel: selected.roleLabel,
        gate: selected.gate,
        shift: selected.shift,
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
      name: user?.displayName || user?.email?.split('@')[0] || 'مدير الأمن',
      roleLabel: isAdmin ? 'مدير الأمن' : 'ضابط أمن',
      gate: settings.gates[0] || 'البوابة الرئيسية',
      shift: settings.shifts[0] || 'الوردية الصباحية',
    };
  }, [teamProfiles, selectedProfileId, memberProfile, user, isAdmin, settings]);

  // Auth Actions
  useEffect(() => {
    getRedirectResult(auth).catch((err) => {
      const code = err && typeof err === 'object' && 'code' in err ? String(err.code) : '';
      if (code) {
        setAuthError(getAuthErrorMessage(code));
      }
    });
  }, []);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
      pushToast('success', 'تم تسجيل الدخول بنجاح');
    } catch (err) {
      const code = err && typeof err === 'object' && 'code' in err ? String(err.code) : '';
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        await signInWithRedirect(auth, googleProvider);
        return;
      }
      if (code !== 'auth/popup-closed-by-user') {
        setAuthError(getAuthErrorMessage(code));
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveTab('dashboard');
    setSelectedProfileId('');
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
        : settings.lateThreshold;
    const lateMins = computeLateMinutes(payload.checkInTime, threshold);
    try {
      await setDoc(doc(db, 'attendance', id), {
        orgId: ORG_ID,
        personName: clampStr(payload.personName, VALIDATION.maxName),
        department: clampStr(payload.department, VALIDATION.maxDepartment),
        roleType: payload.roleType,
        dateKey: cairoNow.dateKey,
        monthKey: cairoNow.monthKey,
        checkInTime: payload.checkInTime,
        checkOutTime: '',
        isLate: lateMins > 0,
        lateMinutes: clampInt(lateMins, 0, 1440),
        gate: clampStr(payload.gate, VALIDATION.maxGate),
        notes: clampStr(payload.notes, VALIDATION.maxNotes),
        overtimeMinutes: 0,
        overtimeReason: '',
        earlyReason: '',
        status: 'in',
        recordedByUid: uid,
        recordedByName: clampStr(activeOperator.name, VALIDATION.maxName),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      pushToast('success', `تم تسجيل حضور ${payload.personName}`);
    } catch (err) {
      pushToast('error', 'تعذر حفظ سجل الحضور');
      handleFirestoreError(err, OperationType.CREATE, `attendance/${id}`);
    }
  };

  const handleAttendanceCheckOut = async (record: AttendanceRecord) => {
    try {
      await updateDoc(doc(db, 'attendance', record.id), {
        checkOutTime: cairoNow.timeStr,
        status: 'out',
        updatedAt: serverTimestamp(),
      });
      pushToast('success', `تم تسجيل انصراف ${record.personName}`);
    } catch (err) {
      pushToast('error', 'تعذر تسجيل الانصراف');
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
    const cleanExit = exitPermitTime && VALIDATION.timePattern.test(exitPermitTime) ? exitPermitTime : '';
    const cleanReturn =
      cleanExit && exitReturnTime && VALIDATION.timePattern.test(exitReturnTime) ? exitReturnTime : '';
    const cleanReason = cleanExit ? clampStr(exitPermitReason, VALIDATION.maxExitPermitReason) : '';
    try {
      await updateDoc(doc(db, 'attendance', record.id), {
        exitPermitTime: cleanExit,
        exitReturnTime: cleanReturn,
        exitPermitReason: cleanReason,
        updatedAt: serverTimestamp(),
      });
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
  }) => {
    if (!uid) return;
    const fullName = clampStr(payload.fullName, VALIDATION.maxName);
    if (fullName.length < 2) {
      pushToast('error', 'الاسم الكامل يجب أن يكون حرفين على الأقل');
      return;
    }
    const id = createSafeId(payload.group === 'worker' ? 'wkr' : 'stf');
    try {
      await setDoc(doc(db, 'roster', id), {
        orgId: ORG_ID,
        fullName,
        department: clampStr(payload.department || 'عام', VALIDATION.maxDepartment),
        group: payload.group,
        roleType: payload.roleType,
        phone: clampStr(payload.phone, VALIDATION.maxPhone),
        active: true,
        createdByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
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
    expectedHours: number;
    badgeNumber: string;
    notes: string;
  }) => {
    if (!uid) return;
    const id = createSafeId('prm');
    try {
      await setDoc(doc(db, 'permits', id), {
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
        entryTime: payload.entryTime,
        exitTime: '',
        expectedHours: clampInt(payload.expectedHours, 1, 24),
        badgeNumber: clampStr(payload.badgeNumber, VALIDATION.maxBadge),
        status: 'inside',
        notes: clampStr(payload.notes, VALIDATION.maxNotes),
        recordedByUid: uid,
        recordedByName: clampStr(activeOperator.name, VALIDATION.maxName),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      pushToast('success', `تم إصدار تصريح دخول لـ ${payload.fullName}`);
    } catch (err) {
      pushToast('error', 'تعذر إصدار التصريح');
      handleFirestoreError(err, OperationType.CREATE, `permits/${id}`);
    }
  };

  const handlePermitExit = async (permit: GatePermit) => {
    try {
      await updateDoc(doc(db, 'permits', permit.id), {
        exitTime: cairoNow.timeStr,
        status: 'exited',
        updatedAt: serverTimestamp(),
      });
      pushToast('success', `تم تسجيل خروج ${permit.fullName}`);
    } catch (err) {
      pushToast('error', 'تعذر تسجيل الخروج');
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
      pushToast('info', `تم إلغاء تصريح ${permit.fullName}`);
    } catch (err) {
      pushToast('error', 'تعذر إلغاء التصريح');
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
    try {
      await setDoc(doc(db, 'regular_visitors', id), {
        orgId: ORG_ID,
        fullName: clampStr(payload.fullName, VALIDATION.maxName),
        role: clampStr(payload.role, VALIDATION.maxDepartment),
        purpose: clampStr(payload.purpose, VALIDATION.maxPurpose),
        phone: clampStr(payload.phone, VALIDATION.maxPhone),
        active: true,
        createdByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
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
    try {
      await setDoc(doc(db, 'keys', id), {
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
        updatedAt: serverTimestamp(),
      });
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
    batch.update(doc(db, 'keys', key.id), {
      status: 'checked_out',
      currentHolder: clampStr(holderName, VALIDATION.maxName),
      holderDepartment: clampStr(holderDept, VALIDATION.maxDepartment),
      holderPhone: clampStr(holderPhone, VALIDATION.maxPhone),
      checkedOutAt: `${cairoNow.dateKey} ${cairoNow.timeStr}`,
      lastGate: clampStr(gate, VALIDATION.maxGate),
      notes: clampStr(notes, VALIDATION.maxShortNotes),
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'key_logs', logId), {
      orgId: ORG_ID,
      keyId: key.id,
      keyCode: key.keyCode,
      roomName: key.roomName,
      action: 'checkout',
      holderName: clampStr(holderName, VALIDATION.maxName),
      holderDepartment: clampStr(holderDept, VALIDATION.maxDepartment),
      gate: clampStr(gate, VALIDATION.maxGate),
      dateKey: cairoNow.dateKey,
      monthKey: cairoNow.monthKey,
      timeStr: cairoNow.timeStr,
      notes: clampStr(notes, VALIDATION.maxShortNotes),
      recordedByUid: uid,
      recordedByName: clampStr(activeOperator.name, VALIDATION.maxName),
      createdAt: serverTimestamp(),
    });
    try {
      await batch.commit();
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
    batch.update(doc(db, 'keys', key.id), {
      status: 'available',
      currentHolder: '',
      holderDepartment: '',
      holderPhone: '',
      checkedOutAt: '',
      lastGate: clampStr(gate || key.lastGate, VALIDATION.maxGate),
      notes: clampStr(notes, VALIDATION.maxShortNotes),
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'key_logs', logId), {
      orgId: ORG_ID,
      keyId: key.id,
      keyCode: key.keyCode,
      roomName: key.roomName,
      action: 'return',
      holderName: clampStr(key.currentHolder || 'مستلم', VALIDATION.maxName),
      holderDepartment: clampStr(key.holderDepartment, VALIDATION.maxDepartment),
      gate: clampStr(gate || key.lastGate || activeOperator.gate, VALIDATION.maxGate),
      dateKey: cairoNow.dateKey,
      monthKey: cairoNow.monthKey,
      timeStr: cairoNow.timeStr,
      notes: clampStr(notes, VALIDATION.maxShortNotes),
      recordedByUid: uid,
      recordedByName: clampStr(activeOperator.name, VALIDATION.maxName),
      createdAt: serverTimestamp(),
    });
    try {
      await batch.commit();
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
  }) => {
    if (!uid) return;
    const id = createSafeId('ptr');
    try {
      await setDoc(doc(db, 'patrols', id), {
        orgId: ORG_ID,
        checkpoint: clampStr(payload.checkpoint, VALIDATION.maxName),
        zone: clampStr(payload.zone, VALIDATION.maxDepartment),
        inspectorName: clampStr(payload.inspectorName, VALIDATION.maxName),
        gate: clampStr(payload.gate, VALIDATION.maxGate),
        dateKey: cairoNow.dateKey,
        monthKey: cairoNow.monthKey,
        timeStr: cairoNow.timeStr,
        result: payload.result,
        notes: clampStr(payload.notes, VALIDATION.maxNotes),
        recordedByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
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
      pushToast('success', 'تم تحديث حالة الجولة');
    } catch (err) {
      pushToast('error', 'تعذر تحديث الحالة');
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
  const handleCreateIncident = async (payload: {
    title: string;
    severity: IncidentSeverity;
    zone: string;
    description: string;
    actionTaken: string;
  }) => {
    if (!uid) return;
    const id = createSafeId('inc');
    try {
      await setDoc(doc(db, 'incidents', id), {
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
        recordedByUid: uid,
        recordedByName: clampStr(activeOperator.name, VALIDATION.maxName),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      pushToast('success', 'تم تسجيل بلاغ الوردية');
    } catch (err) {
      pushToast('error', 'تعذر تسجيل البلاغ');
      handleFirestoreError(err, OperationType.CREATE, `incidents/${id}`);
    }
  };

  const handleResolveIncident = async (incident: IncidentReport) => {
    try {
      await updateDoc(doc(db, 'incidents', incident.id), {
        status: 'resolved',
        actionTaken: incident.actionTaken || `تم الإغلاق بواسطة ${activeOperator.name}`,
        updatedAt: serverTimestamp(),
      });
      pushToast('success', 'تم إغلاق البلاغ');
    } catch (err) {
      pushToast('error', 'تعذر إغلاق البلاغ');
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
        updatedByUid: uid,
        updatedAt: serverTimestamp(),
      });
      pushToast('success', 'تم حفظ إعدادات النظام بنجاح');
    } catch (err) {
      pushToast('error', 'تعذر حفظ الإعدادات');
      handleFirestoreError(err, OperationType.WRITE, 'settings/campus');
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

  // Live badge counters
  const todayAttCount = attendance.filter((a) => a.dateKey === cairoNow.dateKey).length;
  const insideGatesCount = permits.filter((p) => p.status === 'inside').length;
  const outKeysCount = keys.filter((k) => k.status === 'checked_out').length;

  // WhatsApp Shift Summary Text
  const whatsAppSummary = useMemo(() => {
    const todayAtt = attendance.filter((a) => a.dateKey === cairoNow.dateKey);
    const lateCount = todayAtt.filter((a) => a.isLate).length;
    const workersIn = permits.filter((p) => p.category === 'worker' && p.status === 'inside');
    const visitorsIn = permits.filter((p) => p.category !== 'worker' && p.status === 'inside');
    const todayPatrols = patrols.filter((p) => p.dateKey === cairoNow.dateKey);
    const openInc = incidents.filter((i) => i.status === 'open');
    const outKeys = keys.filter((k) => k.status === 'checked_out');

    return [
      `🛡️ تقرير أمن مدرسة شودس الأمريكية (SCHUTZ SECURITY M D T)`,
      `📅 التاريخ: ${cairoNow.dateKey} | الساعة: ${cairoNow.timeStr}`,
      `👤 المسؤول المناوب: ${activeOperator.name} (${activeOperator.gate})`,
      `━━━━━━━━━━━━━━`,
      `✅ حضور اليوم: ${todayAtt.length} (متأخرون: ${lateCount})`,
      `👷 عمال ومقاولون بالداخل: ${workersIn.length}`,
      `🚗 زوار ومركبات بالداخل: ${visitorsIn.length}`,
      `🔑 مفاتيح مصروفة (عهدة): ${outKeys.length}/${keys.length}`,
      `🚓 جولات تفقد اليوم: ${todayPatrols.length}`,
      `⚠️ بلاغات مفتوحة: ${openInc.length}`,
      outKeys.length > 0
        ? `— مفاتيح بالخارج: ${outKeys.map((k) => `${k.keyCode} (${k.currentHolder})`).join('، ')}`
        : '',
      openInc.length > 0
        ? `— بلاغات تحتاج متابعة: ${openInc.map((i) => i.title).join('، ')}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');
  }, [attendance, permits, patrols, incidents, keys, cairoNow, activeOperator]);

  // Loading state while auth initializes
  if (!authReady || (user && !accessChecked)) {
    return (
      <div className="min-h-screen bg-[#070D1F] flex flex-col items-center justify-center gap-4 p-4">
        <div className="w-16 h-16 rounded-2xl bg-white border border-sky-400/40 p-1.5 overflow-hidden shadow-lg animate-pulse">
          <SchutzLogo />
        </div>
        <p className="text-xs font-semibold text-teal-300">جاري تحميل SCHUTZ SECURITY M D T...</p>
      </div>
    );
  }

  // Show Login or Pending Approval screen
  if (!user || !isAuthorized) {
    return (
      <>
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
        <LoginScreen
          connectionState={connectionState}
          signingIn={signingIn}
          authError={authError}
          pendingUser={user && !isAuthorized ? user : null}
          onGoogleSignIn={handleGoogleSignIn}
          onSignOut={handleSignOut}
          onCopyUid={handleCopyText}
        />
      </>
    );
  }

  const navItems: Array<{
    id: AppTab;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
    amber?: boolean;
  }> = [
    { id: 'dashboard', label: 'لوحة القيادة', icon: LayoutDashboard },
    { id: 'attendance', label: 'الحضور والانصراف', icon: UserCheck, badge: todayAttCount },
    { id: 'permits_gates', label: 'التصاريح وحركة البوابات', icon: Car, badge: insideGatesCount },
    { id: 'keys_patrols', label: 'عهدة المفاتيح والتفقدات', icon: KeyRound, badge: outKeysCount },
    { id: 'forms_print', label: 'النماذج الرسمية والطباعة', icon: Printer },
    { id: 'archive', label: 'الأرشيف الشهري', icon: Archive },
  ];
  if (isAdmin) {
    navItems.push({ id: 'admin', label: 'إدارة الفريق والإعدادات', icon: Settings, amber: true });
  }

  return (
    <div className="min-h-screen flex flex-col">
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
        title="ملخص الوردية للواتساب"
        message={whatsAppSummary}
        phone={settings.whatsappNumber}
        onCopy={() => handleCopyText(whatsAppSummary)}
        onClose={() => setWaOpen(false)}
      />

      {/* Sticky Header & Navigation */}
      <header className="no-print glass-panel border-b border-slate-700/80 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white border border-sky-400/40 flex items-center justify-center p-1 overflow-hidden shrink-0 shadow-sm">
              <SchutzLogo />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black text-white tracking-wide whitespace-nowrap">
                  SCHUTZ SECURITY M D T
                </h1>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                {settings.schoolNameEn} — غرفة العمليات والأمن
              </p>
            </div>
          </div>

          {/* Live Cairo Clock */}
          <div className="flex items-center gap-3 bg-slate-950/85 px-4 py-1.5 rounded-2xl border border-slate-700/70">
            <div className="text-left">
              <div className="font-mono tabular-nums text-base sm:text-lg font-bold text-teal-400 leading-none">
                {cairoNow.clockStr}
              </div>
              <div className="text-[10px] text-slate-400 mt-1 whitespace-nowrap">
                {cairoNow.displayDateAr}
              </div>
            </div>
            <Clock className="w-5 h-5 text-slate-400 hidden sm:block" />
          </div>

          {/* Operator Switcher & Logout */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="text-right hidden sm:block">
              <div className="flex items-center justify-end gap-1.5">
                {teamProfiles.length > 0 ? (
                  <select
                    aria-label="تبديل الضابط المناوب"
                    value={selectedProfileId}
                    onChange={(e) => setSelectedProfileId(e.target.value)}
                    className="bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-lg px-2 py-1 text-xs font-bold text-white outline-none max-w-[160px]"
                  >
                    <option value="">
                      {user.email?.toLowerCase() === CONTROL_ROOM_EMAIL.toLowerCase()
                        ? 'غرفة التحكم'
                        : user.displayName || 'حساب الدخول الحالي'}
                    </option>
                    {teamProfiles.map((tp) => (
                      <option key={tp.id} value={tp.id}>
                        {tp.fullName} — {tp.gate}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-xs sm:text-sm font-bold text-white">
                    {activeOperator.name}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {activeOperator.roleLabel} · {activeOperator.gate}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="p-2.5 rounded-xl bg-red-500/15 hover:bg-red-500/30 text-red-400 border border-red-500/30 transition flex items-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
              title="تسجيل الخروج"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden md:inline">خروج</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 pb-2 overflow-x-auto">
          <nav className="flex items-center gap-1.5 min-w-max">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? item.amber
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-teal-500 text-slate-950'
                      : item.amber
                        ? 'text-amber-300 hover:bg-slate-800 border border-amber-500/25'
                        : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                  {typeof item.badge === 'number' && (
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono tabular-nums ${
                        isActive ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl w-full mx-auto px-4 py-5 flex-1">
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
            onNavigate={setActiveTab}
            onInitializeDefaults={handleInitializeDefaults}
            onCreateIncident={handleCreateIncident}
            onResolveIncident={handleResolveIncident}
            onOpenWhatsAppSummary={() => setWaOpen(true)}
          />
        )}

        {activeTab === 'attendance' && (
          <AttendanceTab
            todayKey={cairoNow.dateKey}
            nowTimeStr={cairoNow.timeStr}
            settings={settings}
            operator={activeOperator}
            isAdmin={isAdmin}
            records={attendance}
            roster={roster}
            onCheckIn={handleCheckIn}
            onCheckOut={handleAttendanceCheckOut}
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

        {activeTab === 'permits_gates' && (
          <PermitsGatesTab
            todayKey={cairoNow.dateKey}
            nowTimeStr={cairoNow.timeStr}
            settings={settings}
            operator={activeOperator}
            isAdmin={isAdmin}
            permits={permits}
            regularVisitors={regularVisitors}
            onCreatePermit={handleCreatePermit}
            onMarkExited={handlePermitExit}
            onCancelPermit={handlePermitCancel}
            onDelete={handleDeletePermit}
            onAddRegularVisitor={handleAddRegularVisitor}
            onDeleteRegularVisitor={handleDeleteRegularVisitor}
          />
        )}

        {activeTab === 'keys_patrols' && (
          <KeysPatrolsTab
            todayKey={cairoNow.dateKey}
            nowTimeStr={cairoNow.timeStr}
            settings={settings}
            operator={activeOperator}
            isAdmin={isAdmin}
            keys={keys}
            keyLogs={keyLogs}
            patrols={patrols}
            onAddKey={handleAddKey}
            onCheckoutKey={handleCheckoutKey}
            onReturnKey={handleReturnKey}
            onDeleteKey={handleDeleteKey}
            onAddPatrol={handleAddPatrol}
            onUpdatePatrolResult={handleUpdatePatrolResult}
            onDeletePatrol={handleDeletePatrol}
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
            onOpenWhatsAppSummary={() => setWaOpen(true)}
          />
        )}

        {activeTab === 'archive' && (
          <ArchiveTab
            currentMonthKey={cairoNow.monthKey}
            attendance={attendance}
            permits={permits}
            patrols={patrols}
            incidents={incidents}
          />
        )}

        {activeTab === 'admin' && isAdmin && (
          <AdminTab
            settings={settings}
            members={members}
            teamProfiles={teamProfiles}
            onSaveSettings={handleSaveSettings}
            onSaveMember={handleSaveMember}
            onToggleMemberActive={handleToggleMemberActive}
            onDeleteMember={handleDeleteMember}
            onAddTeamProfile={handleAddTeamProfile}
            onUpdateTeamProfile={handleUpdateTeamProfile}
            onDeleteTeamProfile={handleDeleteTeamProfile}
          />
        )}
      </main>
    </div>
  );
}
