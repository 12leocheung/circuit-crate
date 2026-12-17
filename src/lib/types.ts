export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export type VibeId =
  | 'drums'
  | 'bass'
  | 'synth'
  | 'keys'
  | 'fx'
  | 'field'
  | 'texture'
  | 'voice'
  | 'music'
  | 'other';

export type SourceFilter = 'freesound' | 'all' | 'wikimedia_audio' | 'jamendo';

export type LengthFilter = 'any' | 'shortest' | 'short' | 'medium' | 'long';

export type View = 'dig' | 'crate' | 'shop' | 'quests' | 'profile';

export type SfxName =
  | 'click'
  | 'open'
  | 'save'
  | 'reward'
  | 'download'
  | 'crate'
  | 'achievement'
  | 'levelup'
  | 'quest'
  | 'error'
  | 'chest'
  | 'tick'
  | 'jackpot';

export type ChestTier = 'standard' | 'golden';

export interface ChestStacks {
  standard: number;
  golden: number;
}

export type CrateKind = 'daily' | 'extra' | 'rare';

export type FlairId = 'lucky-digger' | 'crate-mogul' | 'neon-legend' | 'club-legend';

export interface SoundAltFile {
  url: string;
  filetype?: string | null;
  filesize?: number | null;
  bit_rate?: number | null;
  sample_rate?: number | null;
}

export interface Sound {
  id: string;
  title: string;
  url: string;
  creator: string;
  creatorUrl?: string | null;
  license: string;
  licenseVersion?: string | null;
  licenseUrl?: string | null;
  source: string;
  provider?: string | null;
  category?: string | null;
  genres?: string[] | null;
  durationMs: number;
  durationSec: number;
  filetype?: string | null;
  filesize?: number | null;
  thumbnail?: string | null;
  landingUrl?: string | null;
  attribution?: string | null;
  tags: string[];
  altFiles?: SoundAltFile[];
}

export interface CrateItem extends Sound {
  savedAt: number;
  rarity: Rarity;
  vibe: VibeId;
}

export interface DailyQuestState {
  id: string;
  claimed: boolean;
}

export interface DailyState {
  day: string;
  listenedIds: string[];
  listenedCount: number;
  listenSeconds: number;
  saved: number;
  downloadedIds: string[];
  exported: number;
  crateOpened: boolean;
  quests: DailyQuestState[];
  bonusClaimed: boolean;
  /** Auditions spent on new sounds today. */
  auditionsUsed: number;
  /** Extra auditions bought with shards or won from chests today. */
  auditionBonus: number;
  /** Paid audition refills bought today (capped per day). */
  refillsBought: number;
  /** Dig chests dropped today (capped per day). */
  chestsFound: number;
  /** Dry auditions since the last chest drop. Raises the chance, then resets. */
  chestPity: number;
  /** The free daily Lucky Spin in the Shop has been used today. */
  spinUsed: boolean;
}

export interface SealedOrder {
  tier: number;
  title: string;
  at: number;
}

export interface UserStats {
  previews: number;
  downloads: number;
  exports: number;
  cratesOpened: number;
  chestsOpened: number;
  questsDone: number;
  totalSaved: number;
  listenSeconds: number;
  wavExports: number;
  savedVibes: VibeId[];
  /** Shards spent in the Shop, all-time. Drives Crate Club tiers. */
  shardsSpent: number;
}

export interface UserProfile {
  version: 1;
  username: string;
  createdAt: number;
  packName: string;
  xp: number;
  shards: number;
  streak: number;
  longestStreak: number;
  lastActiveDay: string | null;
  lastCrateDay: string | null;
  lastExportDay: string | null;
  crate: CrateItem[];
  heard: string[];
  downloadedIds: string[];
  openedCrateIds: string[];
  /** Sounds that have already paid a save reward once. */
  rewardedSaveIds: string[];
  achievements: string[];
  uiSounds: boolean;
  onboardingDismissed: boolean;
  orderTier: number;
  sealedOrders: SealedOrder[];
  /** Chests found in the dig, waiting to be opened. */
  chests: ChestStacks;
  /** A Golden Charm turns the next dig chest into a Golden Chest. */
  goldenCharm: boolean;
  /** Shop titles the player owns. */
  flairOwned: FlairId[];
  flairActive: FlairId | null;
  /** Highest Crate Club tier reached by spending shards. */
  clubTier: number;
  /** Streak milestones already paid in the current streak run. */
  streakMilestones: number[];
  stats: UserStats;
  daily: DailyState;
}

export interface SearchFilters {
  query: string;
  source: SourceFilter;
  length: LengthFilter;
  commercial: boolean;
}
