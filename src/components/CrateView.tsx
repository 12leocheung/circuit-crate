import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  CircleHelp,
  ClipboardList,
  Download,
  ExternalLink,
  FileAudio,
  FolderArchive,
  Gem,
  Layers,
  LoaderCircle,
  Package,
  Pause,
  Play,
  Sparkles,
  Stamp,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import type { AudioPlayerApi } from '../hooks/useAudioPlayer';
import type { GameActions, ToastKind } from '../hooks/useGame';
import {
  MAX_CRATE_SLOTS,
  MAX_PACK_SECONDS,
  PACK_ORDERS,
  orderProgress,
  packSecondsUsed,
  type OrderStep,
  type PackOrder,
} from '../lib/game';
import {
  PackExportError,
  buildPackZip,
  type ExportProgress,
  type ExportResult,
  type FailedFile,
} from '../lib/exportPack';
import type { Sound, UserProfile } from '../lib/types';
import { triggerBlobDownload } from '../lib/wav';
import { playSfx } from '../lib/sfx';
import {
  RARITY_META,
  canExportWav,
  formatDuration,
  formatSeconds,
  licenseLabel,
  sourceLabel,
} from '../lib/util';
import { VIBE_ICONS } from './IconSets';
import { CrateArt } from './CrateArt';
import { Modal } from './Modal';

interface CrateViewProps {
  profile: UserProfile;
  player: AudioPlayerApi;
  downloading: Record<string, boolean>;
  actions: Pick<GameActions, 'remove' | 'renamePack' | 'recordExport' | 'recordDownloads' | 'sealOrder'>;
  notify: (kind: ToastKind, title: string, detail?: string) => void;
  onGoDig: () => void;
  onPlay: (sound: Sound) => void;
  onDownload: (sound: Sound) => void;
  onExportOpenChange: (open: boolean) => void;
}

type ExportState =
  | { status: 'idle' }
  | { status: 'running'; progress: ExportProgress | null }
  | { status: 'done'; result: ExportResult }
  | { status: 'error'; message: string; failed: FailedFile[] };

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface SealInfo {
  tier: number;
  title: string;
  xp: number;
  shards: number;
  next: PackOrder | null;
}

function OrderCheck({ label, icon: Icon, step, title }: { label: string; icon: typeof Package; step: OrderStep; title: string }) {
  return (
    <div className={`order-check ${step.complete ? 'is-done' : ''}`} title={title}>
      <span className="order-check-icon">{step.complete ? <Check size={15} /> : <Icon size={15} />}</span>
      <div className="order-check-copy">
        <span>{label}</span>
        <strong>{step.value} <small>/ {step.target}</small></strong>
      </div>
      <div className="meter"><i style={{ width: `${step.ratio * 100}%` }} /></div>
    </div>
  );
}

