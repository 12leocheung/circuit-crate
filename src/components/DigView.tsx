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
  ShoppingBag,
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
  CHEST_BASE_CHANCE,
  CHEST_HARD_PITY,
  CHEST_PITY_STEP,
  PACK_ORDERS,
  auditionAllowance,
  auditionsLeft,
  chestDropCap,
  chestsFoundToday,
  chestsWaiting,
  freeCrateAvailable,
  isSoundRevealed,
  orderProgress,
  refillLimit,
  refillPrice,
  refillsLeftToday,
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
import { ChestArt } from './ChestArt';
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
  onGoShop: () => void;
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

function OrderChip({ label, step, title }: { label: string; step: OrderStep; title: string }) {
  return (
    <span className={`order-chip ${step.complete ? 'is-done' : ''}`} title={title}>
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
  onGoShop,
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
  const auditions = auditionsLeft(profile);
  const allowance = auditionAllowance(profile);
  const refillCost = refillPrice(today);
  const refillMax = refillLimit(profile);
  const refillsLeft = refillsLeftToday(profile);
  const canBuyAuditions = profile.shards >= refillCost && refillsLeft > 0;
  const chestCap = chestDropCap(profile);
  const chestsFound = chestsFoundToday(profile);
  const chestCapped = chestsFound >= chestCap;
  const chestPity = Math.max(0, profile.daily.chestPity || 0);
  const chestGuaranteed = chestPity + 1 >= CHEST_HARD_PITY;
  const chestChance = Math.round(Math.min(1, CHEST_BASE_CHANCE + chestPity * CHEST_PITY_STEP) * 100);
  const chestUntil = Math.max(1, CHEST_HARD_PITY - chestPity);
  const chestMeter = chestGuaranteed ? 100 : Math.round(Math.min(1, chestPity / (CHEST_HARD_PITY - 1)) * 100);
  const waiting = chestsWaiting(profile);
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
      <div className="hero hero-compact">
        <div className="hero-copy">
          <span className="kicker"><span className="pulse-dot" aria-hidden="true" /> SAMPLE DIGGING, GAMIFIED</span>
          <h1>
            Find your next <span className="hl">signature sound.</span>
          </h1>
          <p>
            Dig through {LIBRARY_LABEL} free sounds. Each new sound costs 1 audition to hear and
            can drop a chest. Save the keepers and spend your shards in the Shop.
          </p>
        </div>

        <div className={`daily-crate-card ${!freeCrate ? 'is-opened' : ''}`}>
          <div className="daily-crate-pattern" aria-hidden="true" />
          <div className="daily-crate-copy">
            <span className="kicker"><Gift size={14} /> DAILY MYSTERY CRATE</span>
            <h2>
              {freeCrate ? 'One free sound. Already revealed.' : 'More crates in the Shop.'}
            </h2>
            <p>
              {freeCrate
                ? 'A random sound from the library. No audition needed.'
                : `Next free crate in ${countdown}. Crates, chests and boosts live in the Shop.`}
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
                onClick={onGoShop}
                title="Open the Shop for crates, chests and boosts"
              >
                <ShoppingBag size={18} /> Visit the Shop <ArrowRight size={16} />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="game-bar">
        <div className={`audition-card ${auditions === 0 ? 'is-empty' : ''}`}>
          <div className="audition-head">
            <span className="kicker"><Ear size={14} /> Auditions</span>
            <span className="audition-count" aria-live="polite">
              <strong>{auditions}</strong>
              <span>of {allowance} left today</span>
            </span>
          </div>
          <div className="audition-pips" role="img" aria-label={`${auditions} of ${allowance} auditions left today`}>
            {Array.from({ length: allowance }, (_, index) => (
              <span key={index} className={index < auditions ? 'is-full' : ''} />
            ))}
          </div>
          <div className="audition-chest">
            <ChestArt
              tier={profile.goldenCharm ? 'golden' : 'standard'}
              className="audition-chest-art"
            />
            <div className="audition-chest-body">
              <span className="audition-chest-copy">
                {chestCapped
                  ? `All ${chestCap} chests found today. More in the Shop, or back tomorrow.`
                  : profile.goldenCharm
                    ? `Golden Charm ready: next chest is Golden (${chestsFound}/${chestCap} today).`
                    : chestGuaranteed
                      ? `Next new sound drops a chest, guaranteed (${chestsFound}/${chestCap} today).`
                      : `Chest chance ${chestChance}% · guaranteed in ${chestUntil} new ${chestUntil === 1 ? 'sound' : 'sounds'} · ${chestsFound}/${chestCap} today`}
              </span>
              {!chestCapped && (
                <div
                  className="chest-chance-meter"
                  role="img"
                  aria-label={
                    chestGuaranteed
                      ? 'Chest chance bar: guaranteed on the next new sound'
                      : `Chest chance bar: ${chestChance} percent, guaranteed within ${chestUntil} new sounds`
                  }
                >
                  <i style={{ width: `${chestMeter}%` }} />
                </div>
              )}
            </div>
            {waiting > 0 && (
              <button type="button" className="text-btn audition-chest-link" onClick={onGoShop}>
                {waiting} waiting <ArrowRight size={13} />
              </button>
            )}
          </div>
          <div className="audition-foot">
            <p className="audition-copy">
              {auditions > 0
                ? '1 audition per new sound. Replays are free.'
                : `Out of auditions. Free refill in ${countdown}. Buy more in the Shop.`}
            </p>
            <button
              type="button"
              className="btn btn-outline btn-sm audition-buy"
              onClick={onBuyAuditions}
              disabled={!canBuyAuditions}
              title={
                refillsLeft === 0
                  ? 'Daily limit reached. Refills return tomorrow.'
                  : canBuyAuditions
                    ? `Trade ${refillCost} shards for ${AUDITION_REFILL_AMOUNT} more auditions today (${refillsLeft} of ${refillMax} refills left)`
                    : `You need ${refillCost} shards. You have ${profile.shards}.`
              }
            >
              <Gem size={13} /> {refillsLeft === 0 ? 'Refills used up' : `+${AUDITION_REFILL_AMOUNT} for ${refillCost} shards`}
            </button>
          </div>
        </div>

        <div className={`order-card ${order ? (order.complete ? 'is-ready' : '') : 'is-legend'}`}>
          {order ? (
            <>
              <div className="order-head">
                <span className="kicker"><ClipboardList size={14} /> Pack order {order.order.tier} of {PACK_ORDERS.length}</span>
                {order.complete && <span className="order-status is-ready">Ready to seal</span>}
              </div>
              <h2>{order.order.title}</h2>
              <div className="order-foot">
                <div className="order-chips">
                  <OrderChip label="Sounds" step={order.slots} title="Sounds saved in your crate." />
                  <OrderChip label="Types" step={order.families} title="Different types of sound in your crate." />
                  <OrderChip label="Rare+" step={order.rarePlus} title="Rare, Epic or Legendary sounds in your crate." />
                </div>
                <button
                  type="button"
                  className={`btn btn-sm ${order.complete ? 'btn-lime' : 'btn-ghost'} order-open-btn`}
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
              <h2>All pack orders sealed.</h2>
              <div className="order-foot">
                <span className="order-reward-note">Your crate is complete. Export it any time.</span>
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
            <strong>How it works</strong>
            <span>Play a sealed sound (1 audition) → add the keepers to your crate → seal pack orders → spend shards in the Shop.</span>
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
            Live results from Openverse (Freesound, Wikimedia Commons, Jamendo). New Freesound and
            Wikimedia sounds cost 1 audition. Replays and Jamendo streams are free. WAV export works
            for Freesound and Wikimedia.
          </span>
        </p>
      </section>
    </section>
  );
}
