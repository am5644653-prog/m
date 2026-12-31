const SOUND_PREF_KEY = 'schutz_alert_sound_enabled';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function getAlertSoundEnabled(): boolean {
  try {
    const raw = localStorage.getItem(SOUND_PREF_KEY);
    if (raw === null) return true;
    return raw === '1';
  } catch {
    return true;
  }
}

export function setAlertSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_PREF_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  gainPeak: number,
  type: OscillatorType = 'sine',
): void {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.03);
}

/** Urgent 3-pulse alert tone for active SOS emergency signals. */
export function playSosAlertSound(): void {
  if (!getAlertSoundEnabled()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    playTone(ctx, 880, 0, 0.22, 0.24, 'triangle');
    playTone(ctx, 660, 0.24, 0.22, 0.22, 'triangle');
    playTone(ctx, 880, 0.5, 0.22, 0.24, 'triangle');
    playTone(ctx, 660, 0.74, 0.22, 0.22, 'triangle');
    playTone(ctx, 1046, 1.0, 0.32, 0.26, 'triangle');
  } catch {
    // browser autoplay policy may block until user interaction
  }
}

/** Distinct double-chime for high/critical incidents or overdue alerts. */
export function playWarningChime(): void {
  if (!getAlertSoundEnabled()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    playTone(ctx, 587, 0, 0.18, 0.16, 'sine');
    playTone(ctx, 880, 0.22, 0.26, 0.18, 'sine');
  } catch {
    // ignore autoplay errors
  }
}

/** Quick confirmation chime when user enables alert sounds. */
export function playSoundTestChime(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    playTone(ctx, 523.25, 0, 0.12, 0.14, 'sine');
    playTone(ctx, 783.99, 0.14, 0.2, 0.16, 'sine');
  } catch {
    // ignore autoplay errors
  }
}
