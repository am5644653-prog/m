import { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  Globe,
  Image as ImageIcon,
  Laptop,
  MonitorDown,
  ShieldCheck,
  Smartphone,
  Tablet,
  Terminal,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useLang } from '../lib/i18n';
import { useOnlineStatus, usePWAInstall } from '../lib/usePWAInstall';

type GuideSection = 'instant' | 'apk' | 'desktop' | 'assets';

interface AppDownloadPanelProps {
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', text: string) => void;
  asModal?: boolean;
  onClose?: () => void;
}

const FIREBASE_HOSTING_URL = 'https://encouraging-simplicity-hm2sj.web.app/';

function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return trimmed.endsWith('/') ? trimmed : `${trimmed}/`;
}

export function AppDownloadPanel({ onNotify, asModal = false, onClose }: AppDownloadPanelProps) {
  const { isEn, tr } = useLang();
  const { isInstallable, isInstalled, isIOS, isAndroid, platform, browser, install } =
    usePWAInstall();
  const isOnline = useOnlineStatus();

  const currentLiveUrl = useMemo(() => {
    if (typeof window === 'undefined') return FIREBASE_HOSTING_URL;
    const base = import.meta.env.BASE_URL || '/';
    return normalizeUrl(`${window.location.origin}${base}`);
  }, []);

  const [targetUrl, setTargetUrl] = useState(currentLiveUrl);
  const [section, setSection] = useState<GuideSection>('instant');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [installing, setInstalling] = useState(false);

  const effectiveUrl = normalizeUrl(targetUrl || currentLiveUrl);
  const manifestUrl = `${effectiveUrl}manifest.webmanifest`;
  const hostOnly = useMemo(() => {
    try {
      return new URL(effectiveUrl).host;
    } catch {
      return 'encouraging-simplicity-hm2sj.web.app';
    }
  }, [effectiveUrl]);

  const copyValue = async (key: string, value: string, label?: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      onNotify?.(
        'success',
        label
          ? tr(`تم نسخ ${label}`, `Copied ${label}`)
          : tr('تم النسخ بنجاح', 'Copied to clipboard'),
      );
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      onNotify?.('error', tr('تعذر النسخ تلقائياً — انسخ النص يدوياً', 'Could not copy automatically'));
    }
  };

  const handleDirectInstall = async () => {
    setInstalling(true);
    try {
      const accepted = await install();
      if (accepted) {
        onNotify?.('success', tr('تم تثبيت التطبيق على هذا الجهاز بنجاح', 'App installed on this device'));
      }
    } finally {
      setInstalling(false);
    }
  };

  const manifestObject = useMemo(
    () => ({
      id: effectiveUrl,
      name: 'SCHUTZ SECURITY M D T',
      short_name: 'Schutz Sec',
      description: 'النظام المتكامل لإدارة الأمن والحركة - مدرسة شودس الأمريكية (Schutz American School)',
      theme_color: '#070D1F',
      background_color: '#070D1F',
      display: 'standalone',
      orientation: 'any',
      lang: 'ar',
      dir: 'rtl',
      start_url: effectiveUrl,
      scope: effectiveUrl,
      categories: ['business', 'productivity', 'utilities'],
      icons: [
        {
          src: `${effectiveUrl}pwa-192x192.png`,
          sizes: '192x192',
          type: 'image/png',
          purpose: 'any',
        },
        {
          src: `${effectiveUrl}pwa-512x512.png`,
          sizes: '512x512',
          type: 'image/png',
          purpose: 'any',
        },
        {
          src: `${effectiveUrl}pwa-maskable-512x512.png`,
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable',
        },
      ],
    }),
    [effectiveUrl],
  );

  const bubblewrapCommands = `npm install -g @bubblewrap/cli
bubblewrap init --manifest ${manifestUrl}
bubblewrap build`;

  const bubblewrapBatchScript = `@echo off
echo === Schutz Security APK Builder (Bubblewrap) ===
echo Ensure Node.js 18+ and JDK 17 are installed.
call npm install -g @bubblewrap/cli
call bubblewrap init --manifest "${manifestUrl}"
call bubblewrap build
echo.
echo Done! Look for app-release-signed.apk in this folder.
pause
`;

  const electronMainCode = `const { app, BrowserWindow, shell } = require('electron');

const APP_URL = '${effectiveUrl}';

function createWindow() {
  const win = new BrowserWindow({
    width: 1366,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    title: 'SCHUTZ SECURITY M D T',
    backgroundColor: '#070D1F',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  win.loadURL(APP_URL);

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.includes('accounts.google.com') || url.includes('firebaseapp.com')) {
      return { action: 'allow' };
    }
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
`;

  const electronPackageJson = JSON.stringify(
    {
      name: 'schutz-security-mdt',
      version: '1.0.0',
      description: 'SCHUTZ SECURITY M D T — Desktop App',
      main: 'main.cjs',
      scripts: {
        start: 'electron .',
        dist: 'electron-builder --win --x64',
      },
      build: {
        appId: 'org.schutz.security.mdt',
        productName: 'Schutz Security MDT',
        win: {
          target: 'nsis',
          icon: 'pwa-512x512.png',
        },
      },
      devDependencies: {
        electron: '^35.0.0',
        'electron-builder': '^26.0.0',
      },
    },
    null,
    2,
  );

  const electronCommands = `mkdir schutz-desktop && cd schutz-desktop
# ضع هنا ملفي main.cjs و package.json و pwa-512x512.png المحمّلين من الأزرار بالأسفل
npm install
npm run dist
# ستجد ملف التثبيت (.exe) داخل مجلد dist/`;

  const assetLinksTemplate = JSON.stringify(
    [
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: 'org.schutz.security.twa',
          sha256_cert_fingerprints: ['PUT_YOUR_SIGNING_KEY_SHA256_HERE'],
        },
      },
    ],
    null,
    2,
  );

  const platformLabel =
    platform === 'android'
      ? tr('أندرويد (هاتف / تابلت)', 'Android (Phone / Tablet)')
      : platform === 'ios'
        ? tr('iPad / iPhone (iOS)', 'iPad / iPhone (iOS)')
        : platform === 'windows'
          ? tr('ويندوز (كمبيوتر)', 'Windows (PC)')
          : platform === 'mac'
            ? tr('ماك (Mac)', 'macOS')
            : tr('جهاز غير محدد', 'Detected Device');

  const browserLabel =
    browser === 'edge'
      ? 'Microsoft Edge'
      : browser === 'chrome'
        ? 'Google Chrome'
        : browser === 'safari'
          ? 'Safari'
          : browser === 'firefox'
            ? 'Firefox'
            : tr('متصفح الويب', 'Web Browser');

  const baseIconPath = import.meta.env.BASE_URL || '/';
  const iconItems = [
    {
      file: 'pwa-192x192.png',
      size: '192 × 192',
      role: tr('أيقونة أندرويد الأساسية (any)', 'Android standard icon (any)'),
      url: `${baseIconPath}pwa-192x192.png`,
    },
    {
      file: 'pwa-512x512.png',
      size: '512 × 512',
      role: tr('شاشة البداية والتعبئة (any)', 'Splash & store packaging (any)'),
      url: `${baseIconPath}pwa-512x512.png`,
    },
    {
      file: 'pwa-maskable-512x512.png',
      size: '512 × 512',
      role: tr('أيقونة دائرية محمية الحواف (maskable)', 'Safe-zone rounded icon (maskable)'),
      url: `${baseIconPath}pwa-maskable-512x512.png`,
    },
    {
      file: 'apple-touch-icon.png',
      size: '180 × 180',
      role: tr('أيقونة آيباد وآيفون (Safari)', 'iPad & iPhone Home Screen'),
      url: `${baseIconPath}apple-touch-icon.png`,
    },
  ];

  const CodeBlock = ({
    id,
    title,
    code,
    filename,
    mime,
  }: {
    id: string;
    title: string;
    code: string;
    filename?: string;
    mime?: string;
  }) => (
    <div className="rounded-xl bg-slate-950/90 border border-slate-800 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-b border-slate-800/90 bg-slate-900/70">
        <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
          <Terminal className="w-3.5 h-3.5 text-teal-400" />
          <span>{title}</span>
        </span>
        <div className="flex items-center gap-1.5">
          {filename && (
            <button
              type="button"
              onClick={() => {
                downloadTextFile(filename, code, mime);
                onNotify?.('success', tr(`تم تحميل ${filename}`, `Downloaded ${filename}`));
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition"
            >
              <Download className="w-3 h-3" />
              <span>{tr('تحميل الملف', 'Download')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => copyValue(id, code, title)}
            className="px-2.5 py-1 rounded-lg bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/35 text-teal-300 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition"
          >
            {copiedKey === id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            <span>{copiedKey === id ? tr('تم النسخ', 'Copied') : tr('نسخ', 'Copy')}</span>
          </button>
        </div>
      </div>
      <pre
        dir="ltr"
        className="p-3.5 text-[11px] leading-relaxed font-mono text-emerald-300 overflow-x-auto whitespace-pre-wrap break-all"
      >
        {code}
      </pre>
    </div>
  );

  return (
    <div className={`space-y-5 ${asModal ? '' : ''}`}>
      {/* Header */}
      <div className="glass-panel rounded-2xl border border-slate-700/80 p-5 relative">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-teal-500/25 to-sky-500/20 border border-teal-400/40 flex items-center justify-center shrink-0">
              <MonitorDown className="w-6 h-6 text-teal-300" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-black text-white">
                {tr(
                  'تثبيت وتوليد التطبيق للتابلت والكمبيوتر (APK / EXE)',
                  'Install & Package App for Tablets & PCs (APK / EXE)',
                )}
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
                {tr(
                  'ثبّت النظام فوراً كتطبيق مستقل بدون شريط المتصفح، أو ولّد ملف Android (.APK) وملف تثبيت ويندوز (.EXE) من نفس الرابط الرسمي بكل سهولة.',
                  'Install the system immediately as a standalone app, or generate a real Android (.APK) and Windows installer (.EXE) using the verified live URL.',
                )}
              </p>
            </div>
          </div>

          {asModal && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={tr('إغلاق', 'Close')}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 cursor-pointer transition"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Live device & network status strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-4">
          <div className="rounded-xl bg-slate-950/75 border border-slate-800 px-3.5 py-2.5 flex items-center gap-2.5">
            {platform === 'android' || platform === 'ios' ? (
              <Tablet className="w-4 h-4 text-sky-400 shrink-0" />
            ) : (
              <Laptop className="w-4 h-4 text-sky-400 shrink-0" />
            )}
            <div className="min-w-0">
              <div className="text-[10px] text-slate-400">{tr('الجهاز الحالي', 'Current Device')}</div>
              <div className="text-xs font-bold text-white truncate">
                {platformLabel} · {browserLabel}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-slate-950/75 border border-slate-800 px-3.5 py-2.5 flex items-center gap-2.5">
            {isInstalled ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : isInstallable ? (
              <Download className="w-4 h-4 text-teal-400 shrink-0" />
            ) : (
              <Smartphone className="w-4 h-4 text-amber-400 shrink-0" />
            )}
            <div className="min-w-0">
              <div className="text-[10px] text-slate-400">{tr('حالة التثبيت', 'Install Status')}</div>
              <div className="text-xs font-bold text-white truncate">
                {isInstalled
                  ? tr('يعمل كتطبيق مثبّت', 'Running as Installed App')
                  : isInstallable
                    ? tr('جاهز للتثبيت بضغطة واحدة', 'Ready for 1-Click Install')
                    : isIOS
                      ? tr('التثبيت متاح عبر مشاركة Safari', 'Install via Safari Share')
                      : tr('اتبع الخطوات بالأسفل', 'Follow guide below')}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-slate-950/75 border border-slate-800 px-3.5 py-2.5 flex items-center gap-2.5">
            {isOnline ? (
              <Wifi className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
            )}
            <div className="min-w-0">
              <div className="text-[10px] text-slate-400">{tr('حالة الاتصال', 'Connection')}</div>
              <div className="text-xs font-bold text-white truncate">
                {isOnline
                  ? tr('متصل — التحديث التلقائي مفعّل', 'Online — Auto-update active')
                  : tr('غير متصل — النسخة المحفوظة تعمل', 'Offline — Cached shell ready')}
              </div>
            </div>
          </div>
        </div>

        {/* Direct Install CTA */}
        <div className="mt-4 rounded-xl border border-teal-500/35 bg-gradient-to-l from-teal-500/12 via-slate-900/70 to-emerald-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-black text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-teal-300 shrink-0" />
              <span>
                {isInstalled
                  ? tr('التطبيق مثبّت بالفعل على هذا الجهاز!', 'App is already installed on this device!')
                  : tr('التثبيت المباشر والسريع (موصى به للبوابات)', 'Direct Instant Install (Recommended for Gates)')}
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              {isInstalled
                ? tr(
                    'أنت تستخدم النسخة المستقلة الآن. أي تحديث جديد يُحمّل تلقائياً.',
                    'You are running the standalone app. Updates install automatically.',
                  )
                : isInstallable
                  ? tr(
                      'اضغط الزر لتثبيت أيقونة التطبيق على الشاشة الرئيسية أو سطح المكتب فوراً.',
                      'Click the button to install the standalone app icon immediately.',
                    )
                  : tr(
                      'يعمل على تابلت أندرويد وiPad وكمبيوتر ويندوز/ماك بنفس الحساب والبيانات السحابية.',
                      'Works on Android tablets, iPads, Windows, and Mac with real-time cloud sync.',
                    )}
            </p>
          </div>

          {!isInstalled && isInstallable && (
            <button
              type="button"
              disabled={installing}
              onClick={handleDirectInstall}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-teal-400 to-emerald-400 hover:from-teal-300 hover:to-emerald-300 disabled:opacity-60 text-slate-950 font-black text-sm inline-flex items-center gap-2 shadow-lg shadow-teal-500/20 cursor-pointer transition shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>
                {installing
                  ? tr('جاري التثبيت...', 'Installing...')
                  : tr('تثبيت التطبيق الآن', 'Install App Now')}
              </span>
            </button>
          )}

          {!isInstalled && !isInstallable && (
            <button
              type="button"
              onClick={() => setSection(isAndroid ? 'apk' : 'instant')}
              className="px-4 py-2 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/40 text-teal-200 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer transition shrink-0"
            >
              <Smartphone className="w-4 h-4" />
              <span>
                {isIOS
                  ? tr('خطوات التثبيت على iPad / iPhone', 'View iPad / iPhone Steps')
                  : tr('عرض خطوات التثبيت', 'View Install Steps')}
              </span>
            </button>
          )}
        </div>

        {/* Live URL Configurator */}
        <div className="mt-4 rounded-xl bg-slate-950/75 border border-slate-800 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="app-target-url"
              className="text-xs font-bold text-slate-200 flex items-center gap-1.5"
            >
              <Globe className="w-3.5 h-3.5 text-teal-400" />
              <span>
                {tr(
                  'رابط التطبيق المستخدم لتوليد ملف APK / EXE',
                  'App URL used for generating APK / EXE packages',
                )}
              </span>
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTargetUrl(currentLiveUrl)}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-slate-200 cursor-pointer"
              >
                {tr('الرابط الحالي', 'Current URL')}
              </button>
              <button
                type="button"
                onClick={() => setTargetUrl(FIREBASE_HOSTING_URL)}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-slate-200 cursor-pointer"
              >
                Firebase Hosting
              </button>
            </div>
          </div>
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <input
              id="app-target-url"
              type="url"
              dir="ltr"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="https://your-hosted-url/"
              className="flex-1 min-w-0 bg-slate-900 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
            />
            <button
              type="button"
              onClick={() => copyValue('target_url', effectiveUrl, tr('رابط التطبيق', 'App URL'))}
              className="px-3.5 py-2 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/35 text-teal-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              {copiedKey === 'target_url' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{tr('نسخ الرابط', 'Copy URL')}</span>
            </button>
          </div>
          <p className="text-[11px] text-amber-300/90">
            {tr(
              'ملاحظة: يجب استخدام رابط منشور HTTPS (مثل Publish أو Firebase Hosting أو GitHub Pages) وليس رابط المعاينة المؤقت عند توليد ملف APK نهائي للبوابات.',
              'Note: Use a permanent public HTTPS URL (Publish, Firebase Hosting, or GitHub Pages) when building a final APK/EXE for gate devices.',
            )}
          </p>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          {
            id: 'instant' as GuideSection,
            label: tr('1. تثبيت فوري (PWA)', '1. Instant Install (PWA)'),
            icon: Tablet,
          },
          {
            id: 'apk' as GuideSection,
            label: tr('2. ملف أندرويد (APK)', '2. Android Package (APK)'),
            icon: Smartphone,
          },
          {
            id: 'desktop' as GuideSection,
            label: tr('3. ملف كمبيوتر (EXE / Windows)', '3. Desktop App (EXE / Win)'),
            icon: Laptop,
          },
          {
            id: 'assets' as GuideSection,
            label: tr('4. الأيقونات وملف Manifest', '4. Icons & Manifest'),
            icon: ImageIcon,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-black inline-flex items-center gap-2 transition cursor-pointer border ${
                active
                  ? 'bg-teal-400 text-slate-950 border-transparent shadow-sm'
                  : 'bg-slate-900/70 text-slate-200 border-slate-700/80 hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SECTION 1: INSTANT PWA */}
      {section === 'instant' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="glass-panel rounded-2xl border border-slate-700/80 p-4 space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
                <Smartphone className="w-4.5 h-4.5" />
              </span>
              <div>
                <h3 className="text-sm font-black text-white">
                  {tr('أندرويد (تابلت وهاتف)', 'Android (Tablet & Phone)')}
                </h3>
                <p className="text-[11px] text-slate-400">Google Chrome / Edge</p>
              </div>
            </div>
            <ol className="text-xs text-slate-200 space-y-2 list-decimal list-inside leading-relaxed">
              <li>{tr('افتح رابط النظام المنشور في متصفح Chrome.', 'Open the published system URL in Chrome.')}</li>
              <li>{tr('اضغط على زر القائمة (⋮) أعلى الشاشة.', 'Tap the menu button (⋮) in the top corner.')}</li>
              <li>
                {tr(
                  'اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».',
                  'Select "Install app" or "Add to Home screen".',
                )}
              </li>
              <li>
                {tr(
                  'أكد التثبيت — سيظهر التطبيق بأيقونة المدرسة ويعمل ملء الشاشة.',
                  'Confirm — the app icon appears and opens full-screen without a browser bar.',
                )}
              </li>
            </ol>
          </div>

          <div className="glass-panel rounded-2xl border border-slate-700/80 p-4 space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-sky-500/20 text-sky-300 flex items-center justify-center">
                <Tablet className="w-4.5 h-4.5" />
              </span>
              <div>
                <h3 className="text-sm font-black text-white">
                  {tr('آيباد وآيفون (iPad / iPhone)', 'iPad & iPhone (Safari)')}
                </h3>
                <p className="text-[11px] text-slate-400">Apple Safari</p>
              </div>
            </div>
            <ol className="text-xs text-slate-200 space-y-2 list-decimal list-inside leading-relaxed">
              <li>{tr('افتح الرابط باستخدام متصفح Safari (وليس Chrome).', 'Open the link using Safari (not Chrome).')}</li>
              <li>{tr('اضغط على أيقونة المشاركة (Share ⬆).', 'Tap the Share icon (⬆) in the Safari toolbar.')}</li>
              <li>
                {tr(
                  'انزل للأسفل واختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).',
                  'Scroll down and tap "Add to Home Screen".',
                )}
              </li>
              <li>
                {tr(
                  'اضغط «إضافة» (Add) — سيعمل التطبيق مستقلاً بشعار المدرسة.',
                  'Tap "Add" — the standalone Schutz app icon is ready.',
                )}
              </li>
            </ol>
          </div>

          <div className="glass-panel rounded-2xl border border-slate-700/80 p-4 space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center">
                <Laptop className="w-4.5 h-4.5" />
              </span>
              <div>
                <h3 className="text-sm font-black text-white">
                  {tr('كمبيوتر (Windows / Mac)', 'PC & Mac (Desktop)')}
                </h3>
                <p className="text-[11px] text-slate-400">Microsoft Edge / Chrome</p>
              </div>
            </div>
            <ol className="text-xs text-slate-200 space-y-2 list-decimal list-inside leading-relaxed">
              <li>{tr('افتح الرابط المنشور في Edge أو Chrome.', 'Open the published URL in Edge or Chrome.')}</li>
              <li>
                {tr(
                  'اضغط أيقونة التثبيت داخل شريط العنوان (أو القائمة ← التطبيقات ← تثبيت هذا الموقع).',
                  'Click the Install icon inside the address bar (or Menu → Apps → Install this site).',
                )}
              </li>
              <li>
                {tr(
                  'ثبّت الأيقونة على شريط المهام (Taskbar) أو سطح المكتب.',
                  'Pin the app to the Taskbar or Desktop shortcut.',
                )}
              </li>
              <li>
                {tr(
                  'يفتح كبرنامج كمبيوتر مستقل مع تحديث تلقائي دائم.',
                  'Launches as a standalone desktop window with automatic updates.',
                )}
              </li>
            </ol>
          </div>
        </div>
      )}

      {/* SECTION 2: ANDROID APK */}
      {section === 'apk' && (
        <div className="space-y-4">
          <div className="glass-panel rounded-2xl border border-emerald-500/35 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="inline-block px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-black mb-1">
                  {tr('الطريقة الأسهل — بدون برمجة', 'Easiest Method — No Coding')}
                </span>
                <h3 className="text-base font-black text-white">
                  {tr('توليد ملف APK عبر PWABuilder (موصى به)', 'Generate APK via PWABuilder (Recommended)')}
                </h3>
              </div>
              <a
                href="https://www.pwabuilder.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs inline-flex items-center gap-1.5 transition"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{tr('فتح PWABuilder', 'Open PWABuilder')}</span>
              </a>
            </div>

            <ol className="text-xs text-slate-200 space-y-2.5 list-decimal list-inside leading-relaxed">
              <li>
                {tr(
                  'انسخ رابط التطبيق المنشور من المربع بالأعلى واضغط على «فتح PWABuilder».',
                  'Copy the live HTTPS URL from the box above and open PWABuilder.',
                )}
              </li>
              <li>
                {tr(
                  'الصق الرابط في PWABuilder واضغط Start — سيفحص الموقع ويقرأ ملف manifest والأيقونات تلقائياً.',
                  'Paste the URL and click Start — it automatically detects the manifest and PNG icons.',
                )}
              </li>
              <li>
                {tr(
                  'اضغط Package for stores ثم اختر Android ثم Download Package.',
                  'Click "Package for stores", select Android, then click "Download Package".',
                )}
              </li>
              <li>
                {tr(
                  'فك ضغط الملف المُحمَّل وستجد ملف التثبيت (.apk) جاهزاً لنقله إلى أجهزة التابلت وتثبيته.',
                  'Extract the downloaded zip to get the ready-to-install .apk file for your tablets.',
                )}
              </li>
              <li>
                {tr(
                  'على التابلت: افتح ملف APK ووافق على خيار «التثبيت من مصادر غير معروفة» عند الطلب.',
                  'On each tablet: open the .apk and allow "Install from unknown sources" if prompted.',
                )}
              </li>
            </ol>

            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs leading-relaxed">
              {tr(
                'هام لتسجيل الدخول بحساب Google داخل ملف APK: تأكد من إضافة النطاق (' +
                  hostOnly +
                  ') داخل Firebase Console ← Authentication ← Settings ← Authorized domains. يوصى باستخدام وضع Trusted Web Activity (الافتراضي في PWABuilder) لأنه يفتح عبر Chrome الموثوق فيعمل تسجيل دخول Google بسلاسة.',
                `Important for Google Sign-In inside the APK: ensure "${hostOnly}" is listed under Firebase Console → Authentication → Settings → Authorized domains. Keep PWABuilder's default Trusted Web Activity (TWA) mode so Google Sign-In works smoothly through Chrome.`,
              )}
            </div>
          </div>

          <div className="glass-panel rounded-2xl border border-slate-700/80 p-5 space-y-3">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <Terminal className="w-4 h-4 text-teal-400" />
              <span>
                {tr(
                  'الطريقة المتقدمة: توليد APK موقّع على جهازك (Bubblewrap CLI)',
                  'Advanced: Build Signed APK Locally (Bubblewrap CLI)',
                )}
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              {tr(
                'يتطلب وجود Node.js 18+ وحزمة JDK 17 على الكمبيوتر. يحمّل Bubblewrap Android SDK تلقائياً ويبني ملف app-release-signed.apk.',
                'Requires Node.js 18+ and JDK 17. Bubblewrap sets up Android SDK automatically and builds app-release-signed.apk.',
              )}
            </p>
            <CodeBlock
              id="bubblewrap_cmd"
              title={tr('أوامر بناء APK (Windows / macOS / Linux)', 'APK Build Commands')}
              code={bubblewrapCommands}
            />
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  downloadTextFile('build-schutz-apk.bat', bubblewrapBatchScript);
                  onNotify?.('success', tr('تم تحميل سكربت build-schutz-apk.bat', 'Downloaded build-schutz-apk.bat'));
                }}
                className="px-3.5 py-2 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/35 text-teal-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{tr('تحميل سكربت ويندوز جاهز (.bat)', 'Download Windows Script (.bat)')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadTextFile('assetlinks.json', assetLinksTemplate, 'application/json;charset=utf-8');
                  onNotify?.('success', tr('تم تحميل قالب assetlinks.json', 'Downloaded assetlinks.json template'));
                }}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
              >
                <FileCode2 className="w-3.5 h-3.5" />
                <span>{tr('تحميل قالب assetlinks.json', 'Download assetlinks.json template')}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400">
              {tr(
                'لإخفاء شريط العنوان بالكامل داخل تطبيق APK الموقّع يدوياً: استبدل قيمة SHA-256 في ملف assetlinks.json ببصمة مفتاح التوقيع وضعه في المسار /.well-known/assetlinks.json على الاستضافة.',
                'To hide the URL bar inside a custom-signed APK: replace the SHA-256 placeholder in assetlinks.json with your signing key fingerprint and host it at /.well-known/assetlinks.json.',
              )}
            </p>
          </div>
        </div>
      )}

      {/* SECTION 3: DESKTOP EXE / WINDOWS */}
      {section === 'desktop' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="glass-panel rounded-2xl border border-teal-500/35 p-5 space-y-3">
              <span className="inline-block px-2 py-0.5 rounded bg-teal-500/20 text-teal-300 text-[10px] font-black">
                {tr('الأسرع والأخف على الكمبيوتر', 'Fastest & Lightest Option')}
              </span>
              <h3 className="text-base font-black text-white">
                {tr('تطبيق سطح مكتب عبر Edge / Chrome', 'Desktop App via Edge / Chrome')}
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {tr(
                  'مناسب تماماً لغرفة التحكم وأجهزة البوابات: يعمل في نافذة مستقلة بحجم خفيف جداً (~2MB) ويدعم الاختصارات والطباعة الفورية والتحديث التلقائي.',
                  'Ideal for Control Room and gate PCs: runs in a standalone window with minimal footprint and full print & auto-update support.',
                )}
              </p>
              <button
                type="button"
                onClick={() => setSection('instant')}
                className="px-3.5 py-2 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/40 text-teal-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <MonitorDown className="w-3.5 h-3.5" />
                <span>{tr('خطوات التثبيت الفوري', 'See Instant Steps')}</span>
              </button>
            </div>

            <div className="glass-panel rounded-2xl border border-sky-500/35 p-5 space-y-3">
              <span className="inline-block px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 text-[10px] font-black">
                {tr('حزمة تثبيت رسمية', 'Official Windows Installer')}
              </span>
              <h3 className="text-base font-black text-white">
                {tr('ملف تثبيت ويندوز (.msix) عبر PWABuilder', 'Windows Package (.msix) via PWABuilder')}
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {tr(
                  'من موقع PWABuilder الصق رابط التطبيق ثم اختر Windows لتحميل حزمة تثبيت رسمية لأجهزة Windows 10 و11.',
                  'Open PWABuilder, paste your live URL, and pick Windows to download an installer package for Windows 10/11 PCs.',
                )}
              </p>
              <a
                href="https://www.pwabuilder.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{tr('فتح PWABuilder', 'Open PWABuilder')}</span>
              </a>
            </div>
          </div>

          <div className="glass-panel rounded-2xl border border-slate-700/80 p-5 space-y-3.5">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <Laptop className="w-4 h-4 text-amber-400" />
              <span>
                {tr(
                  'توليد ملف تنفيذي مستقل (.EXE) عبر Electron (مجهّز مسبقاً برابطك)',
                  'Build Standalone Windows .EXE via Electron (Pre-configured with your URL)',
                )}
              </span>
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {tr(
                'حمّل الملفات الجاهزة بالأسفل (main.cjs و package.json وأيقونة pwa-512x512.png) وضعها في مجلد واحد ثم نفّذ الأوامر لتوليد ملف تثبيت .exe لأجهزة الكمبيوتر.',
                'Download the starter files below (main.cjs, package.json, and pwa-512x512.png) into one folder, then run the commands to output a Windows .exe installer.',
              )}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  downloadTextFile('main.cjs', electronMainCode, 'text/javascript;charset=utf-8');
                  onNotify?.('success', tr('تم تحميل main.cjs', 'Downloaded main.cjs'));
                }}
                className="px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{tr('تحميل main.cjs', 'Download main.cjs')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadTextFile('package.json', electronPackageJson, 'application/json;charset=utf-8');
                  onNotify?.('success', tr('تم تحميل package.json', 'Downloaded package.json'));
                }}
                className="px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{tr('تحميل package.json', 'Download package.json')}</span>
              </button>
              <a
                href={`${baseIconPath}pwa-512x512.png`}
                download="pwa-512x512.png"
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>{tr('تحميل أيقونة التطبيق', 'Download App Icon')}</span>
              </a>
            </div>

            <CodeBlock
              id="electron_cmd"
              title={tr('أوامر توليد ملف .EXE', 'Build .EXE Commands')}
              code={electronCommands}
            />
            <CodeBlock
              id="electron_main"
              title="main.cjs"
              code={electronMainCode}
              filename="main.cjs"
              mime="text/javascript;charset=utf-8"
            />
          </div>
        </div>
      )}

      {/* SECTION 4: ICONS & MANIFEST */}
      {section === 'assets' && (
        <div className="space-y-4">
          <div className="glass-panel rounded-2xl border border-slate-700/80 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-white">
                  {tr('الأيقونات المعتمدة لتوليد التطبيق (مجهّزة تلقائياً)', 'Compliant App Icons (Ready to Download)')}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {tr(
                    'جميع المقاسات المطلوبة لـ Android وiPad وWindows متوفرة ومفصولة بين any وmaskable لحماية الشعار من القص.',
                    'All required sizes for Android, iPad, and Windows with separate any and padded maskable variants.',
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  downloadTextFile(
                    'manifest.webmanifest',
                    JSON.stringify(manifestObject, null, 2),
                    'application/manifest+json;charset=utf-8',
                  );
                  onNotify?.('success', tr('تم تحميل manifest.webmanifest', 'Downloaded manifest.webmanifest'));
                }}
                className="px-3.5 py-2 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/35 text-teal-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{tr('تحميل manifest.webmanifest', 'Download manifest.webmanifest')}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {iconItems.map((icon) => (
                <div
                  key={icon.file}
                  className="rounded-xl bg-slate-950/75 border border-slate-800 p-3 flex flex-col items-center text-center gap-2"
                >
                  <div className="w-20 h-20 rounded-2xl bg-[#070D1F] border border-slate-700/80 overflow-hidden flex items-center justify-center p-1">
                    <img
                      src={icon.url}
                      alt={icon.file}
                      className="w-full h-full object-contain rounded-xl"
                    />
                  </div>
                  <div>
                    <div className="text-xs font-mono font-bold text-white" dir="ltr">
                      {icon.file}
                    </div>
                    <div className="text-[11px] font-mono text-teal-300">{icon.size}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{icon.role}</div>
                  </div>
                  <a
                    href={icon.url}
                    download={icon.file}
                    className="w-full mt-auto px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold inline-flex items-center justify-center gap-1 transition"
                  >
                    <Download className="w-3 h-3" />
                    <span>{tr('تحميل PNG', 'Download PNG')}</span>
                  </a>
                </div>
              ))}
            </div>
          </div>

          <CodeBlock
            id="manifest_json"
            title={`manifest.webmanifest (${isEn ? 'Live Preview' : 'معاينة حية'})`}
            code={JSON.stringify(manifestObject, null, 2)}
            filename="manifest.webmanifest"
            mime="application/manifest+json;charset=utf-8"
          />
        </div>
      )}
    </div>
  );
}
