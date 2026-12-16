import type { CSSProperties } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  LoaderCircle,
  Pause,
  Play,
  Plus,
  X,
} from 'lucide-react';
import type { AudioPlayerApi } from '../hooks/useAudioPlayer';
import {
  canExportWav,
  formatPlayerTime,
  sourceLabel,
  vibeFor,
} from '../lib/util';
import { VIBE_ICONS } from './IconSets';
import { Waveform } from './Waveform';

interface PlayerBarProps {
  player: AudioPlayerApi;
  inCrate: boolean;
  downloading: boolean;
  onSaveCurrent: () => void;
  onDownloadCurrent: () => void;
}

export function PlayerBar({ player, inCrate, downloading, onSaveCurrent, onDownloadCurrent }: PlayerBarProps) {
  const sound = player.current;
  if (!sound) return null;

  const vibe = vibeFor(sound);
  const VibeIcon = VIBE_ICONS[vibe];
  const wavReady = canExportWav(sound);
  const scrubMax = Math.max(0.1, player.duration > 0 ? player.duration : (sound.durationSec || 0.1));
  const clampedTime = Math.min(Math.max(0, player.currentTime), scrubMax);
  const percent = Math.min(100, (clampedTime / scrubMax) * 100);
  const sourceUrl = sound.landingUrl || sound.url;

  return (
    <section className="player-bar" data-vibe={vibe} aria-label="Sound player">
      <div className="player-inner">
        <div className="player-main">
          <button
            type="button"
            className="player-art"
            onClick={player.toggle}
            aria-label={player.isPlaying ? 'Pause preview' : 'Play preview'}
          >
            <VibeIcon size={23} />
          </button>

          <div className="player-info">
            <strong className="player-title" title={sound.title}>{sound.title}</strong>
            <span className={`player-sub ${player.error ? 'is-error' : ''}`} title={player.error ?? undefined}>
              {player.error ?? `${sound.creator} · ${sourceLabel(sound.source)}`}
            </span>
          </div>

          <button
            type="button"
            className="player-play"
            onClick={player.toggle}
            aria-label={player.isPlaying ? 'Pause' : 'Play'}
          >
            {player.isLoading ? (
              <LoaderCircle size={22} className="spin" />
            ) : player.isPlaying ? (
              <Pause size={22} fill="currentColor" />
            ) : (
              <Play size={22} fill="currentColor" />
            )}
          </button>

          <div className="player-wave" aria-hidden="true">
            <Waveform seed={sound.id} bars={26} playing={player.isPlaying} />
          </div>

          <div className="player-actions">
            {wavReady ? (
              <>
                <button
                  type="button"
                  className={`player-save ${inCrate ? 'is-saved' : ''}`}
                  onClick={onSaveCurrent}
                  disabled={inCrate}
                  title={inCrate ? 'Already in your crate' : 'Save this sound to your crate'}
                >
                  {inCrate ? <Check size={15} /> : <Plus size={15} />}
                  <span>{inCrate ? 'In crate' : 'Save'}</span>
                </button>
                <button
                  type="button"
                  className="player-icon-btn"
                  onClick={onDownloadCurrent}
                  disabled={downloading}
                  aria-label="Download this sound as a Circuit-ready WAV"
                  title="Download 48 kHz mono 16-bit WAV"
                >
                  {downloading ? <LoaderCircle size={17} className="spin" /> : <Download size={17} />}
                </button>
              </>
            ) : (
              <span className="player-stream-tag">Music stream</span>
            )}
            <a
              className="player-icon-btn"
              href={sourceUrl}
              target="_blank"
              rel="noreferrer noopener"
              aria-label="Open source and licence page"
              title="Open source and licence page"
            >
              <ExternalLink size={16} />
            </a>
            <button
              type="button"
              className="player-icon-btn player-close"
              onClick={player.stop}
              aria-label="Close player"
              title="Close player"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="player-progress">
          <span className="player-time">{formatPlayerTime(clampedTime)}</span>
          <input
            className="player-range"
            type="range"
            min={0}
            max={scrubMax}
            step={0.05}
            value={clampedTime}
            onChange={(event) => player.seek(Number(event.target.value))}
            aria-label="Seek in preview"
            style={{ '--progress': `${percent}%` } as CSSProperties}
          />
          <span className="player-time">{formatPlayerTime(scrubMax)}</span>
        </div>
      </div>
    </section>
  );
}
