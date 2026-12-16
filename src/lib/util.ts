import type { Rarity, Sound, VibeId } from './types';

/* ------------------------------------------------------------------ */
/* Deterministic hashing                                               */
/* ------------------------------------------------------------------ */

export function hashString(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/* Rarity                                                              */
/* ------------------------------------------------------------------ */

export interface RarityMeta {
  label: string;
  xpBonus: number;
  shards: number;
  blurb: string;
}

export const RARITY_META: Record<Rarity, RarityMeta> = {
  common: { label: 'Common', xpBonus: 0, shards: 5, blurb: 'A solid find.' },
  uncommon: { label: 'Uncommon', xpBonus: 3, shards: 8, blurb: 'A little more interesting.' },
  rare: { label: 'Rare', xpBonus: 6, shards: 12, blurb: 'A sharp find.' },
  epic: { label: 'Epic', xpBonus: 10, shards: 18, blurb: 'A proper gem.' },
  legendary: { label: 'Legendary', xpBonus: 15, shards: 30, blurb: 'A one-in-fifty find.' },
};

export const RARITY_ORDER: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

export const RARITY_COLORS: Record<Rarity, string> = {
  common: '#B5BDCB',
  uncommon: '#7FE3A1',
  rare: '#6CC8FF',
  epic: '#D6A4FF',
  legendary: '#FFC857',
};

/** Rarity is a collectible style derived from the sound ID. It is not a quality score. */
export function rarityFor(id: string): Rarity {
  const roll = hashString(`rarity:${id}`) % 100;
  if (roll < 50) return 'common';
  if (roll < 78) return 'uncommon';
  if (roll < 92) return 'rare';
  if (roll < 98) return 'epic';
  return 'legendary';
}

export function rarityRank(rarity: Rarity): number {
  return RARITY_ORDER.indexOf(rarity);
}

/* ------------------------------------------------------------------ */
/* Sound families ("vibes")                                            */
/* ------------------------------------------------------------------ */

export interface VibeMeta {
  label: string;
  hex: string;
  rgb: string;
  blurb: string;
}

export const VIBES: Record<VibeId, VibeMeta> = {
  drums: { label: 'Drums', hex: '#FFAD4D', rgb: '255, 173, 77', blurb: 'Kicks, snares, hats and breaks.' },
  bass: { label: 'Bass', hex: '#FF5D73', rgb: '255, 93, 115', blurb: 'Subs, 808s and low-end weight.' },
  synth: { label: 'Synth', hex: '#C8FF3D', rgb: '200, 255, 61', blurb: 'Stabs, arps, pads and leads.' },
  keys: { label: 'Keys', hex: '#45E0C1', rgb: '69, 224, 193', blurb: 'Pianos, organs, strings and plucks.' },
  fx: { label: 'FX', hex: '#5FC8FF', rgb: '95, 200, 255', blurb: 'Risers, lasers, robot noises and game sounds.' },
  field: { label: 'Field', hex: '#9EDB8A', rgb: '158, 219, 138', blurb: 'Rain, streets, rooms and found sounds.' },
  texture: { label: 'Texture', hex: '#B793FF', rgb: '183, 147, 255', blurb: 'Vinyl dust, tape hiss and drones.' },
  voice: { label: 'Voice', hex: '#FF8DB5', rgb: '255, 141, 181', blurb: 'Chops, shouts, speech and singing.' },
  music: { label: 'Music', hex: '#F4CC58', rgb: '244, 204, 88', blurb: 'Full tracks and musical beds.' },
  other: { label: 'Odd', hex: '#D8D1C4', rgb: '216, 209, 196', blurb: 'The lovely weird stuff.' },
};

export const VIBE_ORDER: VibeId[] = [
  'drums',
  'bass',
  'synth',
  'keys',
  'fx',
  'field',
  'texture',
  'voice',
  'music',
  'other',
];

const VIBE_RULES: { vibe: VibeId; words: string[] }[] = [
  {
    vibe: 'drums',
    words: [
      'drum', 'kick', 'snare', 'hihat', 'hi-hat', 'hat', 'clap', 'percussion', 'cymbal', 'tom',
      'rim', 'shaker', 'clave', 'cowbell', 'bongo', 'conga', 'tabla', 'breakbeat', 'break', 'beat',
      'boom', 'bap', 'fill', 'roll',
    ],
  },
  { vibe: 'bass', words: ['bass', '808', 'sub', 'wobble', 'reese', 'acid'] },
  {
    vibe: 'voice',
    words: [
      'vocal', 'voice', 'vox', 'speech', 'choir', 'chant', 'laugh', 'scream', 'whisper', 'sing',
      'spoken', 'pronunciation', 'll-q', 'word', 'talk', 'shout', 'grunt', 'sigh',
    ],
  },
  {
    vibe: 'fx',
    words: [
      'laser', 'riser', 'impact', 'whoosh', 'swoosh', 'robot', 'alarm', 'coin', 'arcade', 'game',
      'glitch', 'explosion', 'zap', 'sweep', 'siren', 'sonar', 'sci-fi', 'scifi', 'ufo', 'beep',
      'button', 'powerup', 'power-up', 'teleport', 'magic', 'spell', 'bomb', 'gun', 'shot',
      'sonic', 'digital', 'modem', 'glitch', 'warning', 'level up', 'levelup', 'pickup', 'jump',
    ],
  },
  {
    vibe: 'synth',
    words: [
      'synth', 'arp', 'arpeggio', 'stab', 'lead', 'pluck', 'pad', 'chord', 'sequence', 'bleep',
      'saw', 'square wave', 'moog', 'analog', 'analogue', 'wobble', 'trance',
    ],
  },
  {
    vibe: 'keys',
    words: [
      'piano', 'key', 'keys', 'organ', 'rhodes', 'guitar', 'harp', 'bell', 'kalimba', 'marimba',
      'ukulele', 'string', 'violin', 'cello', 'flute', 'brass', 'trumpet', 'sax', 'horn', 'pluck',
      'mallet', 'vibraphone', 'xylophone',
    ],
  },
  {
    vibe: 'texture',
    words: [
      'crackle', 'vinyl', 'tape', 'noise', 'hiss', 'drone', 'texture', 'hum', 'static', 'dust',
      'fuzz', 'grain', 'lofi', 'lo-fi', 'room tone',
    ],
  },
  {
    vibe: 'field',
    words: [
      'rain', 'thunder', 'wind', 'water', 'bird', 'forest', 'footstep', 'footsteps', 'step', 'street',
      'city', 'room', 'car', 'door', 'crowd', 'ocean', 'river', 'field', 'ambience', 'ambiance',
      'nature', 'cafe', 'market', 'station', 'train', 'bike', 'clock', 'wood', 'fire', 'storm',
      'wave', 'beach', 'night', 'crickets', 'walk', 'record',
    ],
  },
  {
    vibe: 'music',
    words: ['song', 'music', 'instrumental', 'band', 'album', 'remix', 'soundtrack', 'theme', 'concert', 'jazz', 'funk', 'rock', 'pop'],
  },
];

export function vibeFor(
  sound: Pick<Sound, 'title' | 'tags' | 'genres' | 'category' | 'source'>,
): VibeId {
  const text = `${sound.title} ${(sound.tags || []).join(' ')} ${(sound.genres || []).join(' ')}`.toLowerCase();
  for (const rule of VIBE_RULES) {
    if (rule.words.some((word) => text.includes(word))) return rule.vibe;
  }
  if (sound.source === 'jamendo' || sound.category === 'music') return 'music';
  return 'other';
}

/* ------------------------------------------------------------------ */
/* Dates                                                               */
/* ------------------------------------------------------------------ */

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** Local calendar day, e.g. 2026-12-16. */
export function dayKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function shiftDayKey(key: string, delta: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, (d || 1) + delta, 12, 0, 0, 0);
  return dayKey(date);
}

