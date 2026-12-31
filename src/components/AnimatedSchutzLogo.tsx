import { SchutzLogo } from './SchutzLogo';

interface AnimatedSchutzLogoProps {
  /** Speeds up the security rings while signing in */
  active?: boolean;
}

export function AnimatedSchutzLogo({ active = false }: AnimatedSchutzLogoProps) {
  return (
    <div
      className="relative w-32 h-32 mx-auto mb-3 flex items-center justify-center select-none"
      aria-label="شعار مدرسة شودس الأمريكية"
    >
      {/* Expanding radar pulse waves behind the emblem */}
      <span
        aria-hidden="true"
        className="schutz-pulse-ring absolute inset-2 rounded-full border border-teal-400/45 pointer-events-none"
      />
      <span
        aria-hidden="true"
        className="schutz-pulse-ring schutz-pulse-ring-delay absolute inset-2 rounded-full border border-amber-400/35 pointer-events-none"
      />

      {/* Soft ambient halo */}
      <div
        aria-hidden="true"
        className={`schutz-halo absolute inset-3 rounded-full blur-xl pointer-events-none transition-opacity duration-300 ${
          active
            ? 'bg-gradient-to-tr from-teal-400/45 via-sky-400/30 to-amber-400/40 opacity-100'
            : 'bg-gradient-to-tr from-teal-400/25 via-sky-400/20 to-amber-400/25 opacity-80'
        }`}
      />

      {/* Outer clockwise segmented security ring */}
      <svg
        aria-hidden="true"
        viewBox="0 0 128 128"
        className={`absolute inset-0 w-full h-full pointer-events-none ${
          active ? 'schutz-orbit-cw-fast' : 'schutz-orbit-cw'
        }`}
      >
        <defs>
          <linearGradient id="schutzRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.95" />
            <stop offset="50%" stopColor="#d4af37" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.85" />
          </linearGradient>
        </defs>
        <circle
          cx="64"
          cy="64"
          r="60"
          fill="none"
          stroke="url(#schutzRingGrad)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray="62 24 22 24 62 24"
        />
        {/* Cardinal precision markers */}
        <circle cx="64" cy="4" r="3" fill="#d4af37" />
        <circle cx="64" cy="124" r="3" fill="#2dd4bf" />
      </svg>

      {/* Inner counter-rotating dashed reticle ring */}
      <svg
        aria-hidden="true"
        viewBox="0 0 128 128"
        className={`absolute inset-1.5 w-[calc(100%-0.75rem)] h-[calc(100%-0.75rem)] pointer-events-none ${
          active ? 'schutz-orbit-ccw-fast' : 'schutz-orbit-ccw'
        }`}
      >
        <circle
          cx="64"
          cy="64"
          r="56"
          fill="none"
          stroke="rgba(148, 163, 184, 0.35)"
          strokeWidth="1.25"
          strokeDasharray="4 8"
        />
        <path
          d="M 24 24 A 56 56 0 0 1 52 9.5"
          fill="none"
          stroke="#2dd4bf"
          strokeWidth="2"
          strokeLinecap="round"
          strokeOpacity="0.85"
        />
        <path
          d="M 104 104 A 56 56 0 0 1 76 118.5"
          fill="none"
          stroke="#d4af37"
          strokeWidth="2"
          strokeLinecap="round"
          strokeOpacity="0.85"
        />
      </svg>

      {/* Core emblem card with gentle float and periodic glass sheen */}
      <div className="schutz-logo-enter relative w-[86px] h-[86px] rounded-2xl bg-white border border-sky-300/60 shadow-[0_12px_32px_rgba(0,0,0,0.45)] flex items-center justify-center p-1.5 overflow-hidden">
        <div className="schutz-emblem-float w-full h-full flex items-center justify-center">
          <SchutzLogo />
        </div>
        <span
          aria-hidden="true"
          className="schutz-sheen pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/75 to-transparent"
        />
      </div>
    </div>
  );
}
