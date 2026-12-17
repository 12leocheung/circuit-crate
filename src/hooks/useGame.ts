import { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import type { ChestTier, CrateKind, FlairId, Sound, UserProfile } from '../lib/types';
import * as Game from '../lib/game';
import { playSfx } from '../lib/sfx';
import { RARITY_META, dayKey, levelInfo as getLevelInfo, rarityRank } from '../lib/util';

export type ToastKind = 'reward' | 'badge' | 'quest' | 'streak' | 'error' | 'info';

export interface Toast {
  id: number;
  kind: ToastKind;
  title: string;
  detail?: string;
}

interface CommitOptions {
  silentRewards?: boolean;
  silentErrors?: boolean;
  silentStreak?: boolean;
  silentSfx?: boolean;
}

export function celebrate(kind: 'small' | 'medium' | 'big'): void {
  if (typeof window === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#C8FF3D', '#FF8A4C', '#5FC8FF', '#FF8DB5', '#F4EFE6', '#F4CC58'];
  try {
    if (kind === 'big') {
      confetti({
        particleCount: 120, spread: 82, startVelocity: 42, origin: { y: 0.32 },
        colors, zIndex: 5000, disableForReducedMotion: true,
      });
      window.setTimeout(() => {
        confetti({ particleCount: 50, spread: 110, angle: 60, origin: { x: 0, y: 0.6 }, colors, zIndex: 5000, disableForReducedMotion: true });
        confetti({ particleCount: 50, spread: 110, angle: 120, origin: { x: 1, y: 0.6 }, colors, zIndex: 5000, disableForReducedMotion: true });
      }, 160);
    } else if (kind === 'medium') {
      confetti({ particleCount: 55, spread: 70, origin: { y: 0.34 }, colors, zIndex: 5000, disableForReducedMotion: true });
    } else {
      confetti({ particleCount: 24, spread: 55, origin: { y: 0.4 }, colors, zIndex: 5000, disableForReducedMotion: true });
    }
  } catch {
    // Confetti is decoration only.
  }
}

export function celebrateReveal(rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary'): void {
  const rank = rarityRank(rarity);
  if (rank >= 4) celebrate('big');
  else if (rank === 3) celebrate('medium');
  else if (rank === 2) celebrate('small');
}

function rewardText(xp: number, shards: number): string | undefined {
  const parts: string[] = [];
  if (xp > 0) parts.push(`+${xp} XP`);
  if (shards > 0) parts.push(`+${shards} shards`);
  return parts.length ? parts.join(' · ') : undefined;
}

export function useGame(initialProfile: UserProfile, persist: (profile: UserProfile) => boolean) {
  const [profile, setProfile] = useState<UserProfile>(initialProfile);
  const profileRef = useRef<UserProfile>(initialProfile);
  const persistRef = useRef(persist);
  persistRef.current = persist;

  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastIdRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const storageWarnedRef = useRef(false);
  const [levelUps, setLevelUps] = useState<Game.LevelUpInfo[]>([]);

  useEffect(() => {
    return () => {
      for (const timer of timersRef.current) window.clearTimeout(timer);
      timersRef.current = [];
    };
  }, []);

  const pushToast = useCallback((kind: ToastKind, title: string, detail?: string, duration = 4400) => {
    const id = ++toastIdRef.current;
    setToasts((previous) => [...previous.slice(-2), { id, kind, title, detail }]);
    const timer = window.setTimeout(() => {
      setToasts((previous) => previous.filter((toast) => toast.id !== id));
      timersRef.current = timersRef.current.filter((item) => item !== timer);
    }, duration);
    timersRef.current.push(timer);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((previous) => previous.filter((toast) => toast.id !== id));
  }, []);

  const notify = useCallback(
    (kind: ToastKind, title: string, detail?: string) => pushToast(kind, title, detail, kind === 'error' ? 5600 : 4400),
    [pushToast],
  );

  const commit = useCallback(
    (fn: (current: UserProfile) => Game.CommitResult, options: CommitOptions = {}): Game.CommitResult => {
      const before = profileRef.current;
      let result: Game.CommitResult;
      try {
        result = fn(before);
      } catch (error) {
        console.error('Circuit Crate action failed', error);
        notify('error', 'Something went wrong.', 'Your progress is safe. Try that again.');
        return {
          next: before,
          error: { code: 'exception', message: 'Something went wrong.' },
          rewards: [],
          levels: [],
          unlocked: [],
          actionLabel: '',
        };
      }
      if (result.error) {
        if (!options.silentErrors) notify('error', result.error.message);
        return result;
      }
      if (result.next === before) return result;

      const next = result.next;
      profileRef.current = next;
      setProfile(next);
      try {
        const saved = persistRef.current(next);
        if (!saved && !storageWarnedRef.current) {
          storageWarnedRef.current = true;
          notify('error', 'Progress is not being saved', 'This browser is low on site storage. Your progress stays in this tab only.');
        }
      } catch {
        if (!storageWarnedRef.current) {
          storageWarnedRef.current = true;
          notify('error', 'Progress is not being saved', 'This browser would not save your progress.');
        }
      }

      const rewardXp = result.rewards.reduce((sum, line) => sum + line.xp, 0);
      const rewardShards = result.rewards.reduce((sum, line) => sum + line.shards, 0);
      const ready = options.silentRewards ? [] : Game.newlyCompletedQuests(before, next);

      // Pick one interface sound per event so sounds never pile up on each other.
      let sfx = result.sfx;
      if (result.unlocked.length > 0) sfx = 'achievement';
      if (result.levels.length > 0) sfx = 'levelup';
      if (sfx === undefined && ready.length > 0) sfx = 'quest';
      if (sfx && !options.silentSfx) {
        const audible = before.uiSounds || (!before.uiSounds && next.uiSounds && sfx === 'click');
        playSfx(sfx, audible);
      }

      if (!options.silentRewards) {
        if (result.actionLabel && (rewardXp > 0 || rewardShards > 0)) {
          pushToast('reward', result.actionLabel, rewardText(rewardXp, rewardShards));
        }
        for (const def of result.unlocked) {
          pushToast('badge', `Badge unlocked: ${def.title}`, rewardText(def.xp, def.shards));
        }
        for (const def of ready) {
          pushToast('quest', `Quest ready: ${def.title}`, `Claim +${def.xp} XP · +${def.shards} shards in Quests.`);
        }
        const revealed = result.info?.revealedRarity;
        if (revealed && rarityRank(revealed) >= 2) {
          pushToast('reward', `${RARITY_META[revealed].label} reveal!`, `${RARITY_META[revealed].blurb} Save it to keep it in your crate.`);
        }
        const beforeOrder = Game.orderProgress(before);
        const afterOrder = Game.orderProgress(next);
        if (
          beforeOrder && afterOrder && !beforeOrder.complete && afterOrder.complete &&
          before.orderTier === next.orderTier
        ) {
          pushToast('quest', `Order ready to seal: ${afterOrder.order.title}`, `Open Crate and seal it for +${afterOrder.order.xp} XP and +${afterOrder.order.shards} shards.`);
        }
        if (result.levels.length > 0) {
          setLevelUps((previous) => [...previous, ...result.levels]);
          celebrate('big');
        } else if (result.unlocked.length > 0) {
          celebrate('medium');
        } else if (result.info?.orderTitle) {
          celebrate('big');
        } else if (revealed && rarityRank(revealed) >= 2) {
          if (revealed === 'legendary') celebrate('big');
          else if (revealed === 'epic') celebrate('medium');
          else celebrate('small');
        } else {
          const newItem = result.info?.newItem;
          if (newItem && !result.info?.repeatSave) {
            if (newItem.rarity === 'legendary') celebrate('big');
            else if (newItem.rarity === 'epic') celebrate('medium');
            else if (newItem.rarity === 'rare') celebrate('small');
          } else if (result.sfx === 'quest') {
            celebrate('small');
          }
        }
      } else if (result.levels.length > 0) {
        setLevelUps((previous) => [...previous, ...result.levels]);
      }

      const clubUps = result.info?.clubTiers ?? [];
      if (clubUps.length > 0) {
        for (const def of clubUps) {
          pushToast('badge', `Crate Club tier ${def.tier}: ${def.name}!`, def.detail);
        }
        if (result.levels.length === 0 && result.unlocked.length === 0) celebrate('medium');
      }

      if (!options.silentStreak && result.streak?.changed) {
        if (result.streak.increased) {
          pushToast('streak', `Day ${result.streak.streak} dig streak`, 'Welcome back. Keep the chain going.');
        } else if (before.streak > 1) {
          pushToast('info', 'Fresh streak started', 'Day 1. Jump back in whenever you like.');
        }
      }

      return result;
    },
    [notify, pushToast],
  );

  const commitRef = useRef(commit);
  commitRef.current = commit;
  const mountedRef = useRef(false);

  useEffect(() => {
    if (mountedRef.current) return;
    mountedRef.current = true;
    const applyStreak = () => {
      const result = commitRef.current((current) => Game.touchStreak(current, dayKey()), { silentRewards: true });
      if (result.info?.streakReward) {
        pushToast(
          'streak',
          `Day ${result.info.streakDay ?? result.streak?.streak ?? 0} streak reward!`,
          `${result.info.streakReward} added to your stash.`,
        );
        celebrate('medium');
      }
    };
    applyStreak();
    const interval = window.setInterval(() => {
      if (profileRef.current.daily.day !== dayKey()) applyStreak();
    }, 30_000);
    return () => window.clearInterval(interval);
  }, [pushToast]);

  const dismissLevelUp = useCallback(() => {
    setLevelUps((previous) => previous.slice(1));
  }, []);

  const canPreview = useCallback((sound: Pick<Sound, 'id' | 'source' | 'url' | 'filetype'>): boolean => {
    const current = profileRef.current;
    if (!Game.needsAudition(current, sound)) return true;
    return Game.auditionsLeft(current) > 0;
  }, []);

  const actions = {
    previewStarted(sound: Sound): Game.CommitResult {
      return commit((current) => Game.recordPreview(current, sound, dayKey()), { silentErrors: true });
    },
    listenSeconds(seconds: number): Game.CommitResult {
      return commit((current) => Game.recordListenSeconds(current, seconds, dayKey()), { silentErrors: true, silentRewards: true });
    },
    save(sound: Sound): Game.CommitResult {
      const result = commit((current) => Game.saveSound(current, sound, dayKey()));
      if (!result.error && result.info?.repeatSave) {
        notify('info', 'Back in your crate', 'A sound pays its save reward only the first time you save it.');
      }
      return result;
    },
    remove(soundId: string): Game.CommitResult {
      const result = commit((current) => Game.removeSound(current, soundId));
      if (!result.error) notify('info', 'Removed from crate', 'The slot and its time are free again.');
      return result;
    },
    recordDownloads(sounds: Pick<Sound, 'id'>[]): Game.CommitResult {
      return commit((current) => Game.recordDownloads(current, sounds, dayKey()), { silentErrors: true });
    },
    recordExport(wavCount: number): Game.CommitResult {
      return commit((current) => Game.recordExport(current, wavCount, dayKey()));
    },
    claimQuest(questId: string): Game.CommitResult {
      return commit((current) => Game.claimQuest(current, questId, dayKey()));
    },
    openMystery(sound: Pick<Sound, 'id'>, kind: CrateKind): Game.CommitResult {
      return commit((current) => Game.openMystery(current, sound, kind, dayKey()));
    },
    openChest(tier: ChestTier): Game.CommitResult {
      return commit((current) => Game.openChest(current, tier, dayKey()), { silentRewards: true, silentSfx: true });
    },
    buyAuditions(): Game.CommitResult {
      const result = commit((current) => Game.buyAuditions(current, dayKey()), { silentRewards: true });
      if (!result.error) {
        const left = Game.refillsLeftToday(result.next);
        notify(
          'info',
          `+${Game.AUDITION_REFILL_AMOUNT} auditions`,
          `${result.info?.cost ?? Game.AUDITION_REFILL_COST} shards spent. ${left} of ${Game.refillLimit(result.next)} refills left today.`,
        );
      }
      return result;
    },
    spin(): Game.CommitResult {
      return commit((current) => Game.luckySpin(current, dayKey()), { silentRewards: true, silentSfx: true });
    },
    buyChest(tier: ChestTier): Game.CommitResult {
      const result = commit((current) => Game.buyChest(current, tier, dayKey()), { silentRewards: true });
      if (!result.error) {
        const name = tier === 'golden' ? 'Golden Chest' : 'Standard Chest';
        notify('info', `${name} ready`, 'Open it in the chest shelf in the Shop.');
      }
      return result;
    },
    buyGoldenCharm(): Game.CommitResult {
      const result = commit((current) => Game.buyGoldenCharm(current, dayKey()), { silentRewards: true });
      if (!result.error) {
        notify('info', 'Golden Charm ready', 'Your next chest found in Dig will be a Golden Chest.');
      }
      return result;
    },
    buyFlair(flairId: FlairId): Game.CommitResult {
      const result = commit((current) => Game.buyFlair(current, flairId), { silentRewards: true });
      if (!result.error) {
        const def = Game.flairById(flairId);
        if (def) notify('info', `${def.name} is now yours`, 'It is worn on your profile. Swap or take it off in the Shop.');
      }
      return result;
    },
    equipFlair(flairId: FlairId | null): Game.CommitResult {
      return commit((current) => Game.equipFlair(current, flairId), { silentRewards: true, silentErrors: true });
    },
    sealOrder(): Game.CommitResult {
      return commit((current) => Game.sealOrder(current, dayKey()));
    },
    renamePack(name: string): Game.CommitResult {
      return commit((current) => Game.renamePack(current, name), { silentRewards: true, silentErrors: true });
    },
    toggleUiSounds(): Game.CommitResult {
      return commit((current) => Game.toggleUiSounds(current), { silentRewards: true, silentErrors: true });
    },
    dismissOnboarding(): Game.CommitResult {
      return commit((current) => Game.dismissOnboarding(current), { silentRewards: true, silentErrors: true, silentStreak: true });
    },
  };

  return {
    profile,
    level: getLevelInfo(profile.xp),
    auditions: Game.auditionsLeft(profile),
    auditionAllowance: Game.auditionAllowance(profile),
    canPreview,
    toasts,
    notify,
    dismissToast,
    levelUps,
    dismissLevelUp,
    actions,
    commit,
  };
}

export type GameActions = ReturnType<typeof useGame>['actions'];
