import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Crown, Ear, Gem, Sparkles, Star, Trophy, X, Zap } from 'lucide-react';
import type { ChestTier } from '../lib/types';
import type { AchievementDef, ChestReward } from '../lib/game';
import { playSfx } from '../lib/sfx';
import { celebrate } from '../hooks/useGame';
import { Modal } from './Modal';
import { ChestArt } from './ChestArt';

type ReelSymbol = 'shards' | 'xp' | 'auditions' | 'jackpot';

const SYMBOL_ICONS: Record<ReelSymbol, typeof Gem> = {
  shards: Gem,
  xp: Zap,
  auditions: Ear,
  jackpot: Crown,
};

const SPIN_BASE: ReelSymbol[] = [
  'shards', 'xp', 'auditions', 'shards', 'xp', 'jackpot',
  'auditions', 'shards', 'xp', 'auditions', 'shards', 'xp',
  'auditions', 'jackpot', 'shards', 'xp', 'auditions',
];
const TARGET_INDEX = SPIN_BASE.length;
const REEL_DURATIONS = [1150, 1500, 1850];

function Reel({ index, symbol, stopped, landed }: { index: number; symbol: ReelSymbol; stopped: boolean; landed: boolean }) {
  const offset = index % SPIN_BASE.length;
  const strip = [...SPIN_BASE.slice(offset), ...SPIN_BASE.slice(0, offset), symbol];
  const style = {
    '--reel-end': `calc(var(--slot-cell) * ${-TARGET_INDEX})`,
    '--spin-dur': `${REEL_DURATIONS[index]}ms`,
  } as CSSProperties;

  return (
    <div className={`slot-reel ${stopped ? 'is-stopped' : 'is-spinning'} ${landed ? 'is-final' : ''}`} aria-hidden="true">
      <div className="slot-strip" style={style}>
        {strip.map((item, cellIndex) => {
          const Icon = SYMBOL_ICONS[item];
          return (
            <span key={cellIndex} className={`slot-cell slot-cell-${item}`}>
              <Icon size={36} strokeWidth={2.3} />
            </span>
          );
        })}
      </div>
    </div>
  );
}

interface ChestSlotModalProps {
  tier: ChestTier;
  reward: ChestReward;
  unlocked: AchievementDef[];
  remaining: { standard: number; golden: number };
  uiSounds: boolean;
  onCollect: () => void;
  onNext: () => void;
}

export function ChestSlotModal({
  tier,
  reward,
  unlocked,
  remaining,
  uiSounds,
  onCollect,
  onNext,
}: ChestSlotModalProps) {
  const reduced =
    typeof window !== 'undefined' && (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  const [stopped, setStopped] = useState(reduced ? 3 : 0);
  const [landed, setLanded] = useState(reduced);
  const soundRef = useRef(uiSounds);
  soundRef.current = uiSounds;
  const rewardRef = useRef(reward);
  rewardRef.current = reward;
  const tierRef = useRef(tier);
  tierRef.current = tier;

  useEffect(() => {
    if (reduced) return;
    const timers: number[] = REEL_DURATIONS.map((ms, index) =>
      window.setTimeout(() => {
        setStopped(index + 1);
        playSfx('tick', soundRef.current);
      }, ms),
    );
    timers.push(
      window.setTimeout(() => setLanded(true), REEL_DURATIONS[REEL_DURATIONS.length - 1] + 160),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [reduced]);

  useEffect(() => {
    if (landed || reduced) return;
    const ticker = window.setInterval(() => playSfx('tick', soundRef.current), 100);
    return () => window.clearInterval(ticker);
  }, [landed, reduced]);

  useEffect(() => {
    if (!landed) return;
    const win = rewardRef.current;
    playSfx(win.jackpot ? 'jackpot' : 'reward', soundRef.current);
    if (!reduced) celebrate(win.jackpot ? 'big' : tierRef.current === 'golden' ? 'medium' : 'small');
  }, [landed, reduced]);

  const symbol: ReelSymbol = reward.jackpot ? 'jackpot' : reward.kind;
  const RewardIcon = SYMBOL_ICONS[symbol];
  const total = remaining.standard + remaining.golden;
  const plainLabel = reward.label.replace('JACKPOT · ', '');
  const heading = !landed ? 'Spinning the reels…' : reward.jackpot ? 'JACKPOT!' : 'Three of a kind!';

  return (
    <Modal
      onClose={landed ? onCollect : undefined}
      dismissible={landed}
      labelledBy="slot-title"
      className={`modal-slot ${tier === 'golden' ? 'modal-slot-golden' : ''}`}
    >
      <div
        className={`slot-machine ${tier === 'golden' ? 'is-golden' : ''} ${landed ? 'is-won' : ''} ${
          landed && reward.jackpot ? 'is-jackpot' : ''
        }`}
      >
        <div className="slot-bulbs" aria-hidden="true">
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i} style={{ '--i': i } as CSSProperties} />
          ))}
        </div>

        <div className="slot-head">
          <ChestArt tier={tier} className="slot-chest-art" />
          <div className="slot-head-copy">
            <span className="kicker">
              <Sparkles size={14} /> {tier === 'golden' ? 'GOLDEN CHEST' : 'CHEST'}
            </span>
            <h2 id="slot-title">{heading}</h2>
          </div>
        </div>

        <div className="slot-window">
          <div className="slot-reels">
            {[0, 1, 2].map((index) => (
              <Reel key={index} index={index} symbol={symbol} stopped={stopped > index} landed={landed} />
            ))}
          </div>
        </div>

        <p className="slot-live" aria-live="polite">
          {landed ? `You won ${plainLabel}.` : 'Spinning the chest reels.'}
        </p>

        <div className={`slot-result ${landed ? 'is-shown' : ''}`}>
          {landed ? (
            <>
              <span className="slot-result-icon">
                <RewardIcon size={22} />
              </span>
              <strong>{plainLabel}</strong>
              {reward.jackpot && (
                <span className="slot-jackpot-tag">
                  <Star size={12} fill="currentColor" /> Jackpot
                </span>
              )}
            </>
          ) : (
            <strong className="slot-result-wait">???</strong>
          )}
        </div>

        {landed && unlocked.length > 0 && (
          <div className="slot-badges">
            {unlocked.map((def) => (
              <span key={def.id} className="slot-badge">
                <Trophy size={13} /> Badge unlocked: {def.title}
              </span>
            ))}
          </div>
        )}

        <div className="slot-actions">
          <button type="button" className="btn btn-lime slot-collect" onClick={onCollect} disabled={!landed}>
            {landed ? 'Take the loot' : 'Spinning…'}
          </button>
          {landed && total > 0 && (
            <button type="button" className="btn btn-outline" onClick={onNext}>
              Open next chest ({total})
            </button>
          )}
        </div>
        {landed && <small className="slot-note">Your loot is already in your stash.</small>}
        {landed && (
          <button type="button" className="modal-x slot-x" onClick={onCollect} aria-label="Close chest">
            <X size={20} />
          </button>
        )}
      </div>
    </Modal>
  );
}
