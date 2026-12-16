import type { CrateKind, LengthFilter, SearchFilters, Sound, SoundAltFile, SourceFilter, UserProfile } from './types';
import { canExportWav, cleanTitle, mulberry32, hashString, rarityFor, rarityRank, slugify } from './util';
import { MAX_SAMPLE_SECONDS, crateFitError } from './game';

export const API_BASE = 'https://api.openverse.org/v1/audio/';
export const PAGE_SIZE = 20;

/** Audio count measured from https://api.openverse.org/v1/audio/stats/ (December 2026). */
export const LIBRARY_TOTAL = 5_261_789;
export const LIBRARY_LABEL = '5.2M+';

export const SOURCE_OPTIONS: { value: SourceFilter; label: string }[] = [
  { value: 'freesound', label: 'Freesound (samples)' },
  { value: 'all', label: 'All 3 sources' },
  { value: 'wikimedia_audio', label: 'Wikimedia Commons' },
  { value: 'jamendo', label: 'Jamendo (music only)' },
];

export const LENGTH_OPTIONS: { value: LengthFilter; label: string }[] = [
  { value: 'any', label: 'Any length' },
  { value: 'shortest', label: 'Under 30 sec' },
  { value: 'short', label: '30 sec – 2 min' },
  { value: 'medium', label: '2 – 10 min' },
  { value: 'long', label: 'Over 10 min' },
];

export class SearchError extends Error {
  code: 'network' | 'rate' | 'server' | 'parse' | 'empty';
  constructor(code: SearchError['code'], message: string) {
    super(message);
    this.name = 'SearchError';
    this.code = code;
  }
}

export function isAbortError(error: unknown): boolean {
  return Boolean(error && typeof error === 'object' && (error as { name?: string }).name === 'AbortError');
}

export function messageForError(error: unknown): string {
  if (error instanceof SearchError) return error.message;
  return 'The sound library did not answer. Check your connection and try again.';
}

export interface SearchResponse {
  sounds: Sound[];
  totalCount: number;
  pageCount: number;
  page: number;
  pageSize: number;
}

interface RawAudio {
  id?: string;
  title?: string | null;
  url?: string | null;
  creator?: string | null;
  creator_url?: string | null;
  license?: string | null;
  license_version?: string | null;
  license_url?: string | null;
  source?: string | null;
  provider?: string | null;
  category?: string | null;
  genres?: string[] | null;
  duration?: number | null;
  filetype?: string | null;
  filesize?: number | null;
  thumbnail?: string | null;
  foreign_landing_url?: string | null;
  attribution?: string | null;
  tags?: ({ name?: string | null } | string)[] | null;
  alt_files?: SoundAltFile[] | null;
  mature?: boolean | null;
}

const BAD_EXTENSIONS = new Set(['mid', 'midi']);

function extensionOf(url: string): string {
  try {
    const path = new URL(url).pathname.toLowerCase();
    return path.includes('.') ? (path.split('.').pop() ?? '') : '';
  } catch {
    const clean = url.split('?')[0].split('#')[0];
    return clean.includes('.') ? (clean.split('.').pop() ?? '').toLowerCase() : '';
  }
}

