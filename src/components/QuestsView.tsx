import {
  Check,
  Download,
  Flame,
  Gem,
  Gift,
  Headphones,
  Package,
  Sparkles,
  Stamp,
  Trophy,
  Zap,
} from 'lucide-react';
import type { GameActions } from '../hooks/useGame';
import {
  ACHIEVEMENTS,
  DAILY_SWEEP_SHARDS,
  DAILY_SWEEP_XP,
  STREAK_MILESTONES,
  achievementProgress,
  todayQuests,
} from '../lib/game';
import type { UserProfile } from '../lib/types';
import { dayKey, shiftDayKey } from '../lib/util';
import { ACHIEVEMENT_ICONS, QUEST_ICONS } from './IconSets';

interface QuestsViewProps {
  profile: UserProfile;
  actions: Pick<GameActions, 'claimQuest'>;
  onGoDig: () => void;
}

function buildWeekStrip(streak: number) {
  const today = dayKey();
  return Array.from({ length: 7 }, (_, index) => {
    const offset = index - 6;
    const key = shiftDayKey(today, offset);
    const [y, m, d] = key.split('-').map(Number);
    const date = new Date(y, (m || 1) - 1, d || 1, 12);
    let letter = '';
    try {
      letter = new Intl.DateTimeFormat('en', { weekday: 'narrow' }).format(date);
    } catch {
      letter = '·';
    }
    return {
      key,
      letter,
      dayNumber: d,
      isToday: offset === 0,
      active: Math.abs(offset) < streak && offset <= 0,
    };
  });
}

