import {
  Check,
  Disc3,
  ExternalLink,
  Gem,
  Gift,
  LoaderCircle,
  Pause,
  Play,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import type { MysteryPick } from '../lib/api';
import type { CrateKind } from '../lib/types';
import {
  RARITY_META,
  VIBES,
  canExportWav,
  formatDuration,
  licenseLabel,
  rarityFor,
  sourceLabel,
  vibeFor,
} from '../lib/util';
import { VIBE_ICONS } from './IconSets';
import { Modal } from './Modal';
import { Waveform } from './Waveform';
import { CrateArt } from './CrateArt';

export type RevealPhase = 'fetching' | 'shaking' | 'revealed';

interface CrateRevealModalProps {
  phase: RevealPhase;
  pick: MysteryPick | null;
  kind: CrateKind;
  shards: number;
  saved: boolean;
  isPlaying: boolean;
  /** Shard price for one more crate of the same kind today (includes any daily deal). */
  anotherCost: number;
  onClose: () => void;
  onPlay: () => void;
  onSave: () => void;
  onOpenAnother: () => void;
}

export function CrateRevealModal({
  phase,
  pick,
  kind,
  shards,
  saved,
  isPlaying,
  anotherCost,
  onClose,
  onPlay,
  onSave,
  onOpenAnother,
}: CrateRevealModalProps) {
  const revealed = phase === 'revealed' && pick !== null;
  const isDaily = kind === 'daily';
  const isRare = kind === 'rare';
  const crateName = isDaily ? 'Daily Mystery Crate' : isRare ? 'Rare Crate' : 'Mystery Crate';

  if (!revealed) {
    return (
      <Modal onClose={onClose} dismissible={false} labelledBy="crate-reveal-title" className="modal-reveal">
        <div className={`reveal-loading ${phase === 'shaking' ? 'is-shaking' : 'is-fetching'}`}>
          <div className="reveal-crate-wrap">
            <div className="reveal-glow" aria-hidden="true" />
            <CrateArt />
          </div>
          <span className="kicker"><Gift size={14} /> {crateName.toUpperCase()}</span>
          <h2 id="crate-reveal-title">
            {phase === 'fetching'
              ? 'Checking the back of the crate…'
              : isRare
                ? 'Hunting for a rare find…'
                : 'Something is rattling in there…'}
          </h2>
          <p>
            {phase === 'fetching'
              ? isRare
                ? 'Finding one Rare, Epic or Legendary sound.'
                : 'Finding one random sound from the library.'
              : 'Almost ready. Hold tight.'}
          </p>
          <div className="reveal-dots" aria-hidden="true"><span /><span /><span /></div>
        </div>
      </Modal>
    );
  }

  const sound = pick.sound;
  const rarity = rarityFor(sound.id);
  const vibe = vibeFor(sound);
  const VibeIcon = VIBE_ICONS[vibe];
  const wavReady = canExportWav(sound);
  const canAffordAnother = shards >= anotherCost;
  const tags = sound.tags.slice(0, 4);

  return (
    <Modal onClose={onClose} dismissible labelledBy="crate-reveal-title" className="modal-reveal">
      <div className="reveal-result" data-vibe={vibe} data-rarity={rarity}>
        <div className="reveal-rays" aria-hidden="true" />
        <button type="button" className="modal-x" onClick={onClose} aria-label="Close crate" title="Close">
          <X size={20} />
        </button>

        <span className="kicker reveal-kicker">
          <Sparkles size={14} /> {isDaily ? 'DAILY CRATE' : isRare ? 'RARE CRATE' : 'MYSTERY CRATE'} · {pick.theme.label.toUpperCase()}
        </span>

        <div className="reveal-card">
          <div className="reveal-card-art">
            <div className="reveal-card-top">
              <span className="vibe-badge"><VibeIcon size={14} /> {VIBES[vibe].label}</span>
              <span className="rarity-pill">{RARITY_META[rarity].label}</span>
            </div>
            <div className="reveal-disc" aria-hidden="true"><Disc3 size={112} /></div>
            <Waveform seed={sound.id} bars={42} playing={isPlaying} />
            <span className="duration-chip">{formatDuration(sound.durationMs)}</span>
          </div>
          <div className="reveal-card-body">
            <h2 id="crate-reveal-title">{sound.title}</h2>
            <p className="card-creator">by <span>{sound.creator}</span></p>
            <p className="reveal-meta">
              {sourceLabel(sound.source)} <span className="dot">·</span> {licenseLabel(sound.license, sound.licenseVersion)}
            </p>
            {tags.length > 0 && (
              <div className="card-tags">
                {tags.map((tag) => <span key={tag} className="tag">#{tag}</span>)}
              </div>
            )}
            <p className="reveal-blurb">
              <strong>{RARITY_META[rarity].label}:</strong> {RARITY_META[rarity].blurb}{' '}
              Rarity is a collectible style, not an audio quality score.
            </p>
          </div>
        </div>

        <div className="reveal-actions">
          <button type="button" className="btn btn-lime" onClick={onPlay}>
            {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
            {isPlaying ? 'Pause' : 'Play it'}
          </button>
          {wavReady && (
            <button
              type="button"
              className={`btn btn-outline ${saved ? 'is-saved' : ''}`}
              onClick={onSave}
              disabled={saved}
            >
              {saved ? <Check size={18} /> : <Plus size={18} />}
              {saved ? 'In your crate' : 'Save to crate'}
            </button>
          )}
        </div>

        <div className="reveal-links">
          <a href={sound.landingUrl || sound.url} target="_blank" rel="noreferrer noopener">
            <ExternalLink size={13} /> Source &amp; licence
          </a>
          <span>·</span>
          <button type="button" onClick={onClose}>Back to digging</button>
        </div>

        <div className="reveal-again">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onOpenAnother}
            disabled={!canAffordAnother}
            title={canAffordAnother ? 'Open another crate from the Shop' : `You need ${anotherCost} shards for another crate`}
          >
            <Gift size={17} /> {isRare ? 'Open another Rare Crate' : 'Open another'}{' '}
            <span className="cost"><Gem size={12} /> {anotherCost}</span>
          </button>
          <small>
            {canAffordAnother
              ? `${isRare ? 'Rare Crates' : 'Extra crates'} cost ${anotherCost} shards today. No real money, ever.`
              : `You have ${shards} ${shards === 1 ? 'shard' : 'shards'}. Earn more from quests, saves, chests and badges.`}
          </small>
        </div>
      </div>
    </Modal>
  );
}

export function CrateRevealSpinner() {
  return <LoaderCircle size={16} className="spin" />;
}
