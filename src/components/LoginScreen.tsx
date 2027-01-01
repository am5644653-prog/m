import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  CarFront,
  Check,
  Copy,
  ExternalLink,
  HardHat,
  LogIn,
  LogOut,
  MonitorDown,
  Radio,
  ShieldAlert,
  ShieldCheck,
  User as UserIcon,
  Users,
} from 'lucide-react';
import firebaseConfig from '../../firebase-applet-config.json';
import type { ControlRoomAccessMode, StationId } from '../types';
import { LanguageToggle, useLang } from '../lib/i18n';
import { AnimatedSchutzLogo } from './AnimatedSchutzLogo';
import { AppDownloadPanel } from './AppDownloadPanel';

interface GateOption {
  id: StationId;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  icon: typeof ShieldCheck;
  activeClass: string;
  iconClass: string;
}

const GATE_OPTIONS: GateOption[] = [
  {
    id: 'main_gate',
    labelAr: 'البوابة الرئيسية',
    labelEn: 'Main Gate',
    descAr: 'تسجيل الموظفين · حركة المقيمين · الزيارات · أحوال البوابة · الأمن والشرطة · الطلاب',
    descEn: 'Staff · Residents Movement · Visits · Gate Status · Security & Police · Students',
    icon: ShieldCheck,
    activeClass: 'border-sky-400 bg-sky-500/15 ring-1 ring-sky-400/50',
    iconClass: 'bg-sky-500/20 text-sky-300',
  },
  {
    id: 'nursery_gate',
    labelAr: 'بوابة الحضانة 2',
    labelEn: 'Nursery Gate 2',
    descAr: 'الموظفين · البلاغات والتفقدات',
    descEn: 'Staff · Incidents & Patrols',
    icon: Users,
    activeClass: 'border-pink-400 bg-pink-500/15 ring-1 ring-pink-400/50',
    iconClass: 'bg-pink-500/20 text-pink-300',
  },
  {
    id: 'workers_gate',
    labelAr: 'بوابة العمال',
    labelEn: 'Workers Gate',
    descAr: 'تسجيل الموظفين والعمال · زيارات · مفاتيح · أحوال · حركة السيارات · البلاغات',
    descEn: 'Staff & Workers · Visits · Keys · Gate Status · Vehicles · Incidents',
    icon: HardHat,
    activeClass: 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/50',
    iconClass: 'bg-amber-500/20 text-amber-300',
  },
  {
    id: 'garage_gate',
    labelAr: 'بوابة الجراج',
    labelEn: 'Garage Gate',
    descAr: 'الموظفين · السيارات · الزوار · البلاغات',
    descEn: 'Staff · Vehicles · Visitors · Incidents',
    icon: CarFront,
    activeClass: 'border-emerald-400 bg-emerald-500/15 ring-1 ring-emerald-400/50',
    iconClass: 'bg-emerald-500/20 text-emerald-300',
  },
];

interface LoginScreenProps {
  connectionState: 'checking' | 'connected' | 'offline';
  signingIn: boolean;
  authError: string | null;
  pendingUser: User | null;
  signedInUser: User | null;
  canAccessControlRoom: boolean;
  controlRoomAccessMode?: ControlRoomAccessMode;
  defaultName?: string;
  defaultStation?: StationId;
  suggestedNames?: string[];
  onEnterGate: (name: string, stationId: StationId) => Promise<void> | void;
  onSignOut: () => void;
  onCopyUid: (text: string) => void;
}

