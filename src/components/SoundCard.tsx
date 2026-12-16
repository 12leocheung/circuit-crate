import type { CSSProperties } from 'react';
import {
  ArrowUpRight,
  Check,
  Download,
  Ear,
  ExternalLink,
  LoaderCircle,
  Lock,
  Pause,
  Play,
  Plus,
} from 'lucide-react';
import type { Sound } from '../lib/types';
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
import { Waveform } from './Waveform';

interface SoundCardProps {
  sound: Sound;
  saved: boolean;
  playing: boolean;
  loadingPlay: boolean;
  downloading: boolean;
  /** False while the sound is still sealed (not heard, opened or saved yet). */
  revealed: boolean;
  auditionsLeft: number;
  onPlay: (sound: Sound) => void;
  onSave: (sound: Sound) => void;
  onDownload: (sound: Sound) => void;
  index: number;
}

export function SoundCard({
  sound,
  saved,
  playing,
  loadingPlay,
  downloading,
  revealed,
  auditionsLeft,
  onPlay,
  onSave,
  onDownload,
  index,
}: SoundCardProps) {
  const rarity = rarityFor(sound.id);
  const vibe = vibeFor(sound);
  const VibeIcon = VIBE_ICONS[vibe];
  const wavReady = canExportWav(sound);
  const sealed = wavReady && !revealed;
  const canAudition = auditionsLeft > 0;
  const tags = sound.tags.slice(0, 3);
  const sourceUrl = sound.landingUrl || sound.url;
  const style = { '--i': Math.min(index, 11) } as CSSProperties;
  const playLabel = playing
    ? `Pause ${sound.title}`
    : sealed
      ? `Audition ${sound.title}. Costs 1 audition.`
      : `Play ${sound.title}`;

  return (
    <article
      className={`sound-card ${playing ? 'is-playing' : ''} ${sealed ? 'is-sealed' : ''} ${sealed && !canAudition ? 'is-locked' : ''}`}
      data-vibe={vibe}
      data-rarity={sealed ? 'unknown' : wavReady ? rarity : 'stream'}
      style={style}
    >
      <div className="card-art">
        <div className="card-art-halo" aria-hidden="true" />
        <div className="card-top">
          <span className="vibe-badge">
            <VibeIcon size={14} />
            {VIBES[vibe].label}
          </span>
          {sealed ? (
            <span className="rarity-pill rarity-sealed" title="Rarity is sealed until you audition this sound.">
              <Lock size={10} /> Sealed
            </span>
          ) : wavReady ? (
            <span
              className="rarity-pill rarity-pop"
              title={`${RARITY_META[rarity].label}: ${RARITY_META[rarity].blurb} Rarity is a collectible style, not an audio quality score.`}
            >
              {RARITY_META[rarity].label}
            </span>
          ) : (
            <span className="rarity-pill rarity-stream" title="Jamendo is music streaming only. It cannot be saved to the crate.">
              Stream only
            </span>
          )}
        </div>
        <Waveform seed={sound.id} bars={34} playing={playing} />
        <div className="card-art-foot">
          <span className="duration-chip">{formatDuration(sound.durationMs)}</span>
          <button
            type="button"
            className={`card-play ${playing ? 'is-playing' : ''} ${sealed ? 'is-audition' : ''}`}
            onClick={() => onPlay(sound)}
            aria-label={playLabel}
            aria-pressed={playing}
            title={sealed ? (canAudition ? 'Audition this sound (costs 1 audition)' : 'Out of auditions for today') : undefined}
          >
            {loadingPlay ? (
              <LoaderCircle size={22} className="spin" />
            ) : playing ? (
              <Pause size={21} fill="currentColor" />
            ) : (
              <Play size={21} fill="currentColor" />
            )}
            {sealed && !playing && !loadingPlay && (
              <span className="audition-tag" aria-hidden="true">1</span>
            )}
          </button>
        </div>
      </div>

      <div className="card-body">
        <h3 className="card-title" title={sound.title}>
          {sound.title}
        </h3>
        <p className="card-creator" title={sound.creator}>
          by <span>{sound.creator}</span>
        </p>
        <p className="card-meta">
          <span>{sourceLabel(sound.source)}</span>
          <span className="dot">·</span>
          <span>{licenseLabel(sound.license, sound.licenseVersion)}</span>
        </p>
        <div className="card-tags">
          {tags.map((tag) => (
            <span key={tag} className="tag">
              #{tag}
            </span>
          ))}
        </div>
      </div>

      <div className="card-actions">
        {wavReady ? (
          <>
            {sealed ? (
              <button
                type="button"
                className={`btn-card-save btn-card-audition ${canAudition ? '' : 'is-empty'}`}
                onClick={() => onPlay(sound)}
                title={
                  canAudition
                    ? 'Audition this sound and reveal its rarity. Costs 1 audition.'
                    : 'Out of auditions. Trade shards for +5 in the audition bar.'
                }
              >
                {loadingPlay ? (
                  <LoaderCircle size={16} className="spin" />
                ) : canAudition ? (
                  <Ear size={16} />
                ) : (
                  <Lock size={15} />
                )}
                {canAudition ? 'Audition' : 'No auditions'}
                {canAudition && <span className="audition-cost">1</span>}
              </button>
            ) : (
              <button
                type="button"
                className={`btn-card-save ${saved ? 'is-saved' : ''}`}
                onClick={() => onSave(sound)}
                disabled={saved}
                title={saved ? 'Already in your crate' : 'Save to crate. You earn XP and shards, more for rarer finds.'}
              >
                {saved ? <Check size={16} /> : <Plus size={16} />}
                {saved ? 'In crate' : 'Add to crate'}
              </button>
            )}
            {!sealed && (
              <button
                type="button"
                className="icon-action"
                onClick={() => onDownload(sound)}
                disabled={downloading}
                aria-label={`Download ${sound.title} as a Circuit-ready WAV`}
                title="Download 48 kHz mono 16-bit WAV (made in your browser)"
              >
                {downloading ? <LoaderCircle size={17} className="spin" /> : <Download size={17} />}
              </button>
            )}
            <a
              className="icon-action"
              href={sourceUrl}
              target="_blank"
              rel="noreferrer noopener"
              aria-label={`Open source and licence for ${sound.title}`}
              title="Open source and licence page"
            >
              <ExternalLink size={16} />
            </a>
          </>
        ) : (
          <>
            <a
              className="btn-card-save btn-card-open"
              href={sound.url}
              target="_blank"
              rel="noreferrer noopener"
              title="Jamendo music streams at the source. Open the audio to save it from there."
            >
              <ArrowUpRight size={16} />
              Open audio
            </a>
            <a
              className="icon-action"
              href={sound.landingUrl || sound.url}
              target="_blank"
              rel="noreferrer noopener"
              aria-label={`Open source and licence for ${sound.title}`}
              title="Open source and licence page"
            >
              <ExternalLink size={16} />
            </a>
          </>
        )}
      </div>
    </article>
  );
}