export function isPreviousDay(previous: string | null, today: string): boolean {
  return previous === shiftDayKey(today, -1);
}

export function msUntilNextMidnight(now: Date = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  return Math.max(0, next.getTime() - now.getTime());
}

export function formatCountdown(ms: number): string {
  const totalMinutes = Math.max(0, Math.ceil(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${Math.max(1, minutes)}m`;
}

export function formatDate(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(timestamp));
  } catch {
    return '';
  }
}

/* ------------------------------------------------------------------ */
/* Text and number formatting                                          */
/* ------------------------------------------------------------------ */

export function decodeEntities(input: string): string {
  if (typeof document === 'undefined') return input;
  const area = document.createElement('textarea');
  area.innerHTML = input;
  return area.value;
}

export function cleanTitle(raw: string | null | undefined): string {
  let text = decodeEntities(String(raw ?? '')).replace(/\s+/g, ' ').trim();
  text = text.replace(/\.(wav|wave|mp3|ogg|oga|flac|aif|aiff|m4a|opus|mid|midi)\s*$/i, '').trim();
  return text || 'Untitled sound';
}

export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '—';
  const total = ms / 1000;
  if (total < 10) return `${total.toFixed(1)}s`;
  const minutes = Math.floor(total / 60);
  const seconds = Math.floor(total % 60);
  return `${minutes}:${pad2(seconds)}`;
}

export function formatPlayerTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const whole = Math.floor(seconds);
  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = whole % 60;
  if (h > 0) return `${h}:${pad2(m)}:${pad2(s)}`;
  return `${m}:${pad2(s)}`;
}

export function formatSeconds(seconds: number): string {
  if (!Number.isFinite(seconds)) return '0.0s';
  return `${seconds.toFixed(1)}s`;
}

export function formatCompactNumber(value: number): string {
  return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

export function licenseLabel(license: string, version?: string | null): string {
  const names: Record<string, string> = {
    cc0: 'CC0',
    pdm: 'Public Domain',
    by: 'CC BY',
    'by-sa': 'CC BY-SA',
    'by-nc': 'CC BY-NC',
    'by-nd': 'CC BY-ND',
    'by-nc-sa': 'CC BY-NC-SA',
    'by-nc-nd': 'CC BY-NC-ND',
    'sampling+': 'Sampling+',
    'nc-sampling+': 'NC Sampling+',
  };
  const base = names[license] ?? (license ? license.toUpperCase() : 'Open licence');
  return version ? `${base} ${version}` : base;
}

export function sourceLabel(source: string): string {
  switch (source) {
    case 'freesound':
      return 'Freesound';
    case 'wikimedia_audio':
      return 'Wikimedia';
    case 'jamendo':
      return 'Jamendo';
    default:
      return source ? source.replace(/_/g, ' ') : 'Open audio';
  }
}

const WAV_SOURCES = new Set(['freesound', 'wikimedia_audio']);
const UNSUPPORTED_TYPES = new Set(['mid', 'midi', 'x-midi']);
const SUPPORTED_TYPES = new Set([
  'mp3', 'mp32', 'wav', 'wave', 'ogg', 'oga', 'ogx', 'opus', 'flac', 'm4a', 'mp4', 'aac',
  'webm', 'aiff', 'aif', 'mpeg', 'x-wav',
]);

/** True when the browser can fetch this file and turn it into a Circuit-ready WAV. */
export function canExportWav(sound: Pick<Sound, 'source' | 'url' | 'filetype'>): boolean {
  if (!WAV_SOURCES.has(sound.source)) return false;
  const type = (sound.filetype || '').toLowerCase();
  if (UNSUPPORTED_TYPES.has(type)) return false;
  let ext = '';
  try {
    const path = new URL(sound.url).pathname.toLowerCase();
    ext = path.split('.').pop() || '';
  } catch {
    ext = (sound.url.split('?')[0].split('.').pop() || '').toLowerCase();
  }
  if (UNSUPPORTED_TYPES.has(ext)) return false;
  return SUPPORTED_TYPES.has(type) || SUPPORTED_TYPES.has(ext);
}

export function slugify(text: string, maxLength = 44): string {
  const slug = text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength)
    .replace(/-+$/g, '');
  return slug || 'sound';
}

export function fileSlug(text: string, maxLength = 36): string {
  return slugify(text, maxLength).replace(/-/g, '_');
}

export function initials(username: string): string {
  const cleaned = username.replace(/[^a-zA-Z0-9]/g, '');
  return (cleaned.slice(0, 2) || 'CC').toUpperCase();
}

const AVATAR_GRADIENTS = [
  ['#C8FF3D', '#5FC8FF'],
  ['#FF8A4C', '#FF5D73'],
  ['#B793FF', '#5FC8FF'],
  ['#FFD166', '#FF8DB5'],
  ['#45E0C1', '#C8FF3D'],
  ['#FF8DB5', '#B793FF'],
];

export function avatarGradient(username: string): [string, string] {
  const pair = AVATAR_GRADIENTS[hashString(username.toLowerCase()) % AVATAR_GRADIENTS.length];
  return [pair[0], pair[1]];
}

/* ------------------------------------------------------------------ */
/* Levels                                                              */
/* ------------------------------------------------------------------ */

export const LEVEL_UP_SHARDS = 20;

export const LEVEL_TITLES: { level: number; title: string }[] = [
  { level: 1, title: 'Bedroom Digger' },
  { level: 3, title: 'Crate Rookie' },
  { level: 5, title: 'Loop Hunter' },
  { level: 7, title: 'Sample Surgeon' },
  { level: 10, title: 'Groove Architect' },
  { level: 14, title: 'Crate Oracle' },
  { level: 20, title: 'Circuit Legend' },
];

/** XP needed to move from `level` to `level + 1`. */
export function xpToNext(level: number): number {
  return 80 + (level - 1) * 40;
}

export function titleForLevel(level: number): string {
  let title = LEVEL_TITLES[0].title;
  for (const item of LEVEL_TITLES) {
    if (level >= item.level) title = item.title;
  }
  return title;
}

export interface LevelInfo {
  level: number;
  title: string;
  currentXp: number;
  neededXp: number;
  progress: number;
  nextTitle: string | null;
  nextTitleAt: number | null;
}

export function levelInfo(totalXp: number): LevelInfo {
  let xp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  let guard = 0;
  while (level < 200 && guard < 1000) {
    const need = xpToNext(level);
    if (xp < need) break;
    xp -= need;
    level += 1;
    guard += 1;
  }
  const needed = xpToNext(level);
  const title = titleForLevel(level);
  const next = LEVEL_TITLES.find((item) => item.level > level) ?? null;
  return {
    level,
    title,
    currentXp: xp,
    neededXp: needed,
    progress: Math.min(1, Math.max(0, xp / needed)),
    nextTitle: next?.title ?? null,
    nextTitleAt: next?.level ?? null,
  };
}
