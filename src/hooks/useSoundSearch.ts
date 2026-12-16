import { useCallback, useEffect, useRef, useState } from 'react';
import type { SearchFilters, Sound } from '../lib/types';
import { buildSearchUrl, isAbortError, messageForError, searchSounds, type SearchResponse } from '../lib/api';

const memo = new Map<string, SearchResponse>();
const SESSION_PREFIX = 'cc.search.v1.';
const SESSION_TTL = 6 * 60 * 60 * 1000;

function readCache(url: string): SearchResponse | null {
  const fromMemo = memo.get(url);
  if (fromMemo) return fromMemo;
  try {
    const raw = window.sessionStorage.getItem(SESSION_PREFIX + url);
    if (!raw) return null;
    const data = JSON.parse(raw) as { t: number; d: SearchResponse };
    if (!data || typeof data.t !== 'number' || Date.now() - data.t > SESSION_TTL) {
      window.sessionStorage.removeItem(SESSION_PREFIX + url);
      return null;
    }
    memo.set(url, data.d);
    return data.d;
  } catch {
    return null;
  }
}

function writeCache(url: string, data: SearchResponse): void {
  memo.set(url, data);
  if (memo.size > 40) {
    const first = memo.keys().next().value;
    if (first) memo.delete(first);
  }
  try {
    window.sessionStorage.setItem(SESSION_PREFIX + url, JSON.stringify({ t: Date.now(), d: data }));
  } catch {
    // Session storage is full. Drop older cached searches and keep going.
    try {
      const keys: string[] = [];
      for (let i = 0; i < window.sessionStorage.length; i++) {
        const key = window.sessionStorage.key(i);
        if (key && key.startsWith(SESSION_PREFIX)) keys.push(key);
      }
      keys.forEach((key) => window.sessionStorage.removeItem(key));
      window.sessionStorage.setItem(SESSION_PREFIX + url, JSON.stringify({ t: Date.now(), d: data }));
    } catch {
      // Caching is optional. The in-memory copy still works for this visit.
    }
  }
}

async function fetchPage(filters: SearchFilters, page: number, signal?: AbortSignal, bypassCache = false): Promise<SearchResponse> {
  const url = buildSearchUrl(filters, page);
  if (!bypassCache) {
    const cached = readCache(url);
    if (cached) return cached;
  }
  const fresh = await searchSounds(filters, page, signal);
  writeCache(url, fresh);
  return fresh;
}

function dedupe(sounds: Sound[]): Sound[] {
  const seen = new Set<string>();
  const out: Sound[] = [];
  for (const sound of sounds) {
    if (seen.has(sound.id)) continue;
    seen.add(sound.id);
    out.push(sound);
  }
  return out;
}

export interface SoundSearchState {
  sounds: Sound[];
  totalCount: number;
  pageCount: number;
  page: number;
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  moreError: string | null;
  hasMore: boolean;
  loadMore: () => void;
  retry: () => void;
}

export function useSoundSearch(active: SearchFilters): SoundSearchState {
  const activeKey = JSON.stringify(active);
  const [sounds, setSounds] = useState<Sound[]>([]);
  const [meta, setMeta] = useState({ totalCount: 0, pageCount: 1, page: 1 });
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  const activeRef = useRef(active);
  activeRef.current = active;
  const keyRef = useRef(activeKey);
  keyRef.current = activeKey;
  const runIdRef = useRef(0);

  useEffect(() => {
    const runId = ++runIdRef.current;
    const controller = new AbortController();
    setStatus('loading');
    setError(null);
    setMoreError(null);
    setLoadingMore(false);

    fetchPage(activeRef.current, 1, controller.signal, retryNonce > 0)
      .then((response) => {
        if (runId !== runIdRef.current) return;
        setSounds(dedupe(response.sounds));
        setMeta({ totalCount: response.totalCount, pageCount: response.pageCount, page: response.page });
        setStatus('success');
      })
      .catch((err: unknown) => {
        if (isAbortError(err) || runId !== runIdRef.current) return;
        setError(messageForError(err));
        setStatus('error');
      });

    return () => controller.abort();
  }, [activeKey, retryNonce]);

  const loadMore = useCallback(() => {
    if (loadingMore || status !== 'success' || meta.page >= meta.pageCount) return;
    const requestKey = activeKey;
    const requestRun = runIdRef.current;
    const nextPage = meta.page + 1;
    setLoadingMore(true);
    setMoreError(null);
    fetchPage(active, nextPage)
      .then((response) => {
        if (keyRef.current !== requestKey || runIdRef.current !== requestRun) return;
        setSounds((previous) => dedupe([...previous, ...response.sounds]));
        setMeta({
          totalCount: response.totalCount,
          pageCount: response.pageCount,
          page: Math.max(nextPage, response.page),
        });
      })
      .catch((err: unknown) => {
        if (isAbortError(err) || keyRef.current !== requestKey || runIdRef.current !== requestRun) return;
        setMoreError(messageForError(err));
      })
      .finally(() => {
        if (keyRef.current === requestKey && runIdRef.current === requestRun) setLoadingMore(false);
      });
  }, [active, activeKey, loadingMore, meta.page, meta.pageCount, status]);

  const retry = useCallback(() => setRetryNonce((nonce) => nonce + 1), []);

  return {
    sounds,
    totalCount: meta.totalCount,
    pageCount: meta.pageCount,
    page: meta.page,
    loading: status === 'loading',
    loadingMore,
    error: status === 'error' ? error : null,
    moreError,
    hasMore: status === 'success' && meta.page < meta.pageCount,
    loadMore,
    retry,
  };
}
