import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowRight,
  AudioWaveform,
  Check,
  ChevronDown,
  ClipboardList,
  CloudRain,
  Disc3,
  Drum,
  Ear,
  Gem,
  Gift,
  Headphones,
  Info,
  LoaderCircle,
  Mic2,
  Radio,
  RotateCcw,
  Search,
  Sparkles,
  Stamp,
  Waves,
  WifiOff,
  X,
} from 'lucide-react';
import type { AudioPlayerApi } from '../hooks/useAudioPlayer';
import { useSoundSearch } from '../hooks/useSoundSearch';
import type { LengthFilter, SearchFilters, Sound, SourceFilter, UserProfile } from '../lib/types';
import {
  LENGTH_OPTIONS,
  LIBRARY_LABEL,
  SOURCE_OPTIONS,
} from '../lib/api';
import {
  AUDITION_REFILL_AMOUNT,
  AUDITION_REFILL_COST,
  PACK_ORDERS,
  PAID_CRATE_COST,
  auditionAllowance,
  auditionsLeft,
  freeCrateAvailable,
  isSoundRevealed,
  orderProgress,
  type OrderStep,
} from '../lib/game';
import { playSfx } from '../lib/sfx';
import {
  dayKey,
  formatCountdown,
  msUntilNextMidnight,
  sourceLabel,
} from '../lib/util';
import { CrateArt } from './CrateArt';
import { SoundCard } from './SoundCard';

interface DigViewProps {
  profile: UserProfile;
  player: AudioPlayerApi;
  downloading: Record<string, boolean>;
  onPlay: (sound: Sound) => void;
  onSave: (sound: Sound) => void;
  onDownload: (sound: Sound) => void;
  onOpenCrate: () => void;
  onBuyAuditions: () => void;
  onGoCrate: () => void;
  onDismissOnboarding: () => void;
}

interface FilterValues {
  source: SourceFilter;
  length: LengthFilter;
  commercial: boolean;
}

const DEFAULT_QUERY = 'drum one shot';
const DEFAULT_FILTERS: FilterValues = { source: 'freesound', length: 'any', commercial: false };

const QUICK_DIGS: { label: string; query: string; icon: LucideIcon; color: string }[] = [
  { label: 'Kicks', query: 'kick drum', icon: Drum, color: '#FFAD4D' },
  { label: 'Snares', query: 'snare', icon: Drum, color: '#FF8A6B' },
  { label: 'Hats', query: 'hi hat', icon: Disc3, color: '#F4CC58' },
  { label: '808s', query: '808 bass', icon: AudioWaveform, color: '#FF5D73' },
  { label: 'Stabs', query: 'synth stab', icon: Waves, color: '#C8FF3D' },
  { label: 'Pads', query: 'ambient pad', icon: Waves, color: '#5FC8FF' },
  { label: 'Loops', query: 'drum loop', icon: Radio, color: '#F4CC58' },
  { label: 'Percussion', query: 'percussion one shot', icon: Drum, color: '#45E0C1' },
  { label: 'Vinyl', query: 'vinyl crackle', icon: Disc3, color: '#B793FF' },
  { label: 'Rain', query: 'rain loop', icon: CloudRain, color: '#9EDB8A' },
  { label: 'Arcade', query: 'arcade game', icon: Sparkles, color: '#5FC8FF' },
  { label: 'Voices', query: 'vocal chop', icon: Mic2, color: '#FF8DB5' },
];

function sourceFilterLabel(source: SourceFilter): string {
  if (source === 'all') return 'all 3 sources';
  return sourceLabel(source);
}

function OrderChip({ label, step }: { label: string; step: OrderStep }) {
  return (
    <span className={`order-chip ${step.complete ? 'is-done' : ''}`}>
      {step.complete && <Check size={12} />}
      {label} <strong>{step.value}/{step.target}</strong>
    </span>
  );
}

function SkeletonCard() {
  return (
    <div className="skeleton-card" aria-hidden="true">
      <div className="skeleton-block sk-art" />
      <div className="sk-body">
        <div className="skeleton-block sk-line w75" />
        <div className="skeleton-block sk-line w45" />
        <div className="skeleton-block sk-line w60" />
      </div>
      <div className="skeleton-block sk-foot" />
    </div>
  );
}