/** Turn one Openverse audio record into the shape used by Circuit Crate. */
export function normalizeSound(raw: RawAudio): Sound | null {
  if (!raw || !raw.id || !raw.url) return null;
  if (raw.mature === true) return null;
  const type = (raw.filetype || '').toLowerCase();
  const ext = extensionOf(raw.url);
  if (BAD_EXTENSIONS.has(type) || BAD_EXTENSIONS.has(ext)) return null;

  const rawTitle = String(raw.title ?? '').trim();
  const title = cleanTitle(rawTitle);
  const durationMs = Number.isFinite(Number(raw.duration)) ? Math.max(0, Number(raw.duration)) : 0;
  const rawTags = Array.isArray(raw.tags) ? raw.tags : [];
  const tags: string[] = [];
  for (const tag of rawTags) {
    const name = typeof tag === 'string' ? tag : tag?.name;
    if (typeof name === 'string' && name.trim()) {
      const lower = name.trim().toLowerCase();
      if (!tags.includes(lower)) tags.push(lower);
    }
  }
  const creator = raw.creator?.trim() || 'Unknown creator';
  const attribution =
    raw.attribution && raw.attribution.trim()
      ? raw.attribution.trim()
      : rawTitle
        ? `"${rawTitle}" by ${creator} is licensed under ${raw.license ?? 'an open licence'}.`
        : null;

  return {
    id: String(raw.id),
    title,
    url: raw.url,
    creator,
    creatorUrl: raw.creator_url ?? null,
    license: raw.license || 'unknown',
    licenseVersion: raw.license_version ?? null,
    licenseUrl: raw.license_url ?? null,
    source: raw.source || raw.provider || 'openverse',
    provider: raw.provider ?? null,
    category: raw.category ?? null,
    genres: Array.isArray(raw.genres) ? raw.genres : null,
    durationMs,
    durationSec: durationMs / 1000,
    filetype: raw.filetype ?? null,
    filesize: raw.filesize ?? null,
    thumbnail: raw.thumbnail ?? null,
    landingUrl: raw.foreign_landing_url ?? null,
    attribution,
    tags: tags.slice(0, 14),
    altFiles: Array.isArray(raw.alt_files)
      ? raw.alt_files.filter((file) => file && typeof file.url === 'string')
      : [],
  };
}

export function buildSearchUrl(filters: SearchFilters, page: number): string {
  const params = new URLSearchParams();
  const query = filters.query.trim().slice(0, 180) || 'sample';
  params.set('q', query);
  params.set('page_size', String(PAGE_SIZE));
  params.set('page', String(Math.max(1, Math.floor(page))));
  params.set('filter_dead', 'true');
  if (filters.source !== 'all') params.set('source', filters.source);
  if (filters.length !== 'any') params.set('length', filters.length);
  // Openverse treats multiple license_type values as AND: commercial use AND remixing allowed.
  if (filters.commercial) params.set('license_type', 'commercial,modification');
  return `${API_BASE}?${params.toString()}`;
}

/** Live search against Openverse. Uses no API key. */
export async function searchSounds(filters: SearchFilters, page = 1, signal?: AbortSignal): Promise<SearchResponse> {
  const url = buildSearchUrl(filters, page);
  let response: Response;
  try {
    response = await fetch(url, { signal, headers: { Accept: 'application/json' }, credentials: 'omit' });
  } catch (error) {
    if (isAbortError(error)) throw error;
    throw new SearchError('network', 'Can’t reach the sound library. Check your internet connection and try again.');
  }
  if (response.status === 429) {
    throw new SearchError('rate', 'The sound library is getting a lot of requests right now. Wait a minute, then try again.');
  }
  if (!response.ok) {
    throw new SearchError('server', 'The sound library had a hiccup. Try again in a moment.');
  }
  let data: { results?: RawAudio[]; result_count?: number; page_count?: number; page?: number; page_size?: number };
  try {
    data = (await response.json()) as typeof data;
  } catch {
    throw new SearchError('parse', 'The sound library sent an answer we could not read. Try again.');
  }
  const rawResults = Array.isArray(data.results) ? data.results : [];
  const sounds: Sound[] = [];
  for (const raw of rawResults) {
    const sound = normalizeSound(raw);
    if (sound) sounds.push(sound);
  }
  const totalCount = Math.max(sounds.length, Number.isFinite(Number(data.result_count)) ? Number(data.result_count) : sounds.length);
  const pageCount = Math.max(1, Number.isFinite(Number(data.page_count)) ? Number(data.page_count) : 1);
  return {
    sounds,
    totalCount,
    pageCount,
    page: Math.max(1, Number(data.page ?? page)),
    pageSize: Number(data.page_size) || PAGE_SIZE,
  };
}

/* ------------------------------------------------------------------ */
/* Mystery Crate                                                       */
/* ------------------------------------------------------------------ */

export interface MysteryTheme {
  label: string;
  query: string;
}

