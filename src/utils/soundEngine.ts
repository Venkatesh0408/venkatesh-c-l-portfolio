/**
 * Lightweight monochrome Web Audio synthesizer — active by default on every visit
 * and automatically unlocked on first user gesture.
 */

type SoundListener = (enabled: boolean) => void;

let soundEnabled = true;
let sharedCtx: AudioContext | null = null;
let unlockAttached = false;
const listeners = new Set<SoundListener>();

function ensureUnlockedAudioContext(): AudioContext | null {
  if (!soundEnabled || typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  try {
    if (!sharedCtx) {
      sharedCtx = new AudioCtx();
    }
    if (sharedCtx.state === 'suspended') {
      void sharedCtx.resume();
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

export function attachAutoAudioUnlock(): () => void {
  if (typeof window === 'undefined') return () => {};
  const unlock = () => {
    ensureUnlockedAudioContext();
  };
  if (!unlockAttached) {
    unlockAttached = true;
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
  }
  return () => {
    if (!unlockAttached) return;
    unlockAttached = false;
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
    window.removeEventListener('touchstart', unlock);
  };
}

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

export function setSoundEnabled(next: boolean): void {
  soundEnabled = next;
  if (next) {
    const ctx = ensureUnlockedAudioContext();
    if (ctx) playTone(ctx, 760, 960, 0.045, 0.032, 'sine');
  }
  listeners.forEach((cb) => cb(soundEnabled));
}

export function toggleSoundEnabled(): boolean {
  setSoundEnabled(!soundEnabled);
  return soundEnabled;
}

export function subscribeSoundState(cb: SoundListener): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function playTone(
  ctx: AudioContext,
  startFreq: number,
  endFreq: number,
  durationSec: number,
  peakGain: number,
  type: OscillatorType
): void {
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.01);
  } catch {
    // Ignore transient Web Audio scheduling failures
  }
}

export function playUiTick(): void {
  const ctx = ensureUnlockedAudioContext();
  if (!ctx) return;
  playTone(ctx, 920, 640, 0.025, 0.024, 'triangle');
}

export function playSuccessChime(): void {
  const ctx = ensureUnlockedAudioContext();
  if (!ctx) return;
  playTone(ctx, 620, 880, 0.06, 0.028, 'sine');
  window.setTimeout(() => {
    const active = ensureUnlockedAudioContext();
    if (active) playTone(active, 880, 1180, 0.08, 0.022, 'sine');
  }, 55);
}

export function playSonarPing(): void {
  const ctx = ensureUnlockedAudioContext();
  if (!ctx) return;
  playTone(ctx, 260, 130, 0.16, 0.032, 'sine');
}
