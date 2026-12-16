import type {
  CrateItem,
  DailyQuestState,
  DailyState,
  Rarity,
  SealedOrder,
  SfxName,
  Sound,
  UserProfile,
  VibeId,
} from './types';
import {
  LEVEL_UP_SHARDS,
  RARITY_META,
  canExportWav,
  dayKey,
  hashString,
  levelInfo,
  rarityFor,
  rarityRank,
  shiftDayKey,
  slugify,
  titleForLevel,
  vibeFor,
} from './util';

/* ------------------------------------------------------------------ */
/* Limits and constants                                                */
/* ------------------------------------------------------------------ */

export const MAX_CRATE_SLOTS = 64;
export const MAX_PACK_SECONDS = 196.6;
export const MAX_SAMPLE_SECONDS = 98.3;
export const PAID_CRATE_COST = 25;
export const DAILY_SWEEP_XP = 15;
export const DAILY_SWEEP_SHARDS = 20;

/** Auditions: the daily listening budget. Each new sound costs one. */
export const AUDITION_BASE = 20;
export const AUDITION_LEVEL_BONUS_MAX = 15;
export const AUDITION_REFILL_COST = 15;
export const AUDITION_REFILL_AMOUNT = 5;

export const XP_PREVIEW = 5;
export const XP_SAVE_BASE = 12;
export const XP_DOWNLOAD = 8;
export const XP_CRATE = 12;
export const XP_EXPORT_BASE = 5;
export const XP_EXPORT_FIRST = 20;
export const SHARDS_EXPORT_FIRST = 15;

/* ------------------------------------------------------------------ */
/* Quests                                                              */
/* ------------------------------------------------------------------ */

export type QuestIcon = 'ear' | 'clock' | 'package' | 'download' | 'gift' | 'sparkles';
export type QuestMetric = 'audition' | 'listen' | 'save' | 'download' | 'mystery';

export interface QuestDef {
  id: string;
  title: string;
  description: string;
  icon: QuestIcon;
  target: number;
  xp: number;
  shards: number;
  metric: QuestMetric;
}

export const QUEST_DEFS: Record<string, QuestDef> = {
  preview3: {
    id: 'preview3', title: 'Ear opener', description: 'Audition 3 new sounds.', icon: 'ear',
    target: 3, xp: 10, shards: 10, metric: 'audition',
  },
  preview4: {
    id: 'preview4', title: 'Curious ears', description: 'Audition 4 new sounds.', icon: 'ear',
    target: 4, xp: 12, shards: 10, metric: 'audition',
  },
  preview5: {
    id: 'preview5', title: 'Five-a-day', description: 'Audition 5 new sounds.', icon: 'ear',
    target: 5, xp: 15, shards: 12, metric: 'audition',
  },
  listen30: {
    id: 'listen30', title: 'Deep listen', description: 'Play 30 seconds of previews.', icon: 'clock',
    target: 30, xp: 10, shards: 10, metric: 'listen',
  },
  listen45: {
    id: 'listen45', title: 'Long lunch', description: 'Play 45 seconds of previews.', icon: 'clock',
    target: 45, xp: 12, shards: 12, metric: 'listen',
  },
  save1: {
    id: 'save1', title: 'One for the crate', description: 'Save 1 new sound to your crate.', icon: 'package',
    target: 1, xp: 8, shards: 8, metric: 'save',
  },
  save2: {
    id: 'save2', title: 'Shelf filler', description: 'Save 2 new sounds to your crate.', icon: 'package',
    target: 2, xp: 15, shards: 15, metric: 'save',
  },
  save3: {
    id: 'save3', title: "Three's a charm", description: 'Save 3 new sounds to your crate.', icon: 'package',
    target: 3, xp: 20, shards: 18, metric: 'save',
  },
  download1: {
    id: 'download1', title: 'WAV ready', description: 'Download 1 sample as a Circuit-ready WAV.', icon: 'download',
    target: 1, xp: 20, shards: 15, metric: 'download',
  },
  mystery: {
    id: 'mystery', title: 'Crate luck', description: 'Open a Mystery Crate.', icon: 'gift',
    target: 1, xp: 10, shards: 15, metric: 'mystery',
  },
};

/** Three quests per local day. The mix always covers listening, collecting and a wildcard. */
export function questsForDay(day: string): QuestDef[] {
  const seed = hashString(`quests:${day}`);
  const a = ['preview3', 'preview5', 'listen30'][seed % 3];
  const b = ['save2', 'save3', 'download1'][(seed >>> 3) % 3];
  const c = ['mystery', 'listen45', 'preview4', 'save1'][(seed >>> 6) % 4];
  return [QUEST_DEFS[a], QUEST_DEFS[b], QUEST_DEFS[c]];
}

