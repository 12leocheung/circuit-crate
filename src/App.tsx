import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChestTier, CrateKind, Sound, UserProfile, View } from './lib/types';
import { logOut, restoreSession, saveProfileToStorage } from './lib/auth';
import {
  fetchMysterySound,
  isAbortError,
  messageForError,
  type MysteryPick,
} from './lib/api';
import {
  AUDITION_REFILL_AMOUNT,
  cratePrice,
  freeCrateAvailable,
  todayQuests,
  type AchievementDef,
  type ChestReward,
  type SpinReward,
} from './lib/game';
import { playSfx } from './lib/sfx';
import { canExportWav, dayKey, rarityFor } from './lib/util';
import { convertSoundToWav, triggerBlobDownload, WavError } from './lib/wav';
import { celebrateReveal, useGame } from './hooks/useGame';
import { useAudioPlayer } from './hooks/useAudioPlayer';
import { AuthScreen } from './components/AuthScreen';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { MobileNav } from './components/MobileNav';
import { PlayerBar } from './components/PlayerBar';
import { DigView } from './components/DigView';
import { CrateView } from './components/CrateView';
import { ShopView } from './components/ShopView';
import { QuestsView } from './components/QuestsView';
import { ProfileView } from './components/ProfileView';
import { Toasts } from './components/Toasts';
import { CrateRevealModal, type RevealPhase } from './components/CrateRevealModal';
import { ChestDropModal } from './components/ChestDropModal';
import { ChestSlotModal } from './components/ChestSlotModal';
import { SpinModal } from './components/SpinModal';
import { LevelUpModal } from './components/LevelUpModal';
import { LogoMark } from './components/Logo';

type AuthState =
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'signed-in'; profile: UserProfile; isNew: boolean };

export default function App() {
  const [auth, setAuth] = useState<AuthState>({ status: 'loading' });

  useEffect(() => {
    const restored = restoreSession();
    if (restored) setAuth({ status: 'signed-in', profile: restored.profile, isNew: false });
    else setAuth({ status: 'signed-out' });
  }, []);

  if (auth.status === 'loading') {
    return (
      <div className="splash">
        <LogoMark size={64} />
        <span className="splash-name">CIRCUIT CRATE</span>
        <p>Opening the crates…</p>
      </div>
    );
  }

  if (auth.status === 'signed-out') {
    return <AuthScreen onAuthed={(profile, isNew) => setAuth({ status: 'signed-in', profile, isNew })} />;
  }

  return (
    <GameApp
      key={auth.profile.username.toLowerCase()}
      initialProfile={auth.profile}
      isNew={auth.isNew}
      onLogout={() => {
        logOut();
        setAuth({ status: 'signed-out' });
      }}
    />
  );
}

interface CrateModalState {
  kind: CrateKind;
  phase: RevealPhase;
  pick: MysteryPick | null;
}

interface ChestDropState {
  tier: ChestTier;
  charmUsed: boolean;
}

interface SlotState {
  id: number;
  tier: ChestTier;
  reward: ChestReward;
  unlocked: AchievementDef[];
  leveledUp: boolean;
  remaining: { standard: number; golden: number };
}

interface SpinState {
  id: number;
  reward: SpinReward;
}

