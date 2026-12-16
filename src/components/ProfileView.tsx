import {
  Download,
  Ear,
  Flame,
  FolderArchive,
  Gift,
  LogOut,
  Package,
  Play,
  Star,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { UserProfile } from '../lib/types';
import { flairById } from '../lib/game';
import {
  LEVEL_TITLES,
  VIBES,
  VIBE_ORDER,
  avatarGradient,
  formatDate,
  initials,
  type LevelInfo,
} from '../lib/util';
import { VIBE_ICONS } from './IconSets';

interface ProfileViewProps {
  profile: UserProfile;
  level: LevelInfo;
  onLogout: () => void;
  onToggleSounds: () => void;
  onGoCrate: () => void;
}

export function ProfileView({ profile, level, onLogout, onToggleSounds, onGoCrate }: ProfileViewProps) {
  const [gradA, gradB] = avatarGradient(profile.username);
  const unlockedTitles = LEVEL_TITLES.filter((item) => level.level >= item.level).length;
  const activeFlair = profile.flairActive ? flairById(profile.flairActive) : undefined;

  const stats = [
    { label: 'Sounds discovered', value: profile.heard.length, icon: Ear },
    { label: 'Previews played', value: profile.stats.previews, icon: Play },
    { label: 'Saved all-time', value: profile.stats.totalSaved, icon: Package },
    { label: 'WAVs downloaded', value: profile.stats.downloads, icon: Download },
    { label: 'Packs exported', value: profile.stats.exports, icon: FolderArchive },
    { label: 'Crates opened', value: profile.stats.cratesOpened, icon: Gift },
    { label: 'Chests opened', value: profile.stats.chestsOpened, icon: Gift },
    { label: 'Quests claimed', value: profile.stats.questsDone, icon: Trophy },
    { label: 'Best streak', value: profile.longestStreak, icon: Flame },
  ];

  const mix = VIBE_ORDER.map((vibe) => ({
    vibe,
    count: profile.crate.filter((item) => item.vibe === vibe).length,
  })).filter((entry) => entry.count > 0);
  const maxMix = Math.max(1, ...mix.map((entry) => entry.count));

  return (
    <section className="profile-view">
      <div className="profile-hero">
        <div className="profile-id">
          <span className="avatar avatar-xl" style={{ background: `linear-gradient(135deg, ${gradA}, ${gradB})` }}>
            {initials(profile.username)}
          </span>
          <div className="profile-id-copy">
            <span className="kicker">DIGGER PROFILE</span>
            <h1>{profile.username}</h1>
            <p>
              Digging since {formatDate(profile.createdAt)}
              <span className="profile-rank-pill">LV {level.level} · {level.title}</span>
              {activeFlair && (
                <span className={`flair-pill flair-${activeFlair.id}`}>
                  <Star size={12} fill="currentColor" /> {activeFlair.name}
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="profile-xp">
          <div className="profile-xp-row">
            <span>Level {level.level}</span>
            <span>{level.currentXp} / {level.neededXp} XP to level {level.level + 1}</span>
          </div>
          <div className="meter meter-lg"><i style={{ width: `${level.progress * 100}%` }} /></div>
          {level.nextTitle ? (
            <small>Next title: <strong>{level.nextTitle}</strong> at Level {level.nextTitleAt}.</small>
          ) : (
            <small>You hold the top title. Certified Circuit Legend.</small>
          )}
        </div>
      </div>

      <div className="profile-stats">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div className="profile-stat" key={stat.label}>
              <span className="profile-stat-icon"><Icon size={19} /></span>
              <strong>{stat.value}</strong>
              <span>{stat.label}</span>
            </div>
          );
        })}
      </div>

      <div className="profile-grid">
        <section className="panel rank-panel">
          <div className="panel-head">
            <div>
              <span className="kicker">DIGGER RANKS</span>
              <h2>Titles to earn</h2>
            </div>
            <span className="panel-count">{unlockedTitles} of {LEVEL_TITLES.length} reached</span>
          </div>
          <div className="rank-list">
            {LEVEL_TITLES.map((item) => {
              const reached = level.level >= item.level;
              const current = level.title === item.title;
              return (
                <div key={item.level} className={`rank-item ${reached ? 'is-reached' : ''} ${current ? 'is-current' : ''}`}>
                  <span className="rank-level">LV {item.level}</span>
                  <div className="rank-copy">
                    <strong>{item.title}</strong>
                    {current && <small>Current title</small>}
                  </div>
                  {reached ? <span className="rank-mark"><Trophy size={15} /></span> : <span className="rank-lock">Level {item.level}</span>}
                </div>
              );
            })}
          </div>
        </section>

        <section className="panel mix-panel">
          <div className="panel-head">
            <div>
              <span className="kicker">CRATE MIX</span>
              <h2>What’s in your pack</h2>
            </div>
            <span className="panel-count">{profile.crate.length} saved</span>
          </div>
          {mix.length === 0 ? (
            <div className="mix-empty">
              <p>Your crate is empty for now. Save a few sounds and their types will show up here.</p>
              <button type="button" className="btn btn-outline btn-sm" onClick={onGoCrate}>Open crate</button>
            </div>
          ) : (
            <div className="mix-list">
              {mix.map(({ vibe, count }) => {
                const Icon = VIBE_ICONS[vibe];
                return (
                  <div className="mix-row" key={vibe} data-vibe={vibe}>
                    <span className="mix-label"><Icon size={15} /> {VIBES[vibe].label}</span>
                    <div className="meter"><i style={{ width: `${(count / maxMix) * 100}%` }} /></div>
                    <span className="mix-count">{count}</span>
                  </div>
                );
              })}
              <button type="button" className="btn btn-outline btn-sm mix-btn" onClick={onGoCrate}>
                Open crate
              </button>
            </div>
          )}
        </section>
      </div>

      <section className="panel account-panel">
        <div className="account-copy">
          <span className="kicker">ACCOUNT &amp; DATA</span>
          <h2>Your account lives in this browser.</h2>
          <p>
            Your username, hashed password, XP, streak and crate are saved in this browser’s local
            storage. Nothing is sent to a server. Logging in on another device starts a fresh crate,
            and clearing browser data removes this account.
          </p>
          <p className="account-fine">
            WAV files are converted in your browser from public preview streams, so they are not
            lossless originals. Exported packs include <code>attribution.txt</code> with creator,
            licence and source links. Sound data comes from Openverse (Freesound, Wikimedia Commons,
            Jamendo). Circuit Crate is an independent project and is not affiliated with Novation.
          </p>
        </div>

        <div className="account-actions">
          <div className="account-row">
            <span className="account-row-icon">{profile.uiSounds ? <Volume2 size={19} /> : <VolumeX size={19} />}</span>
            <div>
              <strong>Game sounds</strong>
              <span>Little chimes for rewards. Auditions still cost 1 each.</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={profile.uiSounds}
              aria-label="Toggle game sounds"
              className={`switch ${profile.uiSounds ? 'is-on' : ''}`}
              onClick={onToggleSounds}
            >
              <span />
            </button>
          </div>
          <button type="button" className="btn btn-outline btn-logout" onClick={onLogout}>
            <LogOut size={17} /> Log out
          </button>
        </div>
      </section>
    </section>
  );
}
