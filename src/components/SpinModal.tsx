import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Clover, Crown, Ear, Gem, Gift, Sparkles, Star, X, Zap } from 'lucide-react';
import type { ChestTier } from '../lib/types';
import type { SpinReward } from '../lib/game';
import { playSfx } from '../lib/sfx';
import { celebrate } from '../hooks/useGame';
import { Modal } from './Modal';

type SpinSymbol = 'shards' | 'xp' | 'auditions' | 'chest' | 'golden' | 'jackpot';

const SYMBOL_ICONS: Record<SpinSymbol, typeof Gem> = {
  shards: Gem,
  xp: Zap,
  auditions: Ear,
  chest: Gift,
  golden: Star,
  jackpot: Crown,
};

const SPIN_BASE: SpinSymbol[] = [
  'shards', 'xp', 'auditions', 'chest', 'shards', 'xp', 'golden', 'auditions', 'shards', 'xp',
  'chest', 'auditions', 'shards', 'xp', 'golden', 'auditions', 'shards', 'xp',
];
const TARGET_INDEX = SPIN_BASE.length;
const REEL_DURATIONS = [1250, 1600, 1950];

function symbolFor(reward: SpinReward): SpinSymbol {
  if (reward.jackpot) return 'jackpot';
  if (reward.kind === 'chest') return reward.chestTier === 'golden' ? 'golden' : 'chest';
  return reward.kind;
}

function Reel({ index, symbol, stopped, landed }: { index: number; symbol: SpinSymbol; stopped: boolean; landed: boolean }) {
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

interface SpinModalProps {
  reward: SpinReward;
  uiSounds: boolean;
  onCollect: () => void;
  onOpenChest: (tier: ChestTier) => void;
}

export function SpinModal({ reward, uiSounds, onCollect, onOpenChest }: SpinModalProps) {
  const reduced =
    typeof window !== 'undefined' && (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  const [stopped, setStopped] = useState(reduced ? 3 : 0);
  const [landed, setLanded] = useState(reduced);
  const soundRef = useRef(uiSounds);
  soundRef.current = uiSounds;
  const rewardRef = useRef(reward);
  rewardRef.current = reward;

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
    if (!reduced) {
      if (win.jackpot || win.chestTier === 'golden') celebrate('big');
      else if (win.chestTier === 'standard') celebrate('medium');
      else celebrate('small');
    }
  }, [landed, reduced]);

  const symbol = symbolFor(reward);
  const RewardIcon = SYMBOL_ICONS[symbol];
  const plainLabel = reward.label.replace('JACKPOT · ', '');
  const golden = reward.chestTier === 'golden';
  const chestWin = landed && reward.kind === 'chest' && reward.chestTier;
  const heading = !landed ? 'Spinning the reels…' : reward.jackpot ? 'JACKPOT!' : 'Three of a kind!';

  return (
    <Modal
      onClose={landed ? onCollect : undefined}
      dismissible={landed}
      labelledBy="spin-title"
      className={`modal-slot ${golden ? 'modal-slot-golden' : ''}`}
    >
      <div
        className={`slot-machine ${golden ? 'is-golden' : ''} ${landed ? 'is-won' : ''} ${
          landed && reward.jackpot ? 'is-jackpot' : ''
        }`}
      >
        <div className="slot-bulbs" aria-hidden="true">
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i} style={{ '--i': i } as CSSProperties} />
          ))}
        </div>

        <div className="slot-head">
          <span className="slot-spin-icon" aria-hidden="true"><Clover size={36} /></span>
          <div className="slot-head-copy">
            <span className="kicker">
              <Sparkles size={14} /> DAILY LUCKY SPIN
            </span>
            <h2 id="spin-title">{heading}</h2>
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
          {landed ? `You won ${plainLabel}.` : 'Spinning the daily reel.'}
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

        <div className="slot-actions">
          <button type="button" className="btn btn-lime slot-collect" onClick={onCollect} disabled={!landed}>
            {landed ? 'Take the loot' : 'Spinning…'}
          </button>
          {chestWin && reward.chestTier && (
            <button type="button" className="btn btn-outline" onClick={() => onOpenChest(reward.chestTier as ChestTier)}>
              Open chest now
            </button>
          )}
        </div>
        {landed && (
          <small className="slot-note">
            {chestWin
              ? 'The chest is in your chest shelf in the Shop.'
              : 'Your loot is already in your stash. Come back tomorrow for another free spin.'}
          </small>
        )}
        {landed && (
          <button type="button" className="modal-x slot-x" onClick={onCollect} aria-label="Close spin result">
            <X size={20} />
          </button>
        )}
      </div>
    </Modal>
  );
}