function GameApp({
  initialProfile,
  isNew,
  onLogout,
}: {
  initialProfile: UserProfile;
  isNew: boolean;
  onLogout: () => void;
}) {
  const game = useGame(initialProfile, saveProfileToStorage);
  const { profile, level, notify, actions } = game;
  const [view, setView] = useState<View>('dig');
  const [exportOpen, setExportOpen] = useState(false);
  const [downloading, setDownloading] = useState<Record<string, boolean>>({});
  const downloadingRef = useRef<Set<string>>(new Set());
  const uiSoundsRef = useRef(profile.uiSounds);
  uiSoundsRef.current = profile.uiSounds;

  const [crate, setCrate] = useState<CrateModalState | null>(null);
  const crateBusyRef = useRef(false);
  const revealTimerRef = useRef<number | null>(null);

  const [chestDrop, setChestDrop] = useState<ChestDropState | null>(null);
  const [slot, setSlot] = useState<SlotState | null>(null);
  const slotIdRef = useRef(0);
  const [spin, setSpin] = useState<SpinState | null>(null);
  const spinIdRef = useRef(0);

  const player = useAudioPlayer({
    onStarted: (sound) => {
      const result = actions.previewStarted(sound);
      const drop = result.info?.chestDrop;
      if (drop) {
        setChestDrop({ tier: drop, charmUsed: Boolean(result.info?.charmUsed) });
      }
    },
    onListen: (seconds) => {
      actions.listenSeconds(seconds);
    },
    onError: (sound) => {
      notify('error', 'Preview unavailable', `“${sound.title}” would not play here. Use the source link instead.`);
    },
  });

  useEffect(() => {
    return () => {
      if (revealTimerRef.current !== null) window.clearTimeout(revealTimerRef.current);
    };
  }, []);

  const welcomedRef = useRef(false);
  useEffect(() => {
    if (isNew && !welcomedRef.current) {
      welcomedRef.current = true;
      notify('info', `Welcome to the crate, ${initialProfile.username}!`, 'Open today’s free Mystery Crate or start digging below.');
    }
    // Only on first mount after sign-up.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const claimableQuests = useMemo(
    () => todayQuests(profile).filter((quest) => quest.progress.complete && !quest.state.claimed).length,
    [profile],
  );

  function handleNavigate(next: View) {
    if (next !== view) playSfx('click', profile.uiSounds);
    setView(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function handleSave(sound: Sound) {
    actions.save(sound);
  }

  function handlePlay(sound: Sound) {
    if (!game.canPreview(sound)) {
      notify(
        'error',
        'Out of auditions',
        `Each new sound costs 1 audition. Trade shards for +${AUDITION_REFILL_AMOUNT} auditions in Dig or the Shop, or come back tomorrow.`,
      );
      playSfx('error', uiSoundsRef.current);
      return;
    }
    player.playSound(sound);
  }

  async function handleDownload(sound: Sound) {
    if (!canExportWav(sound)) {
      notify('info', 'WAV export is not available for this source', 'Jamendo is music streaming only. Use “Open audio” to save it from the source.');
      return;
    }
    if (downloadingRef.current.has(sound.id)) return;
    downloadingRef.current.add(sound.id);
    setDownloading((previous) => ({ ...previous, [sound.id]: true }));
    try {
      const wav = await convertSoundToWav(sound);
      triggerBlobDownload(wav.blob, wav.filename);
      const result = actions.recordDownloads([sound]);
      if (!result.error && result.actionLabel === '') {
        notify('info', 'WAV downloaded again', 'It is already in your download log, so no extra XP this time.');
      }
      if (wav.trimmed) {
        notify('info', 'Trimmed to fit Circuit Tracks', 'The sample was cut at 98.3 seconds with a short fade-out.');
      }
    } catch (error) {
      const message = error instanceof WavError ? error.message : 'The browser could not convert this sound.';
      notify('error', 'WAV conversion failed', `${message} Try the source link instead.`);
      playSfx('error', uiSoundsRef.current);
    } finally {
      downloadingRef.current.delete(sound.id);
      setDownloading((previous) => {
        const next = { ...previous };
        delete next[sound.id];
        return next;
      });
    }
  }

  async function handleOpenCrate(kind?: CrateKind) {
    if (crateBusyRef.current) return;
    const today = dayKey();
    let chosen: CrateKind = kind ?? (freeCrateAvailable(game.profile, today) ? 'daily' : 'extra');
    if (chosen === 'daily' && !freeCrateAvailable(game.profile, today)) chosen = 'extra';
    const cost = cratePrice(chosen, today);
    if (game.profile.shards < cost) {
      notify(
        'error',
        'Not enough shards',
        `${chosen === 'rare' ? 'A Rare Crate costs' : 'A Mystery Crate costs'} ${cost} shards. Earn more from saves, quests, chests and pack orders.`,
      );
      playSfx('error', uiSoundsRef.current);
      return;
    }

    crateBusyRef.current = true;
    setCrate({ kind: chosen, phase: 'fetching', pick: null });
    playSfx('open', uiSoundsRef.current);

    try {
      const pick = await fetchMysterySound(game.profile, chosen, today);
      const result = actions.openMystery(pick.sound, chosen);
      if (result.error) {
        crateBusyRef.current = false;
        setCrate(null);
        return;
      }
      setCrate({ kind: chosen, phase: 'shaking', pick });

      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      const delay = reduced ? 250 : 1150;
      revealTimerRef.current = window.setTimeout(() => {
        revealTimerRef.current = null;
        setCrate((previous) => (previous ? { ...previous, phase: 'revealed' } : previous));
        crateBusyRef.current = false;
        celebrateReveal(rarityFor(pick.sound.id));
        playSfx('reward', uiSoundsRef.current);
        player.playSound(pick.sound);
      }, delay);
    } catch (error) {
      crateBusyRef.current = false;
      setCrate(null);
      if (!isAbortError(error)) {
        notify('error', 'The crate jammed', messageForError(error));
        playSfx('error', uiSoundsRef.current);
      }
    }
  }

  function handleOpenChest(tier: ChestTier) {
    const result = actions.openChest(tier);
    if (result.error) return;
    const reward = result.info?.chestReward;
    if (!reward) return;
    setChestDrop(null);
    slotIdRef.current += 1;
    setSlot({
      id: slotIdRef.current,
      tier,
      reward,
      unlocked: result.unlocked,
      leveledUp: result.levels.length > 0,
      remaining: { ...result.next.chests },
    });
  }

  function handleNextChest() {
    if (!slot) return;
    const nextTier: ChestTier =
      slot.remaining.standard > 0 ? 'standard' : slot.remaining.golden > 0 ? 'golden' : 'standard';
    handleOpenChest(nextTier);
  }

  function handleCollectSlot() {
    const leveled = Boolean(slot?.leveledUp);
    setSlot(null);
    if (leveled) playSfx('levelup', uiSoundsRef.current);
  }

  function handleSpin() {
    const result = actions.spin();
    if (result.error) return;
    const reward = result.info?.spinReward;
    if (!reward) return;
    spinIdRef.current += 1;
    setSpin({ id: spinIdRef.current, reward });
  }

  function handleSpinCollect() {
    setSpin(null);
  }

  function handleSpinOpenChest(tier: ChestTier) {
    setSpin(null);
    handleOpenChest(tier);
  }

  const cratePick = crate?.pick ?? null;
  const cratePickSaved = cratePick ? profile.crate.some((item) => item.id === cratePick.sound.id) : false;
  const cratePickPlaying = Boolean(cratePick && player.current?.id === cratePick.sound.id && player.isPlaying);
  const showLevelUp = !crate && !exportOpen && !slot && !chestDrop && !spin && game.levelUps.length > 0;
  const currentInCrate = Boolean(player.current && profile.crate.some((item) => item.id === player.current?.id));
  const currentDownloading = Boolean(player.current && downloading[player.current.id]);
  const chestCount = profile.chests.standard + profile.chests.golden;

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to content</a>

      <Sidebar
        profile={profile}
        level={level}
        view={view}
        claimableQuests={claimableQuests}
        onNavigate={handleNavigate}
        onLogout={onLogout}
      />

      <div className="app-main">
        <TopBar
          profile={profile}
          level={level}
          onOpenProfile={() => handleNavigate('profile')}
          onOpenShop={() => handleNavigate('shop')}
          onToggleSounds={() => actions.toggleUiSounds()}
        />

        <main className="app-content" id="main-content" tabIndex={-1}>
          {view === 'dig' && (
            <DigView
              profile={profile}
              player={player}
              downloading={downloading}
              onPlay={handlePlay}
              onSave={handleSave}
              onDownload={handleDownload}
              onOpenCrate={() => {
                void handleOpenCrate();
              }}
              onBuyAuditions={() => {
                actions.buyAuditions();
              }}
              onGoCrate={() => handleNavigate('crate')}
              onGoShop={() => handleNavigate('shop')}
              onDismissOnboarding={() => actions.dismissOnboarding()}
            />
          )}
          {view === 'crate' && (
            <CrateView
              profile={profile}
              player={player}
              downloading={downloading}
              actions={actions}
              notify={notify}
              onGoDig={() => handleNavigate('dig')}
              onPlay={handlePlay}
              onDownload={handleDownload}
              onExportOpenChange={setExportOpen}
            />
          )}
          {view === 'shop' && (
            <ShopView
              profile={profile}
              actions={actions}
              onOpenChest={handleOpenChest}
              onBuyCrate={(kind) => {
                void handleOpenCrate(kind);
              }}
              onSpin={handleSpin}
              onGoDig={() => handleNavigate('dig')}
            />
          )}
          {view === 'quests' && (
            <QuestsView profile={profile} actions={actions} onGoDig={() => handleNavigate('dig')} />
          )}
          {view === 'profile' && (
            <ProfileView
              profile={profile}
              level={level}
              onLogout={onLogout}
              onToggleSounds={() => actions.toggleUiSounds()}
              onGoCrate={() => handleNavigate('crate')}
            />
          )}
        </main>
      </div>

      <PlayerBar
        player={player}
        inCrate={currentInCrate}
        downloading={currentDownloading}
        onSaveCurrent={() => {
          if (player.current) actions.save(player.current);
        }}
        onDownloadCurrent={() => {
          if (player.current) void handleDownload(player.current);
        }}
      />

      <MobileNav
        view={view}
        claimableQuests={claimableQuests}
        crateCount={profile.crate.length}
        chestCount={chestCount}
        onNavigate={handleNavigate}
      />

      <Toasts toasts={game.toasts} onDismiss={game.dismissToast} />

      {crate && (
        <CrateRevealModal
          kind={crate.kind}
          phase={crate.phase}
          pick={crate.pick}
          shards={profile.shards}
          saved={cratePickSaved}
          isPlaying={cratePickPlaying}
          anotherCost={cratePrice(crate.kind === 'rare' ? 'rare' : 'extra', dayKey())}
          onClose={() => setCrate(null)}
          onPlay={() => {
            if (cratePick) handlePlay(cratePick.sound);
          }}
          onSave={() => {
            if (cratePick) actions.save(cratePick.sound);
          }}
          onOpenAnother={() => {
            void handleOpenCrate(crate.kind === 'rare' ? 'rare' : 'extra');
          }}
        />
      )}

      {chestDrop && !slot && !crate && !spin && (
        <ChestDropModal
          tier={chestDrop.tier}
          charmUsed={chestDrop.charmUsed}
          remaining={chestCount}
          uiSounds={profile.uiSounds}
          onOpen={() => handleOpenChest(chestDrop.tier)}
          onLater={() => setChestDrop(null)}
        />
      )}

      {slot && (
        <ChestSlotModal
          key={slot.id}
          tier={slot.tier}
          reward={slot.reward}
          unlocked={slot.unlocked}
          remaining={slot.remaining}
          uiSounds={profile.uiSounds}
          onCollect={handleCollectSlot}
          onNext={handleNextChest}
        />
      )}

      {spin && (
        <SpinModal
          key={spin.id}
          reward={spin.reward}
          uiSounds={profile.uiSounds}
          onCollect={handleSpinCollect}
          onOpenChest={handleSpinOpenChest}
        />
      )}

      {showLevelUp && (
        <LevelUpModal info={game.levelUps[0]} level={level} onClose={game.dismissLevelUp} />
      )}
    </div>
  );
}