export function questValue(profile: UserProfile, def: QuestDef): number {
  switch (def.metric) {
    case 'audition':
      return profile.daily.auditionsUsed;
    case 'listen':
      return Math.floor(profile.daily.listenSeconds);
    case 'save':
      return profile.daily.saved;
    case 'download':
      return profile.daily.downloadedIds.length;
    case 'mystery':
      return profile.daily.crateOpened ? 1 : 0;
    default:
      return 0;
  }
}

export function questProgress(profile: UserProfile, def: QuestDef): { value: number; target: number; complete: boolean; ratio: number } {
  const value = Math.min(questValue(profile, def), def.target);
  return { value, target: def.target, complete: value >= def.target, ratio: Math.min(1, value / def.target) };
}

/* ------------------------------------------------------------------ */
/* Achievements                                                        */
/* ------------------------------------------------------------------ */

export type AchievementIcon =
  | 'package' | 'library' | 'crown' | 'rocket' | 'gem' | 'headphones' | 'waves'
  | 'download' | 'flame' | 'calendar' | 'layers' | 'trophy' | 'sparkles' | 'gift';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: AchievementIcon;
  target: number;
  xp: number;
  shards: number;
  metric: (profile: UserProfile) => number;
  unit?: string;
}

function uniqueSavedVibes(profile: UserProfile): number {
  return profile.stats.savedVibes.length;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-save', title: 'First find', description: 'Save your first sound to the crate.',
    icon: 'package', target: 1, xp: 10, shards: 10, metric: (p) => p.stats.totalSaved,
  },
  {
    id: 'ten-saved', title: 'Shelf starter', description: 'Save 10 sounds in total.',
    icon: 'library', target: 10, xp: 25, shards: 20, metric: (p) => p.stats.totalSaved,
  },
  {
    id: 'twentyfive-saved', title: 'Crate curator', description: 'Save 25 sounds in total.',
    icon: 'crown', target: 25, xp: 40, shards: 35, metric: (p) => p.stats.totalSaved,
  },
  {
    id: 'vibe-4', title: 'Vibe check', description: 'Collect sounds from 4 different families.',
    icon: 'layers', target: 4, xp: 20, shards: 15, metric: uniqueSavedVibes, unit: 'families',
  },
  {
    id: 'full-crate', title: 'Full crate', description: 'Fill all 64 slots of your pack.',
    icon: 'trophy', target: 64, xp: 100, shards: 100, metric: (p) => p.crate.length, unit: 'slots',
  },
  {
    id: 'first-export', title: 'Pack shipper', description: 'Export your pack as a ZIP.',
    icon: 'rocket', target: 1, xp: 25, shards: 20, metric: (p) => p.stats.exports,
  },
  {
    id: 'first-crate', title: 'Crate luck', description: 'Open your first Mystery Crate.',
    icon: 'gift', target: 1, xp: 15, shards: 10, metric: (p) => p.stats.cratesOpened,
  },
  {
    id: 'heard-10', title: 'Open ears', description: 'Discover 10 different sounds.',
    icon: 'headphones', target: 10, xp: 15, shards: 10, metric: (p) => p.heard.length,
  },
  {
    id: 'heard-50', title: 'Deep digger', description: 'Discover 50 different sounds.',
    icon: 'waves', target: 50, xp: 30, shards: 20, metric: (p) => p.heard.length,
  },
  {
    id: 'heard-150', title: 'Sound archaeologist', description: 'Discover 150 different sounds.',
    icon: 'gem', target: 150, xp: 50, shards: 40, metric: (p) => p.heard.length,
  },
  {
    id: 'wav-5', title: 'WAV wizard', description: 'Download 5 sounds as Circuit-ready WAVs.',
    icon: 'download', target: 5, xp: 25, shards: 20, metric: (p) => p.downloadedIds.length,
  },
  {
    id: 'streak-3', title: 'Three in a row', description: 'Dig for 3 days in a row.',
    icon: 'flame', target: 3, xp: 20, shards: 20, metric: (p) => p.longestStreak, unit: 'days',
  },
  {
    id: 'streak-7', title: 'Week of digs', description: 'Dig for 7 days in a row.',
    icon: 'calendar', target: 7, xp: 40, shards: 40, metric: (p) => p.longestStreak, unit: 'days',
  },
  {
    id: 'quests-10', title: 'Quest regular', description: 'Claim 10 daily quests.',
    icon: 'sparkles', target: 10, xp: 30, shards: 25, metric: (p) => p.stats.questsDone,
  },
];

