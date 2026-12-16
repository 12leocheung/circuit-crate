import { useMemo } from 'react';
import { hashString, mulberry32 } from '../lib/util';

interface WaveformProps {
  seed: string;
  bars?: number;
  playing?: boolean;
  className?: string;
}

/** A deterministic waveform graphic generated from a sound's ID. */
export function Waveform({ seed, bars = 34, playing = false, className = '' }: WaveformProps) {
  const heights = useMemo(() => {
    const rng = mulberry32(hashString(`wave:${seed}`));
    return Array.from({ length: bars }, (_, index) => {
      const position = (index + 0.5) / bars;
      const envelope = 0.4 + 0.38 * Math.sin(position * Math.PI);
      const jitter = 0.32 + rng() * 0.68;
      const spike = rng() > 0.84 ? 0.22 : 0;
      return Math.max(0.14, Math.min(1, envelope * jitter + spike));
    });
  }, [seed, bars]);

  return (
    <div className={`waveform ${playing ? 'is-playing' : ''} ${className}`} aria-hidden="true">
      {heights.map((height, index) => (
        <span
          key={index}
          className="wave-bar"
          style={{
            height: `${Math.round(height * 100)}%`,
            animationDelay: `${(index % 8) * 0.07}s`,
            animationDuration: `${0.52 + (index % 5) * 0.1}s`,
          }}
        />
      ))}
    </div>
  );
}
