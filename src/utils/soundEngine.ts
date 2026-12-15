/**
 * Lightweight, strictly opt-in (muted by default) monochrome Web Audio synthesizer.
 * Zero external audio assets; safely no-ops in non-browser or restricted contexts.
 */

type SoundListener = (enabled: boolean) => void;

let soundEnabled = false;
let sharedCtx: AudioContext | null = null;
const listeners = new Set<SoundListener>();

function getAudioContext(): AudioContext | null {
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

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

export function setSoundEnabled(next: boolean): void {
  if (soundEnabled === next) return;
  soundEnabled = next;
  if (next) {
    // Initialize/resume synchronously inside user interaction and emit a subtle confirmation tick
    const ctx = getAudioContext();
    if (ctx) playTone(ctx, 760, 960, 0.045, 0.035, 'sine');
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
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 940, 620, 0.025, 0.026, 'triangle');
}

export function playSuccessChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 620, 880, 0.06, 0.03, 'sine');
  window.setTimeout(() => {
    const active = getAudioContext();
    if (active) playTone(active, 880, 1180, 0.08, 0.024, 'sine');
  }, 55);
}

export function playSonarPing(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 210, 96, 0.24, 0.042, 'sine');
}

export function playPaletteToggle(opening: boolean): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (opening) {
    playTone(ctx, 480, 820, 0.055, 0.028, 'sine');
  } else {
    playTone(ctx, 720, 420, 0.045, 0.024, 'sine');
  }
}
