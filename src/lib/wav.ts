import type { Sound } from './types';
import { MAX_SAMPLE_SECONDS } from './game';
import { fileSlug } from './util';

export const CIRCUIT_SAMPLE_RATE = 48_000;
export const CIRCUIT_CHANNELS = 1;
export const CIRCUIT_BITS = 16;

export type WavErrorCode = 'network' | 'blocked' | 'decode' | 'empty' | 'unsupported' | 'cancelled';

export class WavError extends Error {
  code: WavErrorCode;
  constructor(code: WavErrorCode, message: string) {
    super(message);
    this.name = 'WavError';
    this.code = code;
  }
}

export function isAbortError(error: unknown): boolean {
  return Boolean(error && typeof error === 'object' && (error as { name?: string }).name === 'AbortError');
}

let decoder: AudioContext | null = null;

function getDecoder(): AudioContext {
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) throw new WavError('unsupported', 'This browser cannot decode audio. Try a current version of Chrome, Firefox, Edge or Safari.');
  if (!decoder) decoder = new Ctor();
  return decoder;
}

async function resampleTo48k(mono: Float32Array, inputRate: number): Promise<Float32Array> {
  if (inputRate === CIRCUIT_SAMPLE_RATE) return mono;
  type OfflineCtor = new (channels: number, length: number, sampleRate: number) => OfflineAudioContext;
  const Offline =
    (window.OfflineAudioContext ??
      (window as unknown as { webkitOfflineAudioContext?: OfflineCtor }).webkitOfflineAudioContext) as
      | OfflineCtor
      | undefined;
  if (!Offline) {
    throw new WavError('unsupported', 'This browser cannot resample audio to 48 kHz.');
  }
  const outLength = Math.max(1, Math.ceil((mono.length * CIRCUIT_SAMPLE_RATE) / inputRate));
  const offline = new Offline(1, outLength, CIRCUIT_SAMPLE_RATE);
  const input = offline.createBuffer(1, mono.length, inputRate);
  input.getChannelData(0).set(mono);
  const source = offline.createBufferSource();
  source.buffer = input;
  source.connect(offline.destination);
  source.start(0);
  const rendered = await offline.startRendering();
  return rendered.getChannelData(0);
}

/** Write mono floating-point samples as a 16-bit PCM WAV file. */
export function encodeMonoWav16(samples: Float32Array, sampleRate = CIRCUIT_SAMPLE_RATE): Blob {
  const dataSize = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const writeString = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };
  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate: 1 channel * 2 bytes
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);
  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

export interface ConvertedWav {
  blob: Blob;
  filename: string;
  durationSec: number;
  originalDurationSec: number;
  trimmed: boolean;
}

/**
 * Fetch a public preview, decode it, mix to mono, resample to 48 kHz,
 * trim leading/trailing silence, cap at 98.3 s and encode 16-bit PCM WAV.
 */
export async function convertSoundToWav(
  sound: Pick<Sound, 'id' | 'title' | 'url'>,
  options: { maxSeconds?: number; signal?: AbortSignal; filename?: string } = {},
): Promise<ConvertedWav> {
  const maxSeconds = options.maxSeconds ?? MAX_SAMPLE_SECONDS;
  let response: Response;
  try {
    response = await fetch(sound.url, { signal: options.signal, credentials: 'omit' });
  } catch (error) {
    if (isAbortError(error)) throw error;
    throw new WavError('blocked', 'This source would not let the browser read the audio file.');
  }
  if (!response.ok) {
    throw new WavError('network', `The audio file answered with status ${response.status}.`);
  }
  let raw: ArrayBuffer;
  try {
    raw = await response.arrayBuffer();
  } catch (error) {
    if (isAbortError(error)) throw error;
    throw new WavError('network', 'The audio download stopped before it finished.');
  }
  if (raw.byteLength === 0) throw new WavError('empty', 'The audio file was empty.');

  const ctx = getDecoder();
  let decoded: AudioBuffer;
  try {
    decoded = await ctx.decodeAudioData(raw.slice(0));
  } catch {
    throw new WavError('decode', 'This browser could not decode the preview format.');
  }

  // Mix every channel down to one mono track.
  const channels = Math.max(1, decoded.numberOfChannels);
  const mixed = new Float32Array(decoded.length);
  for (let c = 0; c < channels; c++) {
    const data = decoded.getChannelData(c);
    for (let i = 0; i < decoded.length; i++) mixed[i] += data[i];
  }
  if (channels > 1) {
    for (let i = 0; i < mixed.length; i++) mixed[i] /= channels;
  }

  let mono: Float32Array;
  try {
    mono = await resampleTo48k(mixed, decoded.sampleRate);
  } catch (error) {
    if (error instanceof WavError) throw error;
    throw new WavError('decode', 'Could not convert this preview to 48 kHz.');
  }

  const sr = CIRCUIT_SAMPLE_RATE;
  const originalDurationSec = mono.length / sr;

  // Find audible start and end. Keep a tiny pre-roll and a short natural tail.
  let first = -1;
  let last = -1;
  const threshold = 0.0035;
  for (let i = 0; i < mono.length; i++) {
    if (Math.abs(mono[i]) > threshold) {
      if (first < 0) first = i;
      last = i;
    }
  }
  if (first < 0) {
    throw new WavError('empty', 'This preview is silent, so there is nothing to export.');
  }
  let start = Math.max(0, first - Math.floor(sr * 0.012));
  let end = Math.min(mono.length, last + 1 + Math.floor(sr * 0.06));

  // Circuit Tracks: no sample can be longer than 98.3 seconds.
  const maxFrames = Math.floor(maxSeconds * sr);
  let trimmed = false;
  if (end - start > maxFrames) {
    end = start + maxFrames;
    trimmed = true;
  }
  const length = end - start;
  if (length <= 0) throw new WavError('empty', 'This preview is silent, so there is nothing to export.');

  const out = new Float32Array(length);
  out.set(mono.subarray(start, end));

  // Short fades remove clicks at the edges and make hard trims sound cleaner.
  const fadeIn = Math.min(Math.floor(sr * 0.0015), length);
  for (let i = 0; i < fadeIn; i++) out[i] *= i / fadeIn;
  const fadeOut = Math.min(Math.floor(sr * 0.008), length);
  for (let i = 0; i < fadeOut; i++) out[length - 1 - i] *= i / fadeOut;

  const blob = encodeMonoWav16(out, sr);
  const filename = options.filename ?? `${fileSlug(sound.title || 'sample', 36)}.wav`;
  return { blob, filename, durationSec: length / sr, originalDurationSec, trimmed };
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
