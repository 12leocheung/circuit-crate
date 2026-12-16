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

export type View = 'dig' | 'crate' | 'quests' | 'profile';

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
  | 'error';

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
  /** Extra auditions bought with shards today. */
  auditionBonus: number;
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
  questsDone: number;
  totalSaved: number;
  listenSeconds: number;
  wavExports: number;
  savedVibes: VibeId[];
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
  achievements: string[];
  uiSounds: boolean;
  onboardingDismissed: boolean;
  orderTier: number;
  sealedOrders: SealedOrder[];
  stats: UserStats;
  daily: DailyState;
}

export interface SearchFilters {
  query: string;
  source: SourceFilter;
  length: LengthFilter;
  commercial: boolean;
}
