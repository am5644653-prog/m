import { useEffect, useState } from 'react';
import { AnimatedSchutzLogo } from './AnimatedSchutzLogo';
import { useLang } from '../lib/i18n';

interface SplashScreenProps {
  /** Primary title line under the animated emblem */
  title?: string;
  /** Subtitle message (e.g., entering gate name) */
  subtitle?: string;
  /** Visible duration in milliseconds before smooth fade-out */
  durationMs?: number;
  /** Called once the splash finishes fading out */
  onDone: () => void;
}

export function SplashScreen({
  title = 'SCHUTZ SECURITY M D T',
  subtitle,
  durationMs = 1750,
  onDone,
}: SplashScreenProps) {
  const { tr } = useLang();
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const activeMs = reduced ? Math.min(durationMs, 650) : durationMs;

    const fadeTimer = window.setTimeout(() => setFading(true), activeMs);
    const doneTimer = window.setTimeout(() => onDone(), activeMs + 360);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [durationMs, onDone]);

  const dismissNow = () => {
    setFading(true);
    window.setTimeout(() => onDone(), 180);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      onClick={dismissNow}
      className={`no-print fixed inset-0 z-[100] flex flex-col items-center justify-center p-6 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-800 via-[#070D1F] to-black cursor-pointer transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center text-center max-w-sm">
        <div className="scale-110 mb-3">
          <AnimatedSchutzLogo active />
        </div>
        <h1 className="text-xl sm:text-2xl font-black tracking-wide text-white mt-2">
          {title}
        </h1>
        <p className="text-xs sm:text-sm font-bold text-teal-300 mt-1.5">
          {subtitle || tr('نظام الأمن والعمليات المدرسية', 'Campus Security & Gate Operations')}
        </p>

        {/* Smooth compositor-only loading bar */}
        <div className="w-44 h-1 rounded-full bg-slate-800/90 overflow-hidden mt-6">
          <div className="schutz-splash-bar h-full w-full bg-gradient-to-r from-teal-400 via-amber-400 to-sky-400 origin-left" />
        </div>

        <p className="text-[10px] text-slate-500 mt-4">
          {tr('اضغط في أي مكان للمتابعة فوراً', 'Tap anywhere to skip')}
        </p>
      </div>
    </div>
  );
}