export function achievementProgress(profile: UserProfile, def: AchievementDef): { value: number; target: number; complete: boolean; ratio: number } {
  const raw = def.metric(profile);
  const value = Math.min(raw, def.target);
  return { value, target: def.target, complete: raw >= def.target, ratio: Math.min(1, raw / def.target) };
}

/* ------------------------------------------------------------------ */
/* Auditions and pack orders                                           */
/* ------------------------------------------------------------------ */

/** Daily audition pool: 20 to start, +1 per level (up to +15), plus shard refills. */
export function auditionAllowance(profile: Pick<UserProfile, 'xp' | 'daily'>): number {
  const levelBonus = Math.min(AUDITION_LEVEL_BONUS_MAX, Math.max(0, levelInfo(profile.xp).level - 1));
  return AUDITION_BASE + levelBonus + Math.max(0, profile.daily.auditionBonus || 0);
}

export function auditionsLeft(profile: Pick<UserProfile, 'xp' | 'daily'>): number {
  return Math.max(0, auditionAllowance(profile) - Math.max(0, profile.daily.auditionsUsed || 0));
}

/** A sound is revealed once it has been auditioned, opened in a crate, or saved. */
export function isSoundRevealed(profile: Pick<UserProfile, 'heard' | 'crate'>, soundId: string): boolean {
  return profile.heard.includes(soundId) || profile.crate.some((item) => item.id === soundId);
}

/** True when playing this sound will spend an audition (a new, collectible sound). */
export function needsAudition(
  profile: Pick<UserProfile, 'heard' | 'crate'>,
  sound: Pick<Sound, 'id' | 'source' | 'url' | 'filetype'>,
): boolean {
  return canExportWav(sound) && !isSoundRevealed(profile, sound.id);
}

export interface PackOrder {
  tier: number;
  title: string;
  blurb: string;
  slots: number;
  families: number;
  rarePlus: number;
  xp: number;
  shards: number;
}

/** Pack orders are the win goals: build the crate up until it meets the label's brief. */
export const PACK_ORDERS: PackOrder[] = [
  {
    tier: 1, title: 'First Pressing', blurb: 'A tight little pack to prove the sound.',
    slots: 8, families: 3, rarePlus: 1, xp: 70, shards: 45,
  },
  {
    tier: 2, title: 'Basement Boiler Room', blurb: 'More weight, more range. The floor starts to move.',
    slots: 18, families: 4, rarePlus: 3, xp: 110, shards: 65,
  },
  {
    tier: 3, title: 'Neon Arcade', blurb: 'Bright, odd and hard to ignore.',
    slots: 32, families: 5, rarePlus: 6, xp: 160, shards: 90,
  },
  {
    tier: 4, title: 'Main Stage', blurb: 'A pack with enough range to carry a whole set.',
    slots: 48, families: 6, rarePlus: 10, xp: 230, shards: 130,
  },
  {
    tier: 5, title: 'Circuit Legend', blurb: 'All 64 slots. Seven families. No filler.',
    slots: 64, families: 7, rarePlus: 16, xp: 350, shards: 200,
  },
];

export interface OrderStep {
  value: number;
  target: number;
  complete: boolean;
  ratio: number;
}

export interface OrderProgress {
  order: PackOrder;
  slots: OrderStep;
  families: OrderStep;
  rarePlus: OrderStep;
  complete: boolean;
}

function orderStep(raw: number, target: number): OrderStep {
  const value = Math.min(Math.max(0, raw), target);
  return { value, target, complete: raw >= target, ratio: target > 0 ? Math.min(1, raw / target) : 1 };
}

export function currentOrder(profile: Pick<UserProfile, 'orderTier'>): PackOrder | null {
  return PACK_ORDERS.find((order) => order.tier === profile.orderTier) ?? null;
}

export function orderProgress(profile: Pick<UserProfile, 'orderTier' | 'crate'>): OrderProgress | null {
  const order = currentOrder(profile);
  if (!order) return null;
  const slots = orderStep(profile.crate.length, order.slots);
  const families = orderStep(new Set(profile.crate.map((item) => item.vibe)).size, order.families);
  const rarePlus = orderStep(profile.crate.filter((item) => rarityRank(item.rarity) >= 2).length, order.rarePlus);
  return { order, slots, families, rarePlus, complete: slots.complete && families.complete && rarePlus.complete };
}

/* ------------------------------------------------------------------ */
/* Profile creation and daily state                                    */
/* ------------------------------------------------------------------ */

