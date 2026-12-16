import {
  AudioWaveform,
  CalendarDays,
  Clock,
  CloudRain,
  Crown,
  Disc3,
  Download,
  Drum,
  Flame,
  Gem,
  Gift,
  Headphones,
  Layers,
  Library,
  Mic2,
  Music,
  Package,
  Piano,
  Rocket,
  Shapes,
  Sparkles,
  Trophy,
  Waves,
  type LucideIcon,
} from 'lucide-react';
import type { AchievementIcon, QuestIcon } from '../lib/game';
import type { VibeId } from '../lib/types';

export const VIBE_ICONS: Record<VibeId, LucideIcon> = {
  drums: Drum,
  bass: AudioWaveform,
  synth: Waves,
  keys: Piano,
  fx: Sparkles,
  field: CloudRain,
  texture: Disc3,
  voice: Mic2,
  music: Music,
  other: Shapes,
};

export const QUEST_ICONS: Record<QuestIcon, LucideIcon> = {
  ear: Headphones,
  clock: Clock,
  package: Package,
  download: Download,
  gift: Gift,
  sparkles: Sparkles,
};

export const ACHIEVEMENT_ICONS: Record<AchievementIcon, LucideIcon> = {
  package: Package,
  library: Library,
  crown: Crown,
  rocket: Rocket,
  gem: Gem,
  headphones: Headphones,
  waves: Waves,
  download: Download,
  flame: Flame,
  calendar: CalendarDays,
  layers: Layers,
  trophy: Trophy,
  sparkles: Sparkles,
  gift: Gift,
};