export function DigView({
  profile,
  player,
  downloading,
  onPlay,
  onSave,
  onDownload,
  onOpenCrate,
  onBuyAuditions,
  onGoCrate,
  onDismissOnboarding,
}: DigViewProps) {
  const [filters, setFilters] = useState<FilterValues>(DEFAULT_FILTERS);
  const [input, setInput] = useState(DEFAULT_QUERY);
  const [active, setActive] = useState<SearchFilters>({ query: DEFAULT_QUERY, ...DEFAULT_FILTERS });
  const [searchHint, setSearchHint] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLElement>(null);
  const search = useSoundSearch(active);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) return;
      }
      if (document.querySelector('[aria-modal="true"]')) return;
      event.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const savedIds = useMemo(() => new Set(profile.crate.map((item) => item.id)), [profile.crate]);

  const today = dayKey(now);
  const freeCrate = freeCrateAvailable(profile, today) && profile.lastCrateDay !== today;
  const countdown = formatCountdown(msUntilNextMidnight(now));
  const canAffordExtra = profile.shards >= PAID_CRATE_COST;
  const auditions = auditionsLeft(profile);
  const allowance = auditionAllowance(profile);
  const canBuyAuditions = profile.shards >= AUDITION_REFILL_COST;
  const order = orderProgress(profile);

  const isDefault =
    active.query === DEFAULT_QUERY &&
    active.source === 'freesound' &&
    active.length === 'any' &&
    !active.commercial;
  const filtersDirty =
    filters.source !== DEFAULT_FILTERS.source ||
    filters.length !== DEFAULT_FILTERS.length ||
    filters.commercial !== DEFAULT_FILTERS.commercial;

  function scrollToResults() {
    window.setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = input.trim().replace(/\s+/g, ' ').slice(0, 100);
    if (!query) {
      setSearchHint('Type a sound to dig for, like “kick” or “rain”.');
      inputRef.current?.focus();
      return;
    }
    setSearchHint(null);
    setInput(query);
    const next: SearchFilters = { query, ...filters };
    if (JSON.stringify(next) === JSON.stringify(active)) search.retry();
    else setActive(next);
    playSfx('click', profile.uiSounds);
    scrollToResults();
  }

  function choosePrompt(prompt: { label: string; query: string }) {
    const nextFilters: FilterValues = { ...filters, source: 'freesound', length: 'any' };
    setFilters(nextFilters);
    setInput(prompt.query);
    setSearchHint(null);
    const next: SearchFilters = { query: prompt.query, ...nextFilters };
    if (JSON.stringify(next) === JSON.stringify(active)) search.retry();
    else setActive(next);
    playSfx('click', profile.uiSounds);
    scrollToResults();
  }

  function updateFilter(patch: Partial<FilterValues>) {
    const nextFilters = { ...filters, ...patch };
    setFilters(nextFilters);
    setActive({ ...active, ...nextFilters });
    setSearchHint(null);
    scrollToResults();
  }

  function resetFilters() {
    setFilters(DEFAULT_FILTERS);
    setActive({ ...active, ...DEFAULT_FILTERS });
    scrollToResults();
  }

  function clearInput() {
    setInput('');
    setSearchHint(null);
    inputRef.current?.focus();
  }

  const sourceText = sourceFilterLabel(active.source);
  const countText =
    search.totalCount >= 240 ? `the top ${search.totalCount}` : `${search.totalCount}`;

  const resultsSub = search.loading
    ? `Digging through the library for “${active.query}”…`
    : search.error
      ? 'The search paused before it could finish.'
      : search.sounds.length === 0
        ? `No matches for “${active.query}” from ${sourceText}.`
        : `Showing ${search.sounds.length} of ${countText} matches from ${sourceText}.`;

  return (
    <section className="dig-view">
      <div className="hero">
        <div className="hero-copy">
          <span className="kicker"><span className="pulse-dot" aria-hidden="true" /> SAMPLE DIGGING, GAMIFIED</span>
          <h1>
            Not every sound is <span className="hl">worth an audition.</span>
          </h1>
          <p>
            Dig through {LIBRARY_LABEL} openly licensed sounds. Sealed samples hide their rarity
            until you spend an audition on them. Keep the best in your crate and seal pack orders
            on the way to a Circuit Tracks pack.
          </p>
          <div className="hero-stats">
            <div><strong>{LIBRARY_LABEL}</strong><span>sounds indexed</span></div>
            <div><strong>64</strong><span>slots per pack</span></div>
            <div><strong>48 kHz</strong><span>WAV export</span></div>
          </div>
        </div>

        <div className={`daily-crate-card ${!freeCrate ? 'is-opened' : ''}`}>
          <div className="daily-crate-pattern" aria-hidden="true" />
          <div className="daily-crate-copy">
            <span className="kicker"><Gift size={14} /> DAILY MYSTERY CRATE</span>
            <h2>
              {freeCrate
                ? 'One sealed crate. All yours.'
                : canAffordExtra
                  ? 'Still room for one more?'
                  : 'Today’s crate is open.'}
            </h2>
            <p>
              {freeCrate
                ? 'A random real sample from the library, already revealed. No audition needed — keep it if it hits.'
                : canAffordExtra
                  ? 'Open a random extra crate for 25 shards. Every find is a real sample, already revealed.'
                  : 'Come back tomorrow for another free crate, or earn shards for an extra one.'}
            </p>
          </div>
          <div className="daily-crate-art" aria-hidden="true">
            <CrateArt />
          </div>
          <div className="daily-crate-actions">
            {freeCrate ? (
              <button type="button" className="btn btn-ink daily-crate-btn" onClick={onOpenCrate}>
                <Gift size={18} /> Open today’s crate <span className="free-tag">FREE</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-ink daily-crate-btn"
                onClick={onOpenCrate}
                disabled={!canAffordExtra}
                title={canAffordExtra ? 'Open an extra Mystery Crate' : 'You need 25 shards for another crate'}
              >
                <Gift size={18} /> Open another crate <span className="cost"><Gem size={13} /> {PAID_CRATE_COST}</span>
              </button>
            )}
            <small className="daily-crate-foot">
              {freeCrate
                ? `Next free crate in ${countdown}. Extra crates cost 25 shards.`
                : !canAffordExtra
                  ? `You have ${profile.shards} ${profile.shards === 1 ? 'shard' : 'shards'}. Earn more from quests and saves. Next free crate in ${countdown}.`
                  : `No real money, ever. Next free crate in ${countdown}.`}
            </small>
          </div>
        </div>
      </div>

      <div className="game-hud">
        <div className={`audition-card ${auditions === 0 ? 'is-empty' : ''}`}>
          <div className="audition-head">
            <span className="kicker"><Ear size={14} /> Auditions</span>
            <span className="audition-count" aria-live="polite">
              <strong>{auditions}</strong>
              <span> / {allowance} left today</span>
            </span>
          </div>
          <div className="audition-pips" role="img" aria-label={`${auditions} of ${allowance} auditions left today`}>
            {Array.from({ length: allowance }, (_, index) => (
              <span key={index} className={index < auditions ? 'is-full' : ''} />
            ))}
          </div>
          <p className="audition-copy">
            {auditions > 0
              ? 'Each new sound costs 1 audition. Replays are free. Rarity stays sealed until you listen.'
              : `Out of auditions. Free refill in ${countdown}.`}
          </p>
          <button
            type="button"
            className="btn btn-outline btn-sm audition-buy"
            onClick={onBuyAuditions}
            disabled={!canBuyAuditions}
            title={
              canBuyAuditions
                ? `Trade ${AUDITION_REFILL_COST} shards for ${AUDITION_REFILL_AMOUNT} more auditions today`
                : `You need ${AUDITION_REFILL_COST} shards. You have ${profile.shards}.`
            }
          >
            <Gem size={14} /> +{AUDITION_REFILL_AMOUNT} auditions <span className="audition-price">{AUDITION_REFILL_COST} shards</span>
          </button>
        </div>

        <div className={`order-card ${order ? (order.complete ? 'is-ready' : '') : 'is-legend'}`}>
          {order ? (
            <>
              <div className="order-head">
                <span className="kicker"><ClipboardList size={14} /> Pack order {order.order.tier} of {PACK_ORDERS.length}</span>
                <span className={`order-status ${order.complete ? 'is-ready' : ''}`}>
                  {order.complete ? 'Ready to seal' : 'In progress'}
                </span>
              </div>
              <h2>{order.order.title}</h2>
              <p>{order.order.blurb}</p>
              <div className="order-chips">
                <OrderChip label="Slots" step={order.slots} />
                <OrderChip label="Families" step={order.families} />
                <OrderChip label="Rare+" step={order.rarePlus} />
              </div>
              <div className="order-foot">
                <span className="order-reward-note">
                  Seal reward: <strong>+{order.order.xp} XP</strong> · <strong>+{order.order.shards} shards</strong>
                </span>
                <button
                  type="button"
                  className={`btn btn-sm ${order.complete ? 'btn-lime' : 'btn-ghost'}`}
                  onClick={onGoCrate}
                >
                  {order.complete ? 'Seal in Crate' : 'Open crate'}
                  {order.complete ? <Stamp size={15} /> : <ArrowRight size={15} />}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="order-head">
                <span className="kicker"><ClipboardList size={14} /> Pack orders</span>
                <span className="order-status is-ready">All {PACK_ORDERS.length} sealed</span>
              </div>
              <h2>Circuit Legend.</h2>
              <p>Every pack order is sealed. Keep polishing your crate and export your pack when it is ready.</p>
              <div className="order-foot">
                <button type="button" className="btn btn-ghost btn-sm" onClick={onGoCrate}>
                  Open crate <ArrowRight size={15} />
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {!profile.onboardingDismissed && (
        <div className="onboarding-strip">
          <span className="onboarding-icon"><Sparkles size={19} /></span>
          <div className="onboarding-copy">
            <strong>First time in the crate?</strong>
            <span>Sealed sounds hide their rarity. Press play to audition one (costs 1 of your daily auditions; replays are free). Save keepers for XP and shards, then seal pack orders in Crate.</span>
          </div>
          <button
            type="button"
            className="onboarding-close"
            onClick={onDismissOnboarding}
            aria-label="Dismiss getting started tips"
            title="Dismiss tips"
          >
            <X size={17} />
          </button>
        </div>
      )}

      <div className="dig-panel">
        <form className="search-row" onSubmit={handleSubmit} role="search">
          <div className={`search-box ${searchHint ? 'has-hint' : ''}`}>
            <Search size={21} aria-hidden="true" />
            <input
              ref={inputRef}
              type="search"
              value={input}
              onChange={(event) => {
                setInput(event.target.value);
                if (searchHint) setSearchHint(null);
              }}
              placeholder="Search 5.2M+ sounds — try “kick drum”, “rain”, “arcade”"
              aria-label="Search sounds"
              maxLength={100}
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="search"
            />
            {input && (
              <button type="button" className="search-clear" onClick={clearInput} aria-label="Clear search" title="Clear">
                <X size={17} />
              </button>
            )}
            <kbd className="search-kbd" title="Press / to jump to search">/</kbd>
          </div>
          <button type="submit" className="btn btn-lime search-submit">
            <Search size={18} /> Dig
          </button>
        </form>
        {searchHint && <p className="search-hint" role="status">{searchHint}</p>}

        <div className="prompt-row">
          <span className="prompt-label">Quick digs</span>
          <div className="prompt-chips">
            {QUICK_DIGS.map((prompt) => {
              const Icon = prompt.icon;
              return (
                <button
                  key={prompt.label}
                  type="button"
                  className={`prompt-chip ${active.query === prompt.query ? 'is-active' : ''}`}
                  onClick={() => choosePrompt(prompt)}
                >
                  <Icon size={14} style={{ color: prompt.color }} />
                  {prompt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="filter-row">
          <div className="filter-field">
            <label htmlFor="filter-source">Source</label>
            <div className="select-wrap">
              <select
                id="filter-source"
                value={filters.source}
                onChange={(event) => updateFilter({ source: event.target.value as SourceFilter })}
              >
                {SOURCE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
              <ChevronDown size={15} aria-hidden="true" />
            </div>
          </div>

          <div className="filter-field">
            <label htmlFor="filter-length">Length</label>
            <div className="select-wrap">
              <select
                id="filter-length"
                value={filters.length}
                onChange={(event) => updateFilter({ length: event.target.value as LengthFilter })}
              >
                {LENGTH_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
              <ChevronDown size={15} aria-hidden="true" />
            </div>
          </div>

          <label className="check-filter" title="Only show sounds whose licence allows commercial use and remixing.">
            <input
              type="checkbox"
              checked={filters.commercial}
              onChange={(event) => updateFilter({ commercial: event.target.checked })}
            />
            <span className="check-ui" aria-hidden="true"><span /></span>
            Commercial use + remix OK
          </label>

          {filtersDirty && (
            <button type="button" className="text-btn filter-reset" onClick={resetFilters}>
              <RotateCcw size={14} /> Reset filters
            </button>
          )}

          <span className="filter-note">
            {filters.source === 'jamendo'
              ? 'Jamendo is music streaming only. Pick Freesound for Circuit-ready samples.'
              : 'WAV export works for Freesound and Wikimedia previews.'}
          </span>
        </div>
      </div>

      <section className="results" ref={resultsRef} aria-labelledby="results-title" aria-busy={search.loading}>
        <div className="results-head">
          <div>
            <span className="kicker">
              <Headphones size={14} /> {search.loading ? 'DIGGING…' : search.error ? 'SEARCH PAUSED' : 'SOUND BOARD'}
            </span>
            <h2 id="results-title">
              {isDefault ? 'Fresh digs' : <>Digs for <span>“{active.query}”</span></>}
            </h2>
            <p className="results-sub">{resultsSub}</p>
          </div>
          {!search.loading && !search.error && search.sounds.length > 0 && (
            <span className="results-count">{search.sounds.length} shown</span>
          )}
        </div>

        {search.loading ? (
          <div className="sound-grid">
            {Array.from({ length: 8 }, (_, index) => <SkeletonCard key={index} />)}
          </div>
        ) : search.error ? (
          <div className="state-panel" role="alert">
            <span className="state-icon"><WifiOff size={28} /></span>
            <h3>Couldn’t reach the sound library.</h3>
            <p>{search.error}</p>
            <button type="button" className="btn btn-lime" onClick={search.retry}>
              <LoaderCircle size={17} /> Try again
            </button>
          </div>
        ) : search.sounds.length === 0 ? (
          <div className="state-panel state-empty">
            <div className="state-art" aria-hidden="true"><CrateArt /></div>
            <h3>No sounds in this corner of the crate.</h3>
            <p>Try a broader phrase, switch the source, or loosen a filter. Every search digs through millions of files.</p>
            <div className="state-actions">
              {filters.commercial && (
                <button type="button" className="btn btn-lime" onClick={() => updateFilter({ commercial: false })}>
                  Include all licences
                </button>
              )}
              {filters.source !== 'all' && (
                <button type="button" className={`btn ${filters.commercial ? 'btn-outline' : 'btn-lime'}`} onClick={() => updateFilter({ source: 'all' })}>
                  Search all 3 sources
                </button>
              )}
              {filters.length !== 'any' && (
                <button type="button" className="btn btn-outline" onClick={() => updateFilter({ length: 'any' })}>
                  Try any length
                </button>
              )}
              <button type="button" className="btn btn-ghost" onClick={() => choosePrompt({ label: 'Loops', query: 'drum loop' })}>
                Try “drum loop”
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="sound-grid">
              {search.sounds.map((sound, index) => {
                const isCurrent = player.current?.id === sound.id && player.current?.url === sound.url;
                return (
                  <SoundCard
                    key={sound.id}
                    sound={sound}
                    index={index}
                    saved={savedIds.has(sound.id)}
                    playing={Boolean(isCurrent && player.isPlaying)}
                    loadingPlay={Boolean(isCurrent && player.isLoading)}
                    downloading={Boolean(downloading[sound.id])}
                    revealed={isSoundRevealed(profile, sound.id)}
                    auditionsLeft={auditions}
                    onPlay={onPlay}
                    onSave={onSave}
                    onDownload={onDownload}
                  />
                );
              })}
            </div>

            <div className="load-more-wrap">
              {search.moreError && (
                <p className="more-error" role="alert">
                  {search.moreError}{' '}
                  <button type="button" className="text-btn" onClick={search.loadMore}>Try again</button>
                </p>
              )}
              {search.hasMore ? (
                <button
                  type="button"
                  className="btn btn-outline load-more-btn"
                  onClick={search.loadMore}
                  disabled={search.loadingMore}
                >
                  {search.loadingMore ? (
                    <><LoaderCircle size={18} className="spin" /> Digging deeper…</>
                  ) : (
                    <>Dig deeper <ChevronDown size={18} /> <span>Next 20</span></>
                  )}
                </button>
              ) : (
                <p className="end-note">End of this dig. Try another phrase or switch sources to go further.</p>
              )}
            </div>
          </>
        )}

        <p className="library-note">
          <Info size={14} />
          <span>
            Live results from Openverse’s index of {LIBRARY_LABEL} audio files (Freesound, Wikimedia Commons,
            Jamendo). Each search shows up to 240 top matches. New Freesound and Wikimedia sounds cost 1 audition to
            reveal; Jamendo is always free to stream. WAV export works for Freesound and Wikimedia previews.
          </span>
        </p>
      </section>
    </section>
  );
}
