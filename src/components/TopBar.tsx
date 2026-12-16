import { Flame, Gem, Volume2, VolumeX } from 'lucide-react';
import type { ChestTier, UserProfile } from '../lib/types';
import type { LevelInfo } from '../lib/util';
import { avatarGradient, initials } from '../lib/util';
import { LogoMark } from './Logo';
import { ChestArt } from './ChestArt';

interface TopBarProps {
  profile: UserProfile;
  level: LevelInfo;
  onOpenProfile: () => void;
  onOpenShop: () => void;
  onToggleSounds: () => void;
}

function greetingForHour(hour: number): string {
  if (hour < 5) return 'Still digging';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function TopBar({ profile, level, onOpenProfile, onOpenShop, onToggleSounds }: TopBarProps) {
  const now = new Date();
  let today = '';
  try {
    today = new Intl.DateTimeFormat('en', { weekday: 'long', day: 'numeric', month: 'long' }).format(now);
  } catch {
    today = '';
  }
  const [gradA, gradB] = avatarGradient(profile.username);
  const xpPercent = Math.round(level.progress * 100);
  const chestCount = profile.chests.standard + profile.chests.golden;
  const chestTier: ChestTier = profile.chests.golden > 0 ? 'golden' : 'standard';

  const chipTitle = (text: string) => text;

  return (
    <header className="topbar">
      <div className="topbar-mobile-brand" aria-hidden="true">
        <LogoMark size={30} />
        <span>CRATE</span>
      </div>

      <div className="topbar-greeting">
        <span className="eyebrow">{today}</span>
        <strong>{greetingForHour(now.getHours())}, {profile.username}</strong>
      </div>

      <div className="topbar-chips">
        <div
          className="stat-chip streak-chip"
          title={chipTitle(`Dig streak: ${profile.streak} ${profile.streak === 1 ? 'day' : 'days'} in a row. Open the app on consecutive days to grow it.`)}
        >
          <Flame size={17} />
          <strong>{profile.streak}</strong>
          <small>{profile.streak === 1 ? 'day streak' : 'day streak'}</small>
        </div>

        {chestCount > 0 && (
          <button
            type="button"
            className="stat-chip chest-chip"
            onClick={onOpenShop}
            title="Chests ready to open. Go to the Shop."
            aria-label={`${chestCount} ${chestCount === 1 ? 'chest' : 'chests'} ready to open. Open the Shop.`}
          >
            <ChestArt tier={chestTier} className="chest-chip-art" />
            <strong>{chestCount}</strong>
            <small>{chestCount === 1 ? 'chest' : 'chests'}</small>
          </button>
        )}

        <button
          type="button"
          className="stat-chip shard-chip"
          onClick={onOpenShop}
          title="Shards are your credits. Open the Shop to spend them on chests, crates, boosts and titles."
        >
          <Gem size={17} />
          <strong>{profile.shards}</strong>
          <small>shards</small>
        </button>

        <button
          type="button"
          className="level-chip"
          onClick={onOpenProfile}
          aria-label={`Level ${level.level}, ${level.title}. ${level.currentXp} of ${level.neededXp} XP. Open profile.`}
          title={`${level.currentXp} / ${level.neededXp} XP to level ${level.level + 1}`}
        >
          <span className="level-num">LV {level.level}</span>
          <span className="level-bar" aria-hidden="true"><i style={{ width: `${xpPercent}%` }} /></span>
          <small>{level.currentXp}/{level.neededXp} XP</small>
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onToggleSounds}
          aria-label={profile.uiSounds ? 'Mute game sounds' : 'Turn on game sounds'}
          aria-pressed={!profile.uiSounds}
          title={profile.uiSounds ? 'Game sounds on. Click to mute.' : 'Game sounds off. Click to turn on.'}
        >
          {profile.uiSounds ? <Volume2 size={19} /> : <VolumeX size={19} />}
        </button>

        <button
          type="button"
          className="avatar avatar-btn"
          onClick={onOpenProfile}
          aria-label="Open your profile"
          style={{ background: `linear-gradient(135deg, ${gradA}, ${gradB})` }}
        >
          {initials(profile.username)}
        </button>
      </div>

      <div className="topbar-xp-mobile" aria-hidden="true">
        <i style={{ width: `${xpPercent}%` }} />
      </div>
    </header>
  );
}