function freshDaily(day: string): DailyState {
  return {
    day,
    listenedIds: [],
    listenedCount: 0,
    listenSeconds: 0,
    saved: 0,
    downloadedIds: [],
    exported: 0,
    crateOpened: false,
    quests: questsForDay(day).map((q) => ({ id: q.id, claimed: false })),
    bonusClaimed: false,
    auditionsUsed: 0,
    auditionBonus: 0,
  };
}

export function createProfile(username: string, now: number = Date.now()): UserProfile {
  const day = dayKey(new Date(now));
  return {
    version: 1,
    username,
    createdAt: now,
    packName: `${username}'s Crate`,
    xp: 0,
    shards: 0,
    streak: 1,
    longestStreak: 1,
    lastActiveDay: day,
    lastCrateDay: null,
    lastExportDay: null,
    crate: [],
    heard: [],
    downloadedIds: [],
    openedCrateIds: [],
    achievements: [],
    uiSounds: true,
    onboardingDismissed: false,
    orderTier: 1,
    sealedOrders: [],
    stats: {
      previews: 0,
      downloads: 0,
      exports: 0,
      cratesOpened: 0,
      questsDone: 0,
      totalSaved: 0,
      listenSeconds: 0,
      wavExports: 0,
      savedVibes: [],
    },
    daily: freshDaily(day),
  };
}

/** Fill in any missing fields from older or partial profiles. */
export function reviveProfile(raw: unknown, username: string): UserProfile {
  const data = (raw && typeof raw === 'object' ? raw : {}) as Partial<UserProfile>;
  const base = createProfile(typeof data.username === 'string' && data.username ? data.username : username, typeof data.createdAt === 'number' ? data.createdAt : Date.now());
  const stats = { ...base.stats, ...(data.stats && typeof data.stats === 'object' ? data.stats : {}) };
  if (!Array.isArray(stats.savedVibes)) stats.savedVibes = [];
  const rawDaily = data.daily && typeof data.daily === 'object' ? data.daily : base.daily;
  const daily: DailyState = {
    ...base.daily,
    ...rawDaily,
    listenedIds: Array.isArray(rawDaily.listenedIds) ? rawDaily.listenedIds : [],
    downloadedIds: Array.isArray(rawDaily.downloadedIds) ? rawDaily.downloadedIds : [],
    quests: Array.isArray(rawDaily.quests) && rawDaily.quests.length ? rawDaily.quests : base.daily.quests,
    auditionsUsed: Number.isFinite(Number(rawDaily.auditionsUsed)) ? Math.max(0, Math.floor(Number(rawDaily.auditionsUsed))) : 0,
    auditionBonus: Number.isFinite(Number(rawDaily.auditionBonus)) ? Math.max(0, Math.floor(Number(rawDaily.auditionBonus))) : 0,
  };
  const sealedOrders: SealedOrder[] = Array.isArray(data.sealedOrders)
    ? data.sealedOrders.flatMap((item) => {
        if (!item || typeof item !== 'object') return [];
        const tier = Math.floor(Number((item as SealedOrder).tier));
        if (!Number.isFinite(tier) || tier < 1) return [];
        const known = PACK_ORDERS.find((order) => order.tier === tier);
        return [{
          tier,
          title: typeof (item as SealedOrder).title === 'string' ? (item as SealedOrder).title : (known?.title ?? `Order ${tier}`),
          at: Number.isFinite(Number((item as SealedOrder).at)) ? Number((item as SealedOrder).at) : Date.now(),
        }];
      })
    : [];
  const rawOrderTier = Math.floor(Number(data.orderTier));
  const orderTier = Number.isFinite(rawOrderTier) ? Math.max(1, Math.min(PACK_ORDERS.length + 1, rawOrderTier)) : 1;
  const profile: UserProfile = {
    ...base,
    ...data,
    version: 1,
    username: base.username,
    xp: Number.isFinite(data.xp) ? Number(data.xp) : 0,
    shards: Number.isFinite(data.shards) ? Number(data.shards) : 0,
    streak: Number.isFinite(data.streak) ? Number(data.streak) : 1,
    longestStreak: Number.isFinite(data.longestStreak) ? Number(data.longestStreak) : 1,
    uiSounds: data.uiSounds !== false,
    onboardingDismissed: data.onboardingDismissed === true,
    orderTier,
    sealedOrders,
    crate: Array.isArray(data.crate) ? data.crate : [],
    heard: Array.isArray(data.heard) ? data.heard : [],
    downloadedIds: Array.isArray(data.downloadedIds) ? data.downloadedIds : [],
    openedCrateIds: Array.isArray(data.openedCrateIds) ? data.openedCrateIds : [],
    achievements: Array.isArray(data.achievements) ? data.achievements : [],
    packName: typeof data.packName === 'string' && data.packName.trim() ? data.packName.slice(0, 32) : base.packName,
    stats,
    daily,
  };
  if (daily.day !== dayKey()) {
    profile.daily = freshDaily(dayKey());
  }
  return profile;
}

