// Zero-dependency Web Audio API synthesizer for Payanam micro-sounds.

const MUTE_KEY = 'payanam_muted';

let audioCtx: AudioContext | null = null;
let cachedMuted: boolean | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!audioCtx) {
    try {
      audioCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isMuted(): boolean {
  if (cachedMuted !== null) return cachedMuted;
  try {
    cachedMuted = localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    cachedMuted = false;
  }
  return cachedMuted;
}

export function setMuted(muted: boolean): void {
  cachedMuted = muted;
  try {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

export function toggleMuted(): boolean {
  const next = !isMuted();
  setMuted(next);
  return next;
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType,
  gainPeak: number,
  startOffsetSec = 0,
  endFreq?: number,
): void {
  if (isMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime + startOffsetSec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  } catch {
    // ignore Web Audio errors
  }
}

/** Crisp mechanical dispatch click */
export function playDispatchSound(): void {
  playTone(520, 0.06, 'triangle', 0.07, 0, 740);
  playTone(880, 0.08, 'sine', 0.045, 0.045, 660);
}

/** Bright uplifting payout/delivery chime */
export function playPayoutSound(): void {
  playTone(587.33, 0.14, 'sine', 0.07, 0); // D5
  playTone(880.0, 0.18, 'sine', 0.075, 0.07); // A5
  playTone(1174.66, 0.28, 'triangle', 0.055, 0.14); // D6
}

/** Breakdown, SLA warning, or low cash alert */
export function playAlertSound(): void {
  playTone(320, 0.13, 'sawtooth', 0.045, 0, 220);
  playTone(250, 0.18, 'sawtooth', 0.04, 0.14, 175);
}

/** Achievement / milestone / promotion unlock fanfare */
export function playUnlockSound(): void {
  playTone(523.25, 0.12, 'triangle', 0.065, 0); // C5
  playTone(659.25, 0.12, 'triangle', 0.065, 0.08); // E5
  playTone(783.99, 0.14, 'triangle', 0.07, 0.16); // G5
  playTone(1046.5, 0.34, 'sine', 0.075, 0.24); // C6
}
