import type { SfxName } from './types';

/**
 * Tiny synth for interface sounds. No audio files are loaded.
 * Each event has its own shape and volume: small actions stay quiet,
 * bigger rewards get a longer rising phrase.
 */

type Note = [freq: number, start: number, duration: number, wave?: OscillatorType, gain?: number];

const PATTERNS: Record<SfxName, Note[]> = {
  click: [[620, 0, 0.045, 'triangle', 0.028]],
  open: [[392, 0, 0.07, 'triangle', 0.035], [587.33, 0.055, 0.11, 'triangle', 0.03]],
  save: [[523.25, 0, 0.12, 'triangle', 0.045], [783.99, 0.075, 0.18, 'triangle', 0.04]],
  reward: [[587.33, 0, 0.11, 'triangle', 0.043], [739.99, 0.085, 0.13, 'triangle', 0.038], [880, 0.17, 0.2, 'triangle', 0.034]],
  download: [[440, 0, 0.08, 'sine', 0.04], [659.25, 0.06, 0.09, 'sine', 0.04], [987.77, 0.125, 0.18, 'sine', 0.035]],
  quest: [[659.25, 0, 0.1, 'triangle', 0.045], [880, 0.08, 0.11, 'triangle', 0.04], [1046.5, 0.16, 0.18, 'triangle', 0.036]],
  crate: [[196, 0, 0.2, 'triangle', 0.05], [293.66, 0.11, 0.2, 'triangle', 0.045], [392, 0.22, 0.28, 'triangle', 0.04]],
  achievement: [
    [523.25, 0, 0.16, 'triangle', 0.048], [659.25, 0.09, 0.16, 'triangle', 0.044],
    [783.99, 0.18, 0.18, 'triangle', 0.042], [1046.5, 0.27, 0.32, 'triangle', 0.04],
    [261.63, 0, 0.45, 'sine', 0.035],
  ],
  levelup: [
    [130.81, 0, 0.55, 'sine', 0.055], [392, 0, 0.28, 'triangle', 0.04],
    [523.25, 0.09, 0.2, 'triangle', 0.048], [659.25, 0.18, 0.2, 'triangle', 0.048],
    [783.99, 0.27, 0.22, 'triangle', 0.048], [1046.5, 0.37, 0.3, 'triangle', 0.046],
    [1318.51, 0.48, 0.42, 'triangle', 0.04],
  ],
  error: [[196, 0, 0.11, 'sawtooth', 0.022], [146.83, 0.1, 0.17, 'sawtooth', 0.02]],
  chest: [
    [392, 0, 0.1, 'triangle', 0.04], [523.25, 0.07, 0.1, 'triangle', 0.042],
    [659.25, 0.14, 0.12, 'triangle', 0.042], [783.99, 0.22, 0.16, 'triangle', 0.04],
    [1046.5, 0.31, 0.28, 'triangle', 0.038],
  ],
  tick: [[880, 0, 0.035, 'square', 0.012]],
  jackpot: [
    [261.63, 0, 0.5, 'sine', 0.05], [523.25, 0, 0.18, 'triangle', 0.05],
    [659.25, 0.08, 0.18, 'triangle', 0.05], [783.99, 0.16, 0.18, 'triangle', 0.05],
    [1046.5, 0.24, 0.22, 'triangle', 0.05], [1318.51, 0.32, 0.3, 'triangle', 0.048],
    [1567.98, 0.42, 0.5, 'triangle', 0.045], [2093, 0.42, 0.6, 'sine', 0.03],
  ],
};

let ctx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!ctx) ctx = new Ctor();
    return ctx;
  } catch {
    return null;
  }
}

export function playSfx(name: SfxName, enabled = true): void {
  if (!enabled) return;
  const audio = getContext();
  if (!audio) return;
  try {
    if (audio.state === 'suspended') void audio.resume();
    const notes = PATTERNS[name];
    const now = audio.currentTime + 0.012;
    for (const [freq, start, dur, wave = 'triangle', gain = 0.04] of notes) {
      const t = now + start;
      const osc = audio.createOscillator();
      const amp = audio.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, t);
      amp.gain.setValueAtTime(0.0001, t);
      amp.gain.exponentialRampToValueAtTime(gain, t + 0.012);
      amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(amp);
      amp.connect(audio.destination);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    }
  } catch {
    // Interface sounds are optional. Never block the app for them.
  }
}
