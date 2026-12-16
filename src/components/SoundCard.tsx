import type { CSSProperties } from 'react';
import {
  ArrowUpRight,
  Check,
  Download,
  ExternalLink,
  LoaderCircle,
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
  onPlay,
  onSave,
  onDownload,
  index,
}: SoundCardProps) {
  const rarity = rarityFor(sound.id);
  const vibe = vibeFor(sound);
  const VibeIcon = VIBE_ICONS[vibe];
  const wavReady = canExportWav(sound);
  const tags = sound.tags.slice(0, 3);
  const sourceUrl = sound.landingUrl || sound.url;
  const style = { '--i': Math.min(index, 11) } as CSSProperties;

  return (
    <article
      className={`sound-card ${playing ? 'is-playing' : ''}`}
      data-vibe={vibe}
      data-rarity={rarity}
      style={style}
    >
      <div className="card-art">
        <div className="card-art-halo" aria-hidden="true" />
        <div className="card-top">
          <span className="vibe-badge">
            <VibeIcon size={14} />
            {VIBES[vibe].label}
          </span>
          <span
            className="rarity-pill"
            title={`${RARITY_META[rarity].label}: ${RARITY_META[rarity].blurb} Rarity is a collectible style, not an audio quality score.`}
          >
            {RARITY_META[rarity].label}
          </span>
        </div>
        <Waveform seed={sound.id} bars={34} playing={playing} />
        <div className="card-art-foot">
          <span className="duration-chip">{formatDuration(sound.durationMs)}</span>
          <button
            type="button"
            className={`card-play ${playing ? 'is-playing' : ''}`}
            onClick={() => onPlay(sound)}
            aria-label={playing ? `Pause ${sound.title}` : `Play ${sound.title}`}
            aria-pressed={playing}
          >
            {loadingPlay ? (
              <LoaderCircle size={22} className="spin" />
            ) : playing ? (
              <Pause size={21} fill="currentColor" />
            ) : (
              <Play size={21} fill="currentColor" />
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