export const MYSTERY_THEMES: MysteryTheme[] = [
  { label: 'Sub sonar ping', query: 'sonar' },
  { label: 'Arcade cabinet', query: 'arcade game' },
  { label: 'Rainy window', query: 'rain loop' },
  { label: 'Friendly robot', query: 'robot voice' },
  { label: 'Jungle break', query: 'drum break' },
  { label: 'Tape stop', query: 'tape stop' },
  { label: 'Cosmic riser', query: 'riser' },
  { label: 'Vinyl dust', query: 'vinyl crackle' },
  { label: 'Laser tag', query: 'laser' },
  { label: 'Space pad', query: 'space pad' },
  { label: 'Vocal glitch', query: 'vocal chop' },
  { label: 'Acid line', query: 'acid synth' },
  { label: 'Coin rush', query: 'coin pickup' },
  { label: 'Old modem', query: 'modem' },
  { label: 'Glass break', query: 'glass break' },
  { label: 'Thunder roll', query: 'thunder' },
  { label: 'Sub drop', query: 'sub bass' },
  { label: 'Dusty loop', query: 'drum loop' },
  { label: 'Odd little robot', query: 'robot' },
  { label: 'Game over', query: 'game over' },
];

export interface MysteryPick {
  sound: Sound;
  theme: MysteryTheme;
}

/**
 * Pick a real Freesound result for a crate. Daily crates are deterministic for
 * the day and user. Extra crates are random. Rare crates only accept sounds
 * whose collectible rarity is Rare, Epic or Legendary.
 */
export async function fetchMysterySound(
  profile: UserProfile,
  kind: CrateKind,
  day: string,
  signal?: AbortSignal,
): Promise<MysteryPick> {
  const count = MYSTERY_THEMES.length;
  const indices = Array.from({ length: count }, (_, i) => i);
  let baseSeed: number;

  if (kind === 'daily') {
    baseSeed = hashString(`crate:${day}:${profile.username.toLowerCase()}`);
    const start = baseSeed % count;
    const step = 1 + ((baseSeed >>> 9) % (count - 1));
    const ordered: number[] = [];
    for (let i = 0; i < count; i++) ordered.push((start + i * step) % count);
    indices.splice(0, indices.length, ...ordered);
  } else {
    baseSeed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
    const rng = mulberry32(baseSeed);
    for (let i = count - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
  }

  const rareOnly = kind === 'rare';
  const attempts = Math.min(rareOnly ? 7 : 3, count);
  for (let attempt = 0; attempt < attempts; attempt++) {
    const theme = MYSTERY_THEMES[indices[attempt]];
    const page = 1 + ((baseSeed + attempt * 7) % 3);
    let response: SearchResponse;
    try {
      response = await searchSounds({ query: theme.query, source: 'freesound', length: 'any', commercial: true }, page, signal);
    } catch (error) {
      if (isAbortError(error)) throw error;
      continue;
    }
    let pool = response.sounds.filter(
      (sound) => canExportWav(sound) && sound.durationSec > 0 && sound.durationSec <= MAX_SAMPLE_SECONDS + 0.25,
    );
    if (rareOnly) {
      pool = pool.filter((sound) => rarityRank(rarityFor(sound.id)) >= 2);
      if (pool.length === 0) continue;
    }
    const unseen = pool.filter((sound) => !profile.openedCrateIds.includes(sound.id));
    if (unseen.length > 0) pool = unseen;
    const fitting = pool.filter((sound) => !crateFitError(profile, sound));
    if (fitting.length > 0) pool = fitting;
    if (pool.length === 0) continue;

    const rng = mulberry32((baseSeed + attempt * 104729 + profile.stats.cratesOpened * 17) >>> 0);
    const pick = pool[Math.floor(rng() * pool.length)];
    return { sound: pick, theme };
  }
  throw new SearchError(
    'empty',
    rareOnly
      ? 'The Rare Crate came back empty. Try again in a moment.'
      : 'The crates came back empty. Try opening one again in a moment.',
  );
}

export function packFileBase(packName: string): string {
  return slugify(packName, 40) || 'circuit-crate-pack';
}
