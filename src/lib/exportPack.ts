import JSZip from 'jszip';
import type { CrateItem } from './types';
import { convertSoundToWav, isAbortError } from './wav';
import { formatDate, fileSlug, licenseLabel, sourceLabel } from './util';
import { MAX_PACK_SECONDS, MAX_SAMPLE_SECONDS, packZipName } from './game';

export interface ExportProgress {
  index: number;
  total: number;
  title: string;
  step: 'converting' | 'packing' | 'done';
}

export interface ExportedFile {
  item: CrateItem;
  filename: string;
  durationSec: number;
  trimmed: boolean;
}

export interface FailedFile {
  item: CrateItem;
  message: string;
}

export interface ExportResult {
  filename: string;
  blob: Blob;
  converted: ExportedFile[];
  failed: FailedFile[];
  totalSeconds: number;
}

export class PackExportError extends Error {
  code: 'empty' | 'cancelled';
  failed: FailedFile[];
  constructor(code: 'empty' | 'cancelled', message: string, failed: FailedFile[] = []) {
    super(message);
    this.name = 'PackExportError';
    this.code = code;
    this.failed = failed;
  }
}

function attributionBlock(files: ExportedFile[]): string {
  const lines: string[] = [
    'CIRCUIT CRATE — ATTRIBUTION',
    '===========================',
    '',
    'Keep these credits with your sounds. Each file below was converted from the',
    'public preview stream of the original work. Licences apply to the original',
    'work. Follow the links to check the full terms and get the original upload.',
    '',
  ];
  files.forEach((file, index) => {
    const item = file.item;
    lines.push(`${index + 1}. ${file.filename}`);
    lines.push(`   Title:   ${item.title}`);
    lines.push(`   Creator: ${item.creator}`);
    const licence = licenseLabel(item.license, item.licenseVersion);
    lines.push(`   Licence: ${licence}${item.licenseUrl ? ` — ${item.licenseUrl}` : ''}`);
    lines.push(`   Source:  ${sourceLabel(item.source)}${item.landingUrl ? ` — ${item.landingUrl}` : ''}`);
    if (item.attribution) lines.push(`   Credit:  ${item.attribution}`);
    lines.push('');
  });
  return lines.join('\n');
}

function packInfoBlock(args: {
  packName: string;
  username: string;
  converted: ExportedFile[];
  failed: FailedFile[];
  totalSeconds: number;
}): string {
  const { packName, username, converted, failed, totalSeconds } = args;
  const lines: string[] = [
    `CIRCUIT CRATE PACK — ${packName}`,
    '================================',
    '',
    'Built for Novation Circuit Tracks. Drag these WAV files into the Samples',
    'area of Novation Components and send your pack to the device.',
    '',
    `WAV files: ${converted.length} of ${converted.length + failed.length} selected sounds`,
    `Total sample time: ${totalSeconds.toFixed(1)}s of ${MAX_PACK_SECONDS.toFixed(1)}s allowed per Circuit Tracks pack`,
    'Format: 48 kHz, 16-bit, mono PCM WAV',
    `Per-sample cap: ${MAX_SAMPLE_SECONDS.toFixed(1)}s (longer previews are trimmed with a short fade-out)`,
    `Packed by: ${username}`,
    `Date: ${formatDate(Date.now())}`,
    '',
    'HOW TO LOAD',
    '1. Unzip this file into a folder.',
    '2. Open Novation Components (components.novationmusic.com) and connect your Circuit Tracks.',
    '3. Open a pack, go to Samples, and drag WAV files into empty slots (64 slots max).',
    '4. Send the pack to your device. Components converts audio to 48 kHz mono 16-bit automatically.',
    '',
    'NOTES',
    '- WAVs are made in your browser from public preview streams, so they are not lossless originals.',
    '- Circuit Tracks allows 64 samples, 98.3 seconds per sample and 196.6 seconds in total per pack.',
    '- Sound credits and licence links are in attribution.txt. Keep them with your pack.',
  ];
  if (failed.length > 0) {
    lines.push('', 'COULD NOT CONVERT');
    failed.forEach((fail) => lines.push(`- ${fail.item.title} (${sourceLabel(fail.item.source)}): ${fail.message}`));
  }
  lines.push('');
  return lines.join('\n');
}

/** Convert every crate item to WAV and bundle them with credits into one ZIP. */
export async function buildPackZip(args: {
  items: CrateItem[];
  packName: string;
  username: string;
  onProgress?: (progress: ExportProgress) => void;
  signal?: AbortSignal;
}): Promise<ExportResult> {
  const { items, packName, username, onProgress, signal } = args;
  const total = items.length;
  const zip = new JSZip();
  const converted: ExportedFile[] = [];
  const failed: FailedFile[] = [];

  for (let i = 0; i < items.length; i++) {
    if (signal?.aborted) throw new PackExportError('cancelled', 'Export cancelled.');
    const item = items[i];
    onProgress?.({ index: i, total, title: item.title, step: 'converting' });
    try {
      const wav = await convertSoundToWav(item, { signal });
      const filename = `${String(i + 1).padStart(2, '0')}_${fileSlug(item.title || 'sample', 32)}.wav`;
      zip.file(filename, wav.blob);
      converted.push({ item, filename, durationSec: wav.durationSec, trimmed: wav.trimmed });
    } catch (error) {
      if (isAbortError(error) || (error instanceof PackExportError && error.code === 'cancelled')) {
        throw new PackExportError('cancelled', 'Export cancelled.', failed);
      }
      failed.push({ item, message: error instanceof Error ? error.message : 'Could not convert this file.' });
    }
    // Let the browser paint the progress bar between files.
    await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
  }

  if (signal?.aborted) throw new PackExportError('cancelled', 'Export cancelled.', failed);
  if (converted.length === 0) {
    throw new PackExportError('empty', 'None of the selected sounds could be converted in this browser.', failed);
  }

  const totalSeconds = converted.reduce((sum, file) => sum + file.durationSec, 0);
  zip.file('pack-info.txt', packInfoBlock({ packName, username, converted, failed, totalSeconds }));
  zip.file('attribution.txt', attributionBlock(converted));

  onProgress?.({ index: total, total, title: 'Writing ZIP…', step: 'packing' });
  const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
  onProgress?.({ index: total, total, title: 'Done', step: 'done' });

  return {
    filename: packZipName(packName),
    blob,
    converted,
    failed,
    totalSeconds,
  };
}