function ensureDaily(profile: UserProfile, day: string): void {
  if (!profile.daily || profile.daily.day !== day || !Array.isArray(profile.daily.quests) || profile.daily.quests.length === 0) {
    profile.daily = freshDaily(day);
  }
}

/* ------------------------------------------------------------------ */
/* Pack helpers                                                        */
/* ------------------------------------------------------------------ */

export function packSecondsUsed(profile: Pick<UserProfile, 'crate'>): number {
  return profile.crate.reduce((sum, item) => sum + Math.min(Math.max(0, item.durationSec || 0), MAX_SAMPLE_SECONDS), 0);
}

export function crateFitError(profile: UserProfile, sound: Pick<Sound, 'id' | 'durationSec'>): { code: 'already' | 'full' | 'budget'; message: string } | null {
  if (profile.crate.some((item) => item.id === sound.id)) {
    return { code: 'already', message: 'This sound is already in your crate.' };
  }
  if (profile.crate.length >= MAX_CRATE_SLOTS) {
    return { code: 'full', message: 'Your crate is full (64 slots). Remove a sound before adding another.' };
  }
  const used = packSecondsUsed(profile);
  const add = Math.min(Math.max(0, sound.durationSec || 0), MAX_SAMPLE_SECONDS);
  const total = used + add;
  if (total > MAX_PACK_SECONDS + 0.005) {
    return {
      code: 'budget',
      message: `That would make your pack ${total.toFixed(1)}s. Circuit Tracks allows ${MAX_PACK_SECONDS.toFixed(1)}s in total. Remove a sound or pick a shorter one.`,
    };
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Commit result plumbing                                              */
/* ------------------------------------------------------------------ */

export interface RewardLine {
  xp: number;
  shards: number;
  reason: string;
}

export interface LevelUpInfo {
  level: number;
  title: string;
  newTitle: boolean;
}

export interface CommitResult {
  next: UserProfile;
  error?: { code: string; message: string };
  rewards: RewardLine[];
  levels: LevelUpInfo[];
  unlocked: AchievementDef[];
  actionLabel: string;
  sfx?: SfxName;
  info?: {
    cost?: number;
    wasFree?: boolean;
    newItem?: CrateItem;
    bonusAwarded?: boolean;
    newDiscovery?: boolean;
    revealedRarity?: Rarity;
    auditionBonus?: number;
    orderTier?: number;
    orderTitle?: string;
  };
  streak?: { changed: boolean; increased: boolean; streak: number };
}

function fail(profile: UserProfile, code: string, message: string): CommitResult {
  return {
    next: profile,
    error: { code, message },
    rewards: [],
    levels: [],
    unlocked: [],
    actionLabel: '',
  };
}

/**
 * Add rewards to a cloned, already-modified profile, handle level-ups and badges,
 * and return the complete result.
 */
function settle(
  previous: UserProfile,
  next: UserProfile,
  rewards: RewardLine[],
  actionLabel: string,
  sfx?: SfxName,
  info?: CommitResult['info'],
): CommitResult {
  const rewardXp = rewards.reduce((sum, r) => sum + r.xp, 0);
  const rewardShards = rewards.reduce((sum, r) => sum + r.shards, 0);
  const startingLevel = levelInfo(previous.xp).level;

  // next.xp is still previous.xp here; next.shards may already include a spend (e.g. crate cost).
  const baseShards = next.shards;
  next.xp = previous.xp + rewardXp;
  next.shards = baseShards + rewardShards;

  const levels: LevelUpInfo[] = [];
  let knownLevel = startingLevel;

  const absorbLevelUps = () => {
    let infoNow = levelInfo(next.xp);
    let guard = 0;
    while (infoNow.level > knownLevel && guard < 50) {
      guard += 1;
      const priorTitle = titleForLevel(knownLevel);
      knownLevel += 1;
      const title = titleForLevel(knownLevel);
      levels.push({ level: knownLevel, title, newTitle: title !== priorTitle });
      next.shards += LEVEL_UP_SHARDS;
      infoNow = levelInfo(next.xp);
    }
  };

  absorbLevelUps();

  // Unlock any badges whose condition is now met.
  const unlocked: AchievementDef[] = [];
  for (const def of ACHIEVEMENTS) {
    if (next.achievements.includes(def.id)) continue;
    if (achievementProgress(next, def).complete) {
      next.achievements.push(def.id);
      unlocked.push(def);
    }
  }
  if (unlocked.length > 0) {
    next.xp += unlocked.reduce((sum, a) => sum + a.xp, 0);
    next.shards += unlocked.reduce((sum, a) => sum + a.shards, 0);
    absorbLevelUps();
  }

  return { next, rewards, levels, unlocked, actionLabel, sfx, info: { ...info, bonusAwarded: info?.bonusAwarded } };
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

/**
 * Record that a sound started playing. New collectible sounds spend one audition
 * and reveal their rarity. Replays, streams and crate finds are free.
 */
export function recordPreview(
  profile: UserProfile,
  sound: Pick<Sound, 'id' | 'source' | 'url' | 'filetype'>,
  day: string = dayKey(),
): CommitResult {
  const next = structuredClone(profile);
  ensureDaily(next, day);
  const known = isSoundRevealed(next, sound.id);
  const costsAudition = !known && canExportWav(sound);
  if (costsAudition && auditionsLeft(next) <= 0) {
    return fail(
      profile,
      'auditions',
      `You are out of auditions for today. Trade ${AUDITION_REFILL_COST} shards for +${AUDITION_REFILL_AMOUNT} auditions, or come back tomorrow.`,
    );
  }
  if (costsAudition) next.daily.auditionsUsed += 1;
  next.stats.previews += 1;
  next.daily.listenedCount += 1;
  if (!next.daily.listenedIds.includes(sound.id)) next.daily.listenedIds.push(sound.id);
  if (next.daily.listenedIds.length > 500) {
    next.daily.listenedIds.splice(0, next.daily.listenedIds.length - 500);
  }
  const rewards: RewardLine[] = [];
  let revealedRarity: Rarity | undefined;
  if (!known) {
    next.heard.push(sound.id);
    rewards.push({ xp: XP_PREVIEW, shards: 0, reason: 'New sound discovered' });
    if (costsAudition) revealedRarity = rarityFor(sound.id);
  } else if (!next.heard.includes(sound.id)) {
    // A saved sound from an older version: remember it without charging an audition.
    next.heard.push(sound.id);
  }
  // No UI sound here: the preview itself is the feedback.
  return settle(profile, next, rewards, rewards.length ? 'New sound discovered' : '', undefined, {
    newDiscovery: Boolean(revealedRarity),
    revealedRarity,
  });
}

export function recordListenSeconds(profile: UserProfile, seconds: number, day: string = dayKey()): CommitResult {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return { next: profile, rewards: [], levels: [], unlocked: [], actionLabel: '' };
  }
  const next = structuredClone(profile);
  ensureDaily(next, day);
  next.stats.listenSeconds += seconds;
  next.daily.listenSeconds += seconds;
  return settle(profile, next, [], '', undefined);
}

export function saveSound(profile: UserProfile, sound: Sound, day: string = dayKey()): CommitResult {
  if (!isSoundRevealed(profile, sound.id)) {
    return fail(profile, 'unheard', 'Audition this sound first. Press play to reveal it, then add it to your crate.');
  }
  const fit = crateFitError(profile, sound);
  if (fit) return fail(profile, fit.code, fit.message);

  const next = structuredClone(profile);
  ensureDaily(next, day);
  const rarity: Rarity = rarityFor(sound.id);
  const vibe: VibeId = vibeFor(sound);
  const item: CrateItem = {
    ...sound,
    rarity,
    vibe,
    savedAt: Date.now(),
  };
  next.crate.push(item);
  next.daily.saved += 1;
  next.stats.totalSaved += 1;
  if (!next.stats.savedVibes.includes(vibe)) next.stats.savedVibes.push(vibe);

  const rm = RARITY_META[rarity];
  const rewards: RewardLine[] = [{ xp: XP_SAVE_BASE + rm.xpBonus, shards: rm.shards, reason: 'Saved to crate' }];
  return settle(profile, next, rewards, 'Saved to crate', 'save', { newItem: item });
}

export function removeSound(profile: UserProfile, soundId: string): CommitResult {
  if (!profile.crate.some((item) => item.id === soundId)) {
    return fail(profile, 'missing', 'That sound is not in your crate.');
  }
  const next = structuredClone(profile);
  next.crate = next.crate.filter((item) => item.id !== soundId);
  return settle(profile, next, [], '', undefined);
}

export function recordDownloads(profile: UserProfile, sounds: Pick<Sound, 'id'>[], day: string = dayKey()): CommitResult {
  const next = structuredClone(profile);
  ensureDaily(next, day);
  let added = 0;
  let xp = 0;
  for (const sound of sounds) {
    if (next.downloadedIds.includes(sound.id)) continue;
    next.downloadedIds.push(sound.id);
    next.daily.downloadedIds.push(sound.id);
    next.stats.downloads += 1;
    added += 1;
    xp += XP_DOWNLOAD;
  }
  if (added === 0) {
    return { next: profile, rewards: [], levels: [], unlocked: [], actionLabel: '' };
  }
  const rewards: RewardLine[] = [{ xp, shards: 0, reason: 'WAV ready' }];
  return settle(profile, next, rewards, added === 1 ? 'WAV ready' : `${added} WAVs ready`, 'download');
}

export function recordExport(profile: UserProfile, wavCount: number, day: string = dayKey()): CommitResult {
  const next = structuredClone(profile);
  ensureDaily(next, day);
  next.stats.exports += 1;
  next.stats.wavExports += wavCount;
  next.daily.exported += wavCount;
  const firstToday = next.lastExportDay !== day;
  let xp = XP_EXPORT_BASE;
  let shards = 0;
  if (firstToday) {
    next.lastExportDay = day;
    xp += XP_EXPORT_FIRST;
    shards += SHARDS_EXPORT_FIRST;
  }
  const rewards: RewardLine[] = [{ xp, shards, reason: 'Pack exported' }];
  return settle(profile, next, rewards, 'Pack exported', 'reward');
}

export function claimQuest(profile: UserProfile, questId: string, day: string = dayKey()): CommitResult {
  const next = structuredClone(profile);
  ensureDaily(next, day);
  const state = next.daily.quests.find((q) => q.id === questId);
  if (!state) return fail(profile, 'missing', 'That quest is not active today.');
  if (state.claimed) return fail(profile, 'claimed', 'You already claimed that quest.');
  const def = QUEST_DEFS[state.id];
  if (!def) return fail(profile, 'missing', 'That quest is not active today.');
  if (questValue(next, def) < def.target) {
    return fail(profile, 'incomplete', 'Finish this quest before you claim it.');
  }
  state.claimed = true;
  next.stats.questsDone += 1;

  const rewards: RewardLine[] = [{ xp: def.xp, shards: def.shards, reason: 'Quest claimed' }];
  let bonusAwarded = false;
  const allClaimed = next.daily.quests.every((q) => q.claimed);
  if (allClaimed && !next.daily.bonusClaimed) {
    next.daily.bonusClaimed = true;
    bonusAwarded = true;
    rewards.push({ xp: DAILY_SWEEP_XP, shards: DAILY_SWEEP_SHARDS, reason: 'Daily sweep bonus' });
  }
  return settle(profile, next, rewards, bonusAwarded ? 'Daily sweep complete!' : 'Quest claimed', 'quest', { bonusAwarded });
}

export function touchStreak(profile: UserProfile, day: string = dayKey()): CommitResult {
  const next = structuredClone(profile);
  ensureDaily(next, day);
  let streak: CommitResult['streak'] = { changed: false, increased: false, streak: next.streak };
  if (next.lastActiveDay !== day) {
    const continued = next.lastActiveDay === shiftDayKey(day, -1);
    next.streak = continued ? next.streak + 1 : 1;
    next.longestStreak = Math.max(next.longestStreak, next.streak);
    next.lastActiveDay = day;
    streak = { changed: true, increased: continued, streak: next.streak };
  }
  return { ...settle(profile, next, [], '', undefined), streak };
}

export function openMystery(profile: UserProfile, sound: Pick<Sound, 'id'>, wantFree: boolean, day: string = dayKey()): CommitResult {
  const next = structuredClone(profile);
  ensureDaily(next, day);
  const isFree = next.lastCrateDay !== day;
  if (wantFree && !isFree) {
    return fail(profile, 'used', 'Today’s free crate is already open. Extra crates cost 25 shards.');
  }
  let cost = 0;
  if (!isFree) {
    if (next.shards < PAID_CRATE_COST) {
      return fail(profile, 'shards', `You need ${PAID_CRATE_COST} shards to open another crate.`);
    }
    next.shards -= PAID_CRATE_COST;
    cost = PAID_CRATE_COST;
  }
  next.lastCrateDay = day;
  next.daily.crateOpened = true;
  next.stats.cratesOpened += 1;
  if (!next.heard.includes(sound.id)) next.heard.push(sound.id);
  if (!next.openedCrateIds.includes(sound.id)) next.openedCrateIds.push(sound.id);
  if (next.openedCrateIds.length > 800) {
    next.openedCrateIds.splice(0, next.openedCrateIds.length - 800);
  }
  const rewards: RewardLine[] = [{ xp: XP_CRATE, shards: 0, reason: cost > 0 ? 'Mystery Crate opened' : 'Daily crate opened' }];
  return settle(profile, next, rewards, cost > 0 ? 'Mystery Crate opened' : 'Daily crate opened', 'crate', {
    cost,
    wasFree: isFree,
  });
}

export function buyAuditions(profile: UserProfile, day: string = dayKey()): CommitResult {
  const next = structuredClone(profile);
  ensureDaily(next, day);
  if (next.shards < AUDITION_REFILL_COST) {
    return fail(profile, 'shards', `You need ${AUDITION_REFILL_COST} shards to trade for +${AUDITION_REFILL_AMOUNT} auditions.`);
  }
  next.shards -= AUDITION_REFILL_COST;
  next.daily.auditionBonus += AUDITION_REFILL_AMOUNT;
  return settle(profile, next, [], '', 'reward', {
    cost: AUDITION_REFILL_COST,
    auditionBonus: AUDITION_REFILL_AMOUNT,
  });
}

export function sealOrder(profile: UserProfile, day: string = dayKey()): CommitResult {
  const order = currentOrder(profile);
  if (!order) return fail(profile, 'done', 'Every pack order is already sealed.');
  const progress = orderProgress(profile);
  if (!progress || !progress.complete) {
    return fail(profile, 'incomplete', 'Finish the order checklist before you seal it.');
  }
  const next = structuredClone(profile);
  ensureDaily(next, day);
  next.orderTier = order.tier + 1;
  next.sealedOrders = [...next.sealedOrders, { tier: order.tier, title: order.title, at: Date.now() }];
  const rewards: RewardLine[] = [{ xp: order.xp, shards: order.shards, reason: `Order sealed: ${order.title}` }];
  return settle(profile, next, rewards, `${order.title} sealed!`, 'quest', {
    orderTier: order.tier,
    orderTitle: order.title,
  });
}

export function renamePack(profile: UserProfile, name: string): CommitResult {
  const cleaned = name.replace(/\s+/g, ' ').trim().slice(0, 32);
  if (!cleaned) return fail(profile, 'empty', 'Give your pack a name first.');
  if (cleaned === profile.packName) {
    return { next: profile, rewards: [], levels: [], unlocked: [], actionLabel: '' };
  }
  const next = structuredClone(profile);
  next.packName = cleaned;
  return settle(profile, next, [], '', undefined);
}

export function toggleUiSounds(profile: UserProfile): CommitResult {
  const next = structuredClone(profile);
  next.uiSounds = !next.uiSounds;
  return { ...settle(profile, next, [], '', undefined), sfx: next.uiSounds ? 'click' : undefined };
}

export function dismissOnboarding(profile: UserProfile): CommitResult {
  if (profile.onboardingDismissed) {
    return { next: profile, rewards: [], levels: [], unlocked: [], actionLabel: '' };
  }
  const next = structuredClone(profile);
  next.onboardingDismissed = true;
  return settle(profile, next, [], '', undefined);
}

/* ------------------------------------------------------------------ */
/* Derived helpers for the UI                                          */
/* ------------------------------------------------------------------ */

export function todayQuests(profile: UserProfile): { def: QuestDef; state: DailyQuestState; progress: ReturnType<typeof questProgress> }[] {
  return profile.daily.quests.flatMap((state) => {
    const def = QUEST_DEFS[state.id];
    if (!def) return [];
    return [{ def, state, progress: questProgress(profile, def) }];
  });
}

/** Quests that became complete since `before` was saved (for "ready to claim" nudges). */
export function newlyCompletedQuests(before: UserProfile, after: UserProfile): QuestDef[] {
  if (before.daily.day !== after.daily.day) return [];
  const ready: QuestDef[] = [];
  for (const state of after.daily.quests) {
    if (state.claimed) continue;
    const def = QUEST_DEFS[state.id];
    if (!def) continue;
    const afterDone = questValue(after, def) >= def.target;
    const beforeState = before.daily.quests.find((q) => q.id === state.id);
    const beforeDone = beforeState ? questValue(before, def) >= def.target : false;
    if (afterDone && !beforeDone) ready.push(def);
  }
  return ready;
}

export function freeCrateAvailable(profile: UserProfile, day: string = dayKey()): boolean {
  return profile.lastCrateDay !== day;
}

export function packZipName(packName: string): string {
  const cleaned = packName.replace(/[\u2019']s\b/gi, 's');
  return `${slugify(cleaned, 40) || 'circuit-crate'}-pack.zip`;
}