export function CrateView({
  profile,
  player,
  downloading,
  actions,
  notify,
  onGoDig,
  onPlay,
  onDownload,
  onExportOpenChange,
}: CrateViewProps) {
  const [exportState, setExportState] = useState<ExportState>({ status: 'idle' });
  const [showHelp, setShowHelp] = useState(false);
  const [sealInfo, setSealInfo] = useState<SealInfo | null>(null);
  const [nameDraft, setNameDraft] = useState(profile.packName);
  const abortRef = useRef<AbortController | null>(null);
  const exportOpen = exportState.status !== 'idle';

  useEffect(() => {
    setNameDraft(profile.packName);
  }, [profile.packName]);

  // Let the app hold level-up popups while an export or seal dialog is on screen.
  useEffect(() => {
    onExportOpenChange(exportOpen || sealInfo !== null);
  }, [exportOpen, sealInfo, onExportOpenChange]);

  useEffect(() => {
    return () => onExportOpenChange(false);
  }, [onExportOpenChange]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const crate = profile.crate;
  const usedSeconds = packSecondsUsed(profile);
  const slotsPercent = Math.min(100, (crate.length / MAX_CRATE_SLOTS) * 100);
  const timePercent = Math.min(100, (usedSeconds / MAX_PACK_SECONDS) * 100);
  const progress = orderProgress(profile);

  function handleSeal() {
    if (!progress) return;
    const order = progress.order;
    onExportOpenChange(true);
    const result = actions.sealOrder();
    if (result.error) {
      onExportOpenChange(false);
      notify('error', result.error.message);
      playSfx('error', profile.uiSounds);
      return;
    }
    setSealInfo({
      tier: order.tier,
      title: order.title,
      xp: order.xp,
      shards: order.shards,
      next: PACK_ORDERS.find((item) => item.tier === order.tier + 1) ?? null,
    });
  }

  function commitName() {
    const cleaned = nameDraft.replace(/\s+/g, ' ').trim();
    if (!cleaned) {
      setNameDraft(profile.packName);
      notify('error', 'Give your pack a name first.');
      return;
    }
    if (cleaned === profile.packName) {
      setNameDraft(cleaned);
      return;
    }
    const result = actions.renamePack(cleaned);
    if (result.error) {
      setNameDraft(profile.packName);
      notify('error', result.error.message);
      return;
    }
    setNameDraft(result.next.packName);
    playSfx('click', profile.uiSounds);
  }

  async function startExport() {
    if (exportState.status === 'running' || profile.crate.length === 0) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setExportState({ status: 'running', progress: null });
    playSfx('click', profile.uiSounds);

    try {
      const result = await buildPackZip({
        items: profile.crate,
        packName: profile.packName,
        username: profile.username,
        signal: controller.signal,
        onProgress: (progress) => {
          setExportState((previous) =>
            previous.status === 'running' ? { status: 'running', progress } : previous,
          );
        },
      });
      if (controller.signal.aborted) {
        throw new PackExportError('cancelled', 'Export cancelled.');
      }
      triggerBlobDownload(result.blob, result.filename);
      setExportState({ status: 'done', result });
      actions.recordDownloads(result.converted.map((file) => file.item));
      actions.recordExport(result.converted.length);
    } catch (error) {
      if (error instanceof PackExportError && error.code === 'cancelled') {
        setExportState({ status: 'idle' });
        notify('info', 'Export cancelled', 'No files were changed. Your crate is still here.');
        return;
      }
      if (error instanceof PackExportError && error.code === 'empty') {
        setExportState({ status: 'error', message: error.message, failed: error.failed });
        playSfx('error', profile.uiSounds);
        return;
      }
      setExportState({
        status: 'error',
        message: error instanceof Error ? error.message : 'Could not build the ZIP file.',
        failed: [],
      });
      playSfx('error', profile.uiSounds);
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  }

  function cancelExport() {
    abortRef.current?.abort();
  }

  function closeExport() {
    if (exportState.status === 'running') return;
    setExportState({ status: 'idle' });
  }

  return (
    <section className="crate-view">
      <div className="page-head">
        <div className="page-head-copy">
          <span className="kicker">YOUR CIRCUIT TRACKS PACK</span>
          <h1>Build your crate. <span className="hl">Ship the pack.</span></h1>
          <p>
            Up to {MAX_CRATE_SLOTS} sounds and {MAX_PACK_SECONDS} seconds. Export 48 kHz, 16-bit mono WAV files,
            then drop them into Novation Components.
          </p>
        </div>
        <div className="page-head-actions">
          <button type="button" className="btn btn-outline" onClick={() => setShowHelp(true)}>
            <CircleHelp size={18} /> How to load it
          </button>
          <button
            type="button"
            className="btn btn-lime"
            onClick={startExport}
            disabled={crate.length === 0 || exportState.status === 'running'}
            title={crate.length === 0 ? 'Add some sounds first' : 'Convert every sound and download a ZIP'}
          >
            <FolderArchive size={18} /> Export pack .zip
          </button>
        </div>
      </div>

      <section className={`order-board ${progress ? (progress.complete ? 'is-ready' : '') : 'is-done'}`} aria-label="Pack order">
        <div className="order-board-main">
          <span className="kicker">
            <ClipboardList size={14} />
            {progress ? `Pack order ${progress.order.tier} of ${PACK_ORDERS.length}` : 'Pack orders complete'}
          </span>
          <h2>{progress ? progress.order.title : 'All five orders sealed.'}</h2>
          <p>
            {progress
              ? progress.order.blurb
              : 'You are a Circuit Legend. Keep polishing your crate and export it when it is ready.'}
          </p>
          {progress && (
            <div className="order-checks">
              <OrderCheck label="Sounds" icon={Package} step={progress.slots} title="Sounds saved in your crate." />
              <OrderCheck label="Types" icon={Layers} step={progress.families} title="Different types of sound in your crate." />
              <OrderCheck label="Rare or better" icon={Gem} step={progress.rarePlus} title="Rare, Epic or Legendary sounds in your crate." />
            </div>
          )}
        </div>
        <div className="order-board-side">
          {progress && (
            <div className="order-seal-box">
              <div className="order-reward-chips">
                <span className="reward-chip"><Zap size={13} /> +{progress.order.xp} XP</span>
                <span className="reward-chip shard"><Gem size={13} /> +{progress.order.shards} shards</span>
              </div>
              <button
                type="button"
                className={`btn ${progress.complete ? 'btn-lime' : 'btn-ghost'} order-seal-btn`}
                onClick={handleSeal}
                disabled={!progress.complete}
                title={progress.complete ? 'Seal this order and collect the reward' : 'Finish all three checks to seal this order'}
              >
                <Stamp size={17} /> {progress.complete ? 'Seal the order' : 'Finish to seal'}
              </button>
            </div>
          )}
          <div className="order-stamps" aria-label={`${profile.sealedOrders.length} of ${PACK_ORDERS.length} orders sealed`}>
            {PACK_ORDERS.map((order) => {
              const done = profile.sealedOrders.some((item) => item.tier === order.tier);
              const active = progress?.order.tier === order.tier;
              return (
                <span
                  key={order.tier}
                  className={`order-stamp ${done ? 'is-done' : ''} ${active ? 'is-active' : ''}`}
                  title={done ? `${order.title} sealed` : active ? `${order.title} in progress` : `${order.title} next up`}
                >
                  {done ? <Check size={13} /> : order.tier}
                </span>
              );
            })}
          </div>
        </div>
      </section>

      {crate.length === 0 ? (
        <div className="empty-crate">
          <div className="empty-crate-art" aria-hidden="true"><CrateArt /></div>
          <span className="kicker">NOTHING IN THE CRATE YET</span>
          <h2>Let’s find your first sound.</h2>
          <p>
            Dig through the library, audition new sounds, and save the keepers here. Each save
            earns XP and shards. Seal pack orders for bigger rewards.
          </p>
          <ol className="empty-steps">
            <li><span>1</span><div><strong>Dig</strong><small>Audition sealed sounds. Replays are free.</small></div></li>
            <li><span>2</span><div><strong>Fill</strong><small>Match the pack order: sounds, types and rare finds.</small></div></li>
            <li><span>3</span><div><strong>Export</strong><small>Get a ZIP of ready WAVs plus credits. Load it in Components.</small></div></li>
          </ol>
          <button type="button" className="btn btn-lime btn-lg" onClick={onGoDig}>
            <FolderArchive size={18} /> Start digging
          </button>
        </div>
      ) : (
        <>
          <div className="pack-dashboard">
            <div className="pack-name-block">
              <label htmlFor="pack-name">PACK NAME</label>
              <input
                id="pack-name"
                className="pack-name-input"
                value={nameDraft}
                onChange={(event) => setNameDraft(event.target.value)}
                onBlur={commitName}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') event.currentTarget.blur();
                  if (event.key === 'Escape') {
                    setNameDraft(profile.packName);
                    event.currentTarget.blur();
                  }
                }}
                maxLength={32}
                autoComplete="off"
                spellCheck={false}
              />
              <small>Used in the ZIP name and pack-info.txt</small>
            </div>

            <div className={`pack-meter ${slotsPercent >= 100 ? 'is-full' : ''}`}>
              <div className="pack-meter-row">
                <span>Slots</span>
                <strong>{crate.length}<small> / {MAX_CRATE_SLOTS}</small></strong>
              </div>
              <div className="meter meter-lg"><i style={{ width: `${slotsPercent}%` }} /></div>
              <small>{MAX_CRATE_SLOTS - crate.length} slots free</small>
            </div>

            <div className={`pack-meter ${timePercent >= 100 ? 'is-full' : ''}`}>
              <div className="pack-meter-row">
                <span>Sample time</span>
                <strong>{usedSeconds.toFixed(1)}s<small> / {MAX_PACK_SECONDS}s</small></strong>
              </div>
              <div className="meter meter-lg"><i style={{ width: `${timePercent}%` }} /></div>
              <small>{(MAX_PACK_SECONDS - usedSeconds).toFixed(1)}s left for this pack</small>
            </div>

            <div className="pack-format">
              <span className="pack-format-icon"><FileAudio size={21} /></span>
              <div>
                <strong>48 kHz · 16-bit · mono WAV</strong>
                <span>Each file max 98.3s. Built from preview streams.</span>
              </div>
            </div>
          </div>

          <div className="crate-list-head">
            <h2>{crate.length} {crate.length === 1 ? 'sound' : 'sounds'} in your crate</h2>
            <span>Slot order becomes file order. Remove a sound any time to free its slot.</span>
          </div>

          <div className="crate-list">
            {crate.map((item, index) => {
              const VibeIcon = VIBE_ICONS[item.vibe];
              const isCurrent = player.current?.id === item.id && player.current?.url === item.url;
              const playing = Boolean(isCurrent && player.isPlaying);
              const loading = Boolean(isCurrent && player.isLoading);
              const wavReady = canExportWav(item);
              const busy = Boolean(downloading[item.id]);
              return (
                <div className="crate-row" key={item.id} data-vibe={item.vibe} data-rarity={item.rarity}>
                  <span className="crate-slot" aria-label={`Slot ${index + 1}`}>{String(index + 1).padStart(2, '0')}</span>
                  <div className="crate-art" aria-hidden="true"><VibeIcon size={22} /></div>
                  <div className="crate-info">
                    <div className="crate-title-row">
                      <strong title={item.title}>{item.title}</strong>
                      <span className="rarity-pill">{RARITY_META[item.rarity].label}</span>
                    </div>
                    <span className="crate-sub" title={`${item.creator} · ${sourceLabel(item.source)} · ${licenseLabel(item.license, item.licenseVersion)}`}>
                      {item.creator} <span className="dot">·</span> {sourceLabel(item.source)} <span className="dot">·</span>{' '}
                      {licenseLabel(item.license, item.licenseVersion)}
                      <span className="crate-dur-inline"> <span className="dot">·</span> {formatDuration(item.durationMs)}</span>
                    </span>
                    {item.tags.length > 0 && (
                      <div className="crate-tags">
                        {item.tags.slice(0, 3).map((tag) => <span key={tag} className="tag">#{tag}</span>)}
                      </div>
                    )}
                  </div>
                  <div className="crate-dur">
                    <strong>{formatDuration(item.durationMs)}</strong>
                    <span>{item.durationSec > 98.3 ? 'TRIMMED' : 'WAV'}</span>
                  </div>
                  <div className="crate-actions">
                    <button
                      type="button"
                      className={`icon-action round ${playing ? 'is-playing' : ''}`}
                      onClick={() => onPlay(item)}
                      aria-label={playing ? `Pause ${item.title}` : `Play ${item.title}`}
                      title={playing ? 'Pause preview' : 'Play preview'}
                    >
                      {loading ? (
                        <LoaderCircle size={17} className="spin" />
                      ) : playing ? (
                        <Pause size={16} fill="currentColor" />
                      ) : (
                        <Play size={16} fill="currentColor" />
                      )}
                    </button>
                    {wavReady ? (
                      <button
                        type="button"
                        className="icon-action round"
                        onClick={() => onDownload(item)}
                        disabled={busy}
                        aria-label={`Download ${item.title} as WAV`}
                        title="Download this sound as a Circuit-ready WAV"
                      >
                        {busy ? <LoaderCircle size={17} className="spin" /> : <Download size={17} />}
                      </button>
                    ) : (
                      <a
                        className="icon-action round"
                        href={item.url}
                        target="_blank"
                        rel="noreferrer noopener"
                        aria-label={`Open audio for ${item.title}`}
                        title="Open audio at the source"
                      >
                        <ExternalLink size={16} />
                      </a>
                    )}
                    <button
                      type="button"
                      className="icon-action round danger"
                      onClick={() => actions.remove(item.id)}
                      aria-label={`Remove ${item.title} from your crate`}
                      title="Remove from crate"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="crate-footnote">
            Tip: short one-shots work best on Circuit Tracks drum tracks. Long previews over 98.3 seconds are
            trimmed with a short fade-out when exported. Every ZIP includes <code>attribution.txt</code> with
            creator, licence and source links.
          </p>
        </>
      )}

      {showHelp && (
        <Modal onClose={() => setShowHelp(false)} labelledBy="crate-help-title" className="modal-help">
          <div className="help-modal">
            <button type="button" className="modal-x" onClick={() => setShowHelp(false)} aria-label="Close guide">
              <X size={20} />
            </button>
            <span className="kicker"><CircleHelp size={14} /> CIRCUIT TRACKS PACK GUIDE</span>
            <h2 id="crate-help-title">From crate to Circuit Tracks.</h2>
            <ol className="help-steps">
              <li>
                <span>1</span>
                <div><strong>Dig and save.</strong><small>Audition sealed sounds in Dig (each new sound costs 1 audition and can drop a chest). Add the keepers to your crate. The first save of each sound earns XP and shards.</small></div>
              </li>
              <li>
                <span>2</span>
                <div><strong>Watch the pack meter.</strong><small>A Circuit Tracks pack holds 64 samples. One sample can be at most 98.3 seconds, and the whole pack can hold 196.6 seconds.</small></div>
              </li>
              <li>
                <span>3</span>
                <div><strong>Export the ZIP.</strong><small>Everything is converted in your browser to 48 kHz, 16-bit mono WAV. The ZIP also has credits in attribution.txt and a load guide in pack-info.txt.</small></div>
              </li>
              <li>
                <span>4</span>
                <div><strong>Load it in Novation Components.</strong><small>Unzip the folder, open Components with your Circuit Tracks connected, go to Samples, and drag the WAVs into empty slots. Then send the pack to the device.</small></div>
              </li>
            </ol>
            <div className="help-notes">
              <h3>Good to know</h3>
              <ul>
                <li>Components converts WAVs to 48 kHz mono 16-bit when sending them, so these files are already in the target format.</li>
                <li>WAVs are made from public preview streams. They are ready to use, but they are not lossless copies of the original uploads.</li>
                <li>Rarity (Common to Legendary) is a collectible style for the game. It stays sealed until you audition a sound, and it does not measure audio quality.</li>
                <li>You get 20 auditions a day, plus 1 per level. Each new sound costs 1 audition. Replays are free. New auditions can drop a chest (up to 3 a day). 15 shards buy 5 more auditions, up to 2 refills a day. Spend shards in the Shop on crates, a Golden Charm and titles. Fill a pack order, then seal it for the reward.</li>
                <li>Sound credits live in <code>attribution.txt</code>. Keep that file with your pack and check each licence before you release music.</li>
              </ul>
            </div>
            <p className="help-credit">
              Format limits follow Novation’s Circuit Tracks Components guide. Circuit Crate is an independent project and is not affiliated with Novation.
            </p>
            <button type="button" className="btn btn-lime" onClick={() => setShowHelp(false)}>Got it</button>
          </div>
        </Modal>
      )}

      {exportState.status !== 'idle' && (
        <Modal
          onClose={closeExport}
          dismissible={exportState.status !== 'running'}
          labelledBy="export-title"
          className="modal-export"
        >
          {exportState.status === 'running' && (() => {
            const progress = exportState.progress;
            const total = progress?.total ?? crate.length;
            const ratio = !progress
              ? 0
              : progress.step === 'done'
                ? 1
                : progress.step === 'packing'
                  ? 0.97
                  : Math.min(0.95, (progress.index / Math.max(1, total)) * 0.95);
            const percent = Math.round(ratio * 100);
            const currentTitle = !progress
              ? 'Getting started…'
              : progress.step === 'packing'
                ? 'Writing the ZIP file…'
                : progress.title;
            return (
              <div className="export-modal">
                <span className="kicker"><FolderArchive size={14} /> BUILDING YOUR PACK</span>
                <h2 id="export-title">Packing WAVs in your browser…</h2>
                <p className="export-sub">
                  Converting previews to 48 kHz, 16-bit mono. Keep this tab open until it finishes.
                </p>
                <div className="export-progress">
                  <div className="meter meter-lg"><i style={{ width: `${percent}%` }} /></div>
                  <span>{percent}%</span>
                </div>
                <div className="export-current">
                  <LoaderCircle size={17} className="spin" />
                  <div>
                    <strong>{currentTitle}</strong>
                    <small>
                      {progress && progress.step === 'converting'
                        ? `File ${Math.min(total, progress.index + 1)} of ${total} · ${formatSeconds(usedSeconds)} of preview audio`
                        : `${total} ${total === 1 ? 'sound' : 'sounds'} in this pack`}
                    </small>
                  </div>
                </div>
                <p className="export-tiny">
                  Each sound is fetched, decoded, trimmed and re-encoded on this device. A full 64-slot crate can take a minute or two.
                </p>
                <button type="button" className="btn btn-ghost" onClick={cancelExport}>Cancel export</button>
              </div>
            );
          })()}

          {exportState.status === 'done' && (
            <div className="export-modal export-done">
              <span className="export-icon"><CheckCircle2 size={34} /></span>
              <span className="kicker">PACK READY</span>
              <h2 id="export-title">Your crate is packed.</h2>
              <p className="export-sub">
                <strong>{exportState.result.filename}</strong> was sent to your downloads.
              </p>
              <div className="export-stats">
                <div><strong>{exportState.result.converted.length}</strong><span>WAV files</span></div>
                <div><strong>{formatSeconds(exportState.result.totalSeconds)}</strong><span>sample time</span></div>
                <div><strong>{formatBytes(exportState.result.blob.size)}</strong><span>ZIP size</span></div>
              </div>
              {exportState.result.failed.length > 0 && (
                <div className="export-warn">
                  <AlertTriangle size={19} />
                  <div>
                    <strong>{exportState.result.failed.length} {exportState.result.failed.length === 1 ? 'sound was' : 'sounds were'} skipped</strong>
                    <ul>
                      {exportState.result.failed.slice(0, 4).map((fail, index) => (
                        <li key={`${fail.item.id}-${index}`}><strong>{fail.item.title}</strong> — {fail.message}</li>
                      ))}
                      {exportState.result.failed.length > 4 && (
                        <li>…and {exportState.result.failed.length - 4} more.</li>
                      )}
                    </ul>
                  </div>
                </div>
              )}
              <p className="export-tiny">
                Unzip the folder, then drag the WAV files into Samples in Novation Components. Credits are in{' '}
                <code>attribution.txt</code>, and <code>pack-info.txt</code> has the loading steps.
              </p>
              <div className="export-actions">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => triggerBlobDownload(exportState.result.blob, exportState.result.filename)}
                >
                  <Download size={17} /> Download again
                </button>
                <button type="button" className="btn btn-lime" onClick={closeExport}>Back to crate</button>
              </div>
            </div>
          )}

          {exportState.status === 'error' && (
            <div className="export-modal export-error">
              <span className="export-icon is-error"><AlertTriangle size={30} /></span>
              <span className="kicker">EXPORT STOPPED</span>
              <h2 id="export-title">The pack did not come together.</h2>
              <p className="export-sub">{exportState.message}</p>
              {exportState.failed.length > 0 && (
                <div className="export-warn">
                  <AlertTriangle size={19} />
                  <div>
                    <strong>What failed</strong>
                    <ul>
                      {exportState.failed.slice(0, 4).map((fail, index) => (
                        <li key={`${fail.item.id}-${index}`}><strong>{fail.item.title}</strong> — {fail.message}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
              <p className="export-tiny">
                Nothing in your crate changed. Try again, or download sounds one at a time from the crate list.
              </p>
              <div className="export-actions">
                <button type="button" className="btn btn-outline" onClick={closeExport}>Close</button>
                <button type="button" className="btn btn-lime" onClick={startExport}>Try again</button>
              </div>
            </div>
          )}
        </Modal>
      )}

      {sealInfo && (
        <Modal onClose={() => setSealInfo(null)} labelledBy="seal-title" className="modal-seal">
          <div className="seal-modal">
            <button type="button" className="modal-x" onClick={() => setSealInfo(null)} aria-label="Close" title="Close">
              <X size={20} />
            </button>
            <div className="seal-badge" aria-hidden="true"><Stamp size={38} /></div>
            <span className="kicker"><Sparkles size={14} /> ORDER {sealInfo.tier} SEALED</span>
            <h2 id="seal-title">{sealInfo.title}</h2>
            <p className="seal-copy">The label stamped it. Your reward is already in your stash.</p>
            <div className="seal-rewards">
              <span className="reward-chip"><Zap size={14} /> +{sealInfo.xp} XP</span>
              <span className="reward-chip shard"><Gem size={14} /> +{sealInfo.shards} shards</span>
            </div>
            {sealInfo.next ? (
              <div className="seal-next">
                <span className="eyebrow">NEXT ORDER · {sealInfo.next.tier} OF {PACK_ORDERS.length}</span>
                <strong>{sealInfo.next.title}</strong>
                <p>{sealInfo.next.blurb}</p>
                <small>
                  Target: {sealInfo.next.slots} sounds · {sealInfo.next.families} types · {sealInfo.next.rarePlus} rare or better.
                  Your current crate already counts toward it.
                </small>
              </div>
            ) : (
              <div className="seal-next is-legend">
                <span className="eyebrow">ALL {PACK_ORDERS.length} ORDERS SEALED</span>
                <strong>You are a Circuit Legend.</strong>
                <p>Your crate is stamped all the way to the top. Export it and make something loud.</p>
              </div>
            )}
            <button type="button" className="btn btn-lime seal-close-btn" onClick={() => setSealInfo(null)}>
              Keep building
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