export function QuestsView({ profile, actions, onGoDig }: QuestsViewProps) {
  const quests = todayQuests(profile);
  const claimedCount = quests.filter((quest) => quest.state.claimed).length;
  const completeCount = quests.filter((quest) => quest.progress.complete).length;
  const allClaimed = claimedCount === quests.length;
  const allComplete = completeCount === quests.length;
  const week = buildWeekStrip(profile.streak);
  const unlockedCount = profile.achievements.length;
  const paidMilestones = profile.streakMilestones ?? [];

  return (
    <section className="quests-view">
      <div className="page-head quests-head">
        <div className="page-head-copy">
          <span className="kicker"><Trophy size={14} /> QUESTS &amp; LOOT</span>
          <h1>Small goals. <span className="hl">Good loot.</span></h1>
          <p>
            Three quick quests each day. Claim them for XP and shards, then spend shards in the Shop
            on chests, crates and boosts. No purchases, no penalty for missing a day.
          </p>
        </div>

        <div className="streak-card">
          <div className="streak-card-top">
            <span className="streak-flame"><Flame size={23} /></span>
            <div>
              <strong>{profile.streak}-day streak</strong>
              <span>Best run: {profile.longestStreak} {profile.longestStreak === 1 ? 'day' : 'days'}</span>
            </div>
          </div>
          <div className="streak-days" aria-label={`${profile.streak}-day streak`}>
            {week.map((day) => (
              <div
                key={day.key}
                className={`streak-day ${day.active ? 'is-active' : ''} ${day.isToday ? 'is-today' : ''}`}
                title={day.key}
              >
                <span className="streak-letter">{day.letter}</span>
                <span className="streak-dot">{day.active ? <Check size={12} /> : day.dayNumber}</span>
              </div>
            ))}
          </div>
          <div className="streak-rewards" aria-label="Streak rewards">
            {STREAK_MILESTONES.map((milestone) => {
              const claimed = paidMilestones.includes(milestone.day);
              return (
                <span key={milestone.day} className={`streak-reward ${claimed ? 'is-done' : ''}`}>
                  {claimed && <Check size={11} />} Day {milestone.day}: {milestone.label}
                </span>
              );
            })}
          </div>
          <small>Open the app on consecutive days to grow it. Rewards land at day 3, 7 and 14. Miss a day and the streak starts again at 1.</small>
        </div>
      </div>

      <div className="section-head">
        <div>
          <span className="kicker">TODAY’S QUESTS</span>
          <h2>{allClaimed ? 'Daily sweep complete.' : `${claimedCount} of ${quests.length} claimed`}</h2>
        </div>
        <div className={`sweep-pill ${profile.daily.bonusClaimed ? 'is-done' : allComplete ? 'is-ready' : ''}`}>
          <Sparkles size={15} /> Sweep bonus: +{DAILY_SWEEP_XP} XP · +{DAILY_SWEEP_SHARDS} shards
        </div>
      </div>

      <div className="quest-grid">
        {quests.map(({ def, state, progress }, index) => {
          const Icon = QUEST_ICONS[def.icon];
          const claimable = progress.complete && !state.claimed;
          const claimed = state.claimed;
          const unit = def.metric === 'listen' ? 's' : '';
          return (
            <article key={def.id} className={`quest-card ${claimable ? 'is-ready' : ''} ${claimed ? 'is-claimed' : ''}`}>
              <div className="quest-card-top">
                <span className="quest-number">0{index + 1}</span>
                <span className="quest-icon"><Icon size={22} /></span>
              </div>
              <h3>{def.title}</h3>
              <p>{def.description}</p>
              <div className="quest-progress">
                <div className="meter"><i style={{ width: `${progress.ratio * 100}%` }} /></div>
                <span>{progress.value} / {progress.target}{unit}</span>
              </div>
              <div className="quest-foot">
                <div className="reward-chips">
                  <span className="reward-chip"><Zap size={13} /> +{def.xp} XP</span>
                  <span className="reward-chip shard"><Gem size={13} /> +{def.shards}</span>
                </div>
                {claimed ? (
                  <button type="button" className="btn btn-ghost btn-sm" disabled>
                    <Check size={15} /> Claimed
                  </button>
                ) : claimable ? (
                  <button type="button" className="btn btn-lime btn-sm" onClick={() => actions.claimQuest(def.id)}>
                    <Sparkles size={15} /> Claim loot
                  </button>
                ) : (
                  <button type="button" className="btn btn-ghost btn-sm" disabled>
                    In progress
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <div className={`sweep-banner ${profile.daily.bonusClaimed ? 'is-done' : allClaimed ? 'is-ready' : ''}`}>
        <span className="sweep-banner-icon"><Gift size={20} /></span>
        <div>
          <strong>
            {profile.daily.bonusClaimed
              ? 'Daily sweep collected!'
              : allComplete
                ? 'All three done. Claim them all to sweep the day.'
                : 'Daily sweep bonus'}
          </strong>
          <span>
            {profile.daily.bonusClaimed
              ? `+${DAILY_SWEEP_XP} XP and +${DAILY_SWEEP_SHARDS} shards landed in your stash.`
              : `Claim all three quests today to earn +${DAILY_SWEEP_XP} XP and +${DAILY_SWEEP_SHARDS} shards.`}
          </span>
        </div>
        {profile.daily.bonusClaimed && <span className="sweep-check"><Check size={18} /></span>}
      </div>

      <div className="rules-strip" aria-label="How to earn XP and shards">
        <span><Headphones size={15} /> New audition <strong>+5 XP</strong></span>
        <span><Package size={15} /> Save to crate <strong>+12 XP &amp; shards</strong></span>
        <span><Download size={15} /> WAV download <strong>+8 XP</strong></span>
        <span><Stamp size={15} /> Seal a pack order <strong>big payout</strong></span>
        <span><Gift size={15} /> Dig chests <strong>shards &amp; loot</strong></span>
        <span><Sparkles size={15} /> Rarer finds give <strong>bigger rewards</strong></span>
      </div>

      <div className="section-head badges-head">
        <div>
          <span className="kicker"><Trophy size={14} /> BADGE CASE</span>
          <h2>{unlockedCount} of {ACHIEVEMENTS.length} unlocked</h2>
        </div>
        <p>Badges unlock on their own and add XP and shards to your stash.</p>
      </div>

      <div className="badge-grid">
        {ACHIEVEMENTS.map((def) => {
          const unlocked = profile.achievements.includes(def.id);
          const progress = achievementProgress(profile, def);
          const Icon = ACHIEVEMENT_ICONS[def.icon];
          return (
            <article key={def.id} className={`badge-card ${unlocked ? 'is-unlocked' : ''}`}>
              <span className="badge-icon"><Icon size={22} /></span>
              <div className="badge-copy">
                <div className="badge-title-row">
                  <h3>{def.title}</h3>
                  {unlocked && <span className="unlocked-pill"><Check size={12} /> Unlocked</span>}
                </div>
                <p>{def.description}</p>
                {!unlocked && (
                  <div className="badge-progress">
                    <div className="meter"><i style={{ width: `${progress.ratio * 100}%` }} /></div>
                    <span>{progress.value} / {progress.target}</span>
                  </div>
                )}
                <span className="badge-reward">+{def.xp} XP · +{def.shards} shards</span>
              </div>
            </article>
          );
        })}
      </div>

      <div className="quests-footer">
        <button type="button" className="btn btn-lime" onClick={onGoDig}>
          <Headphones size={17} /> Back to digging
        </button>
      </div>
    </section>
  );
}
