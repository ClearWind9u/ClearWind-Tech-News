'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { SpeechPart } from './speech_script';

const RATES = [1, 1.25, 1.5];

/** Pausing or stopping aborts a pending play(); that is not a failure. */
const isAbort = (error: unknown) => error instanceof DOMException && error.name === 'AbortError';

/** Reads a script aloud, one /api/tts request per part. A part that fails is skipped. */
export function useTextToSpeech(lang: 'vi' | 'en') {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(RATES[0]);
  /** Point being read; -1 during the headline, null otherwise. */
  const [currentPointIndex, setCurrentPointIndex] = useState<number | null>(null);
  /** The part being played. Events of any other audio element are ignored. */
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isPausedRef = useRef(false);
  const rateRef = useRef(playbackRate);

  const stop = useCallback(() => {
    const audio = audioRef.current;
    audioRef.current = null;
    audio?.pause();
    audio?.removeAttribute('src');
    isPausedRef.current = false;
    setIsPlaying(false);
    setIsPaused(false);
    setCurrentPointIndex(null);
  }, []);

  const speak = useCallback(
    (script: readonly SpeechPart[]) => {
      stop();
      const playPart = (position: number) => {
        const part = script[position];
        if (!part) return stop();
        const audio = new Audio(`/api/tts?text=${encodeURIComponent(part.text)}&lang=${lang}`);
        const playNext = () => {
          if (audioRef.current === audio) playPart(position + 1);
        };
        const skip = (error: unknown) => {
          if (audioRef.current !== audio || isPausedRef.current || isAbort(error)) return;
          console.warn('[Speech] Skipped a part that could not be played:', error);
          playNext();
        };
        audioRef.current = audio;
        audio.playbackRate = rateRef.current;
        audio.onended = playNext;
        audio.onerror = () => skip(audio.error);
        audio.play().catch(skip);
        setCurrentPointIndex(part.pointIndex);
      };
      setIsPlaying(true);
      playPart(0);
    },
    [lang, stop]
  );

  const pause = () => {
    isPausedRef.current = true;
    audioRef.current?.pause();
    setIsPaused(true);
  };
  const resume = () => {
    isPausedRef.current = false;
    audioRef.current?.play().catch((error: unknown) => {
      if (isAbort(error)) return;
      console.warn('[Speech] Could not resume:', error);
      stop();
    });
    setIsPaused(false);
  };

  const cyclePlaybackRate = () => {
    const next = RATES[(RATES.indexOf(playbackRate) + 1) % RATES.length];
    rateRef.current = next;
    if (audioRef.current) audioRef.current.playbackRate = next;
    setPlaybackRate(next);
  };

  // Leaving the page or changing the language silences the voice.
  useEffect(() => stop, [lang, stop]);

  return { isPlaying, isPaused, playbackRate, currentPointIndex, speak, pause, resume, stop, cyclePlaybackRate };
}
