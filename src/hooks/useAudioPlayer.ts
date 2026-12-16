import { useCallback, useEffect, useRef, useState } from 'react';
import type { Sound } from '../lib/types';

export interface PlayerCallbacks {
  onStarted: (sound: Sound) => void;
  onListen: (seconds: number) => void;
  onError: (sound: Sound, message: string) => void;
}

export interface AudioPlayerApi {
  current: Sound | null;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  error: string | null;
  playSound: (sound: Sound) => void;
  toggle: () => void;
  seek: (seconds: number) => void;
  stop: () => void;
}

const PLAY_ERROR = 'This preview would not play. Open the source link to hear it.';

export function useAudioPlayer(callbacks: PlayerCallbacks): AudioPlayerApi {
  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const soundRef = useRef<Sound | null>(null);
  const startedRef = useRef(false);
  const accRef = useRef(0);
  const failedKeyRef = useRef<string | null>(null);

  const [current, setCurrent] = useState<Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const failPlayback = useCallback((message: string) => {
    const sound = soundRef.current;
    setIsLoading(false);
    setIsPlaying(false);
    setError(message);
    if (sound) {
      const key = `${sound.id}:${sound.url}`;
      if (failedKeyRef.current !== key) {
        failedKeyRef.current = key;
        callbacksRef.current.onError(sound, message);
      }
    }
  }, []);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audioRef.current = audio;

    const onPlaying = () => {
      setIsLoading(false);
      setIsPlaying(true);
      setError(null);
      const sound = soundRef.current;
      if (sound && !startedRef.current) {
        startedRef.current = true;
        callbacksRef.current.onStarted(sound);
      }
    };
    const onPause = () => setIsPlaying(false);
    const onWaiting = () => {
      if (!audio.paused) setIsLoading(true);
    };
    const onCanPlay = () => setIsLoading(false);
    const onLoadedMetadata = () => {
      setIsLoading(false);
      if (Number.isFinite(audio.duration) && audio.duration > 0) setDuration(audio.duration);
    };
    const onTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const onEnded = () => {
      setIsPlaying(false);
      setDuration((previous) => previous || audio.duration || 0);
      setCurrentTime(audio.duration || 0);
    };
    const onError = () => {
      if (!soundRef.current || !audio.src) return;
      failPlayback(PLAY_ERROR);
    };

    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    return () => {
      audio.pause();
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
      audio.removeAttribute('src');
      try {
        audio.load();
      } catch {
        // Ignore cleanup errors from a detached audio element.
      }
      audioRef.current = null;
    };
  }, [failPlayback]);

  // Count real listening time in small batches for the "Deep listen" quests.
  useEffect(() => {
    if (!isPlaying) return;
    const interval = window.setInterval(() => {
      accRef.current += 1;
      if (accRef.current >= 5) {
        const seconds = accRef.current;
        accRef.current = 0;
        callbacksRef.current.onListen(seconds);
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isPlaying]);

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    const sound = soundRef.current;
    if (!audio || !sound) return;
    if (audio.paused) {
      setError(null);
      setIsLoading(true);
      const promise = audio.play();
      if (promise) {
        promise.catch((reason: unknown) => {
          const name = (reason as { name?: string })?.name;
          if (name === 'AbortError') return;
          if (name === 'NotAllowedError') {
            setIsLoading(false);
            setIsPlaying(false);
            return;
          }
          failPlayback(PLAY_ERROR);
        });
      }
    } else {
      audio.pause();
    }
  }, [failPlayback]);

  const playSound = useCallback(
    (sound: Sound) => {
      const audio = audioRef.current;
      if (!audio) return;
      if (soundRef.current?.id === sound.id && soundRef.current.url === sound.url && audio.src) {
        toggle();
        return;
      }
      soundRef.current = sound;
      startedRef.current = false;
      accRef.current = 0;
      failedKeyRef.current = null;
      setCurrent(sound);
      setCurrentTime(0);
      setDuration(sound.durationSec > 0 ? sound.durationSec : 0);
      setError(null);
      setIsPlaying(false);
      setIsLoading(true);
      audio.pause();
      audio.src = sound.url;
      audio.load();
      const promise = audio.play();
      if (promise) {
        promise.catch((reason: unknown) => {
          const name = (reason as { name?: string })?.name;
          if (name === 'AbortError') return;
          if (name === 'NotAllowedError') {
            // Autoplay was blocked (common on mobile). The track is loaded and waiting for a tap.
            setIsLoading(false);
            setIsPlaying(false);
            return;
          }
          failPlayback(PLAY_ERROR);
        });
      }
    },
    [failPlayback, toggle],
  );

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(seconds)) return;
    const limit = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : (soundRef.current?.durationSec || 0);
    if (limit <= 0) return;
    const clamped = Math.max(0, Math.min(limit, seconds));
    try {
      audio.currentTime = clamped;
      setCurrentTime(clamped);
    } catch {
      // Some streams cannot seek. Ignore the request.
    }
  }, []);

  const stop = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      try {
        audio.load();
      } catch {
        // Ignore.
      }
    }
    soundRef.current = null;
    startedRef.current = false;
    accRef.current = 0;
    setCurrent(null);
    setIsPlaying(false);
    setIsLoading(false);
    setCurrentTime(0);
    setDuration(0);
    setError(null);
  }, []);

  return { current, isPlaying, isLoading, currentTime, duration, error, playSound, toggle, seek, stop };
}