export function LoginScreen({
  connectionState,
  signingIn,
  authError,
  pendingUser,
  signedInUser,
  canAccessControlRoom,
  controlRoomAccessMode = 'any_google',
  defaultName = '',
  defaultStation = 'main_gate',
  suggestedNames = [],
  onEnterGate,
  onSignOut,
  onCopyUid,
}: LoginScreenProps) {
  const { isEn, tr } = useLang();
  const [name, setName] = useState(defaultName);
  const [selectedStation, setSelectedStation] = useState<StationId>(defaultStation);
  const [localError, setLocalError] = useState<string | null>(null);
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  useEffect(() => {
    if (defaultName && !name) {
      setName(defaultName);
    }
  }, [defaultName, name]);

  useEffect(() => {
    if (!canAccessControlRoom && signedInUser && !signedInUser.isAnonymous && selectedStation === 'control_room') {
      setSelectedStation('main_gate');
    }
  }, [canAccessControlRoom, signedInUser, selectedStation]);

  const isGoogleUser = Boolean(signedInUser && !signedInUser.isAnonymous);
  const showControlRoomOption = !isGoogleUser || canAccessControlRoom;
  const errorToShow = localError || authError;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (cleaned.length < 2) {
      setLocalError(
        tr(
          'من فضلك اكتب اسمك بالكامل (حرفين على الأقل).',
          'Please enter your full name (at least 2 characters).',
        ),
      );
      return;
    }
    if (isGoogleUser && selectedStation === 'control_room' && !canAccessControlRoom) {
      setLocalError(
        tr(
          'غرفة التحكم مخصصة لحساب الإدارة فقط. اختر إحدى البوابات الأربع.',
          'Control Room is restricted to admin accounts. Please select one of the four gates.',
        ),
      );
      return;
    }
    setLocalError(null);
    await onEnterGate(cleaned.slice(0, 100), selectedStation);
  };

  return (
    <section className="no-print min-h-screen flex items-center justify-center p-4 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-800 via-[#070D1F] to-black">
      <div className="glass-panel rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-700/80 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 via-teal-400 to-amber-500" />

        {/* Language Toggle at top corner */}
        <div className={`flex ${isEn ? 'justify-end' : 'justify-start'} -mt-1 mb-2`}>
          <LanguageToggle />
        </div>

        <div className="text-center mb-5">
          <AnimatedSchutzLogo active={signingIn} />
          <h1 className="text-xl sm:text-2xl font-black tracking-wide text-white">
            SCHUTZ SECURITY M D T
          </h1>
          <p className="text-slate-400 text-xs mt-1">
            {tr(
              'اكتب اسمك واختر البوابة للدخول مباشرة بدون بريد إلكتروني',
              'Enter your name and choose your gate — no email required',
            )}
          </p>

          <div className="mt-2.5 flex items-center justify-center gap-2 text-[11px]">
            <span
              className={`w-2 h-2 rounded-full ${
                connectionState === 'connected'
                  ? 'bg-teal-400'
                  : connectionState === 'offline'
                    ? 'bg-red-400'
                    : 'bg-amber-400 animate-pulse'
              }`}
            />
            <span
              className={
                connectionState === 'connected'
                  ? 'text-teal-300'
                  : connectionState === 'offline'
                    ? 'text-red-300'
                    : 'text-amber-200'
              }
            >
              {connectionState === 'connected'
                ? tr('متصل بالسحابة المشتركة', 'Connected to shared cloud')
                : connectionState === 'offline'
                  ? tr('تعذر الاتصال بالسحابة — تحقق من الإنترنت', 'Offline — check internet connection')
                  : tr('جاري الاتصال بالسحابة المشتركة...', 'Connecting to shared cloud...')}
            </span>
          </div>
        </div>

        {pendingUser ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-100 text-sm space-y-2">
              <div className="flex items-center gap-2 font-bold text-amber-300">
                <ShieldAlert className="w-5 h-5 shrink-0" />
                <span>{tr('تعذر الدخول بهذا الحساب', 'Unable to sign in with this account')}</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {pendingUser.emailVerified
                  ? tr(
                      'تم إيقاف صلاحيات هذا الحساب مؤقتاً من قِبل مدير الأمن. يرجى التواصل معه أو إرسال المعرف التالي لإعادة التفعيل:',
                      'Access for this account has been temporarily paused by the Security Director. Please share the ID below to reactivate:',
                    )
                  : tr(
                      'هذا البريد الإلكتروني غير موثّق لدى Google. يرجى تأكيد بريدك الإلكتروني أو تسجيل الدخول بحساب Google موثّق.',
                      'This email is not verified by Google. Please verify your email or sign in with a verified Google account.',
                    )}
              </p>
              <div className="flex items-center gap-2 bg-slate-950/90 border border-slate-700 rounded-xl p-2.5">
                <code
                  className="text-[11px] font-mono text-teal-300 flex-1 truncate text-left"
                  dir="ltr"
                >
                  {pendingUser.uid}
                </code>
                <button
                  type="button"
                  onClick={() => onCopyUid(pendingUser.uid)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  title={tr('نسخ المعرف', 'Copy ID')}
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[11px] text-slate-400">
                {tr('البريد:', 'Email:')}{' '}
                {pendingUser.email ||
                  pendingUser.providerData?.[0]?.email ||
                  tr('غير متوفر', 'Not available')}
              </p>
              <p className="text-[10px] font-mono text-slate-400/90 text-left" dir="ltr">
                reason: {pendingUser.emailVerified ? 'account_disabled' : 'email_verified=false'} · provider:{' '}
                {pendingUser.providerData?.[0]?.providerId || 'unknown'}
              </p>
            </div>

            {!pendingUser.emailVerified && (
              <button
                type="button"
                onClick={onSignOut}
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-400 hover:to-emerald-500 text-slate-950 font-extrabold text-sm shadow-lg shadow-teal-500/20 transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>
                  {tr(
                    'الدخول للبوابة مباشرة بالاسم فقط (بدون إيميل)',
                    'Enter Gate Directly with Name Only (No Email)',
                  )}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onSignOut}
              className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{tr('تسجيل الخروج واستخدام حساب آخر', 'Sign out and use another account')}</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Step 1: Name */}
            <div className="space-y-1.5">
              <label
                htmlFor="gate-login-name"
                className="block text-xs font-extrabold text-slate-200"
              >
                {tr('1. الاسم', '1. Your Name')}
              </label>
              <div className="relative">
                <UserIcon
                  className={`w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                    isEn ? 'left-3.5' : 'right-3.5'
                  }`}
                />
                <input
                  id="gate-login-name"
                  type="text"
                  required
                  maxLength={100}
                  list="schutz-operator-names"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (localError) setLocalError(null);
                  }}
                  placeholder={tr('اكتب اسمك هنا...', 'Type your name here...')}
                  className={`w-full bg-slate-950/90 border border-slate-700 focus:border-teal-400 rounded-xl py-3 text-sm font-bold text-white placeholder:text-slate-500 outline-none transition ${
                    isEn ? 'pl-10 pr-3.5' : 'pr-10 pl-3.5'
                  }`}
                />
                {suggestedNames.length > 0 && (
                  <datalist id="schutz-operator-names">
                    {suggestedNames.map((n) => (
                      <option key={n} value={n} />
                    ))}
                  </datalist>
                )}
              </div>
            </div>

            {/* Step 2: Gate */}
            <div className="space-y-2">
              <span className="block text-xs font-extrabold text-slate-200">
                {tr('2. البوابة', '2. Select Gate')}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {GATE_OPTIONS.map((gate) => {
                  const Icon = gate.icon;
                  const active = selectedStation === gate.id;
                  return (
                    <button
                      key={gate.id}
                      type="button"
                      onClick={() => {
                        setSelectedStation(gate.id);
                        if (localError) setLocalError(null);
                      }}
                      className={`relative p-3 rounded-2xl border transition cursor-pointer flex items-start gap-2.5 ${
                        isEn ? 'text-left' : 'text-right'
                      } ${
                        active
                          ? gate.activeClass
                          : 'bg-slate-950/60 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${gate.iconClass}`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-black text-white leading-tight">
                          {isEn ? gate.labelEn : gate.labelAr}
                        </span>
                        <span className="block text-[10px] text-slate-400 mt-1 leading-snug">
                          {isEn ? gate.descEn : gate.descAr}
                        </span>
                      </span>
                      {active && (
                        <span className="w-4 h-4 rounded-full bg-teal-400 text-slate-950 flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {showControlRoomOption && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStation('control_room');
                    if (localError) setLocalError(null);
                  }}
                  className={`w-full p-3 rounded-2xl border transition cursor-pointer flex items-center gap-2.5 ${
                    isEn ? 'text-left' : 'text-right'
                  } ${
                    selectedStation === 'control_room'
                      ? 'border-teal-400 bg-teal-500/15 ring-1 ring-teal-400/50'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <span className="w-8 h-8 rounded-xl bg-teal-500/20 text-teal-300 flex items-center justify-center shrink-0">
                    <Radio className="w-4 h-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-black text-white">
                      {tr('غرفة التحكم', 'Control Room')}
                      {!canAccessControlRoom && (
                        <span className={`${isEn ? 'ml-1.5' : 'mr-1.5'} text-[10px] font-semibold text-teal-300`}>
                          {controlRoomAccessMode === 'allowlist_only'
                            ? tr('(للحسابات المصرح لها)', '(Authorized only)')
                            : tr('(بأي بريد Google)', '(Any Google email)')}
                        </span>
                      )}
                    </span>
                    <span className="block text-[10px] text-slate-400">
                      {tr(
                        'كل البوابات والأقسام ولوحة القيادة والإعدادات',
                        'All gates, modules, dashboard & settings',
                      )}
                    </span>
                  </span>
                  {selectedStation === 'control_room' && (
                    <span className="w-4 h-4 rounded-full bg-teal-400 text-slate-950 flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                </button>
              )}
            </div>

            {errorToShow && (
              <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs space-y-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{errorToShow}</span>
                </div>
                {(errorToShow.includes('Anonymous') ||
                  errorToShow.includes('Sign-in method') ||
                  errorToShow.includes('Authorized domains')) && (
                  <a
                    href={`https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/${errorToShow.includes('Authorized domains') ? 'settings' : 'providers'}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2 px-3 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 font-bold text-xs flex items-center justify-center gap-1.5 transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>
                      {errorToShow.includes('Authorized domains')
                        ? tr('فتح Authorized domains في Firebase', 'Open Firebase Authorized domains')
                        : tr('فتح Sign-in method في Firebase', 'Open Firebase Sign-in method')}
                    </span>
                  </a>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={signingIn}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-400 hover:to-emerald-500 disabled:opacity-60 text-slate-950 font-extrabold text-sm shadow-lg shadow-teal-500/20 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>
                {signingIn
                  ? tr('جاري فتح البوابة...', 'Opening gate...')
                  : selectedStation === 'control_room' && !canAccessControlRoom
                    ? tr('دخول غرفة التحكم (Google)', 'Enter Control Room (Google)')
                    : tr('دخول إلى البوابة مباشرة', 'Open Gate Directly')}
              </span>
            </button>

            {isGoogleUser && signedInUser ? (
              <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                <span className="truncate">
                  {tr('الحساب:', 'Account:')} {signedInUser.email}
                </span>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="text-red-300 hover:text-red-200 font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{tr('تبديل حساب Google', 'Switch Google Account')}</span>
                </button>
              </div>
            ) : (
              <p className="text-[11px] text-slate-400 text-center leading-relaxed pt-1">
                {tr(
                  'دخول البوابات الأربع مباشر بالاسم فقط بدون إيميل أو تحقق من Google. حساب Google مطلوب فقط لغرفة التحكم والإدارة.',
                  'All four gates open directly with your name only — no email or Google check needed. Google Sign-In is only for Control Room & Admin.',
                )}
              </p>
            )}
          </form>
        )}

        <div className="pt-4 mt-4 border-t border-slate-800/80 flex justify-center">
          <button
            type="button"
            onClick={() => setShowInstallGuide(true)}
            className="px-3.5 py-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 text-teal-300 text-xs font-bold inline-flex items-center gap-2 transition cursor-pointer"
          >
            <MonitorDown className="w-4 h-4" />
            <span>
              {tr(
                'تثبيت التطبيق على التابلت / الكمبيوتر (APK / EXE)',
                'Install App on Tablet / PC (APK / EXE)',
              )}
            </span>
          </button>
        </div>
      </div>

      {showInstallGuide && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm overflow-y-auto p-3 sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowInstallGuide(false);
          }}
        >
          <div className="max-w-4xl mx-auto my-2">
            <AppDownloadPanel asModal onClose={() => setShowInstallGuide(false)} />
          </div>
        </div>
      )}
    </section>
  );
}
