'use client';

import { useEffect, useRef, useState } from 'react';
import type { NewsItem } from '../../types/news';
import { buildSpeechScript } from '../../lib/speech_script';
import { useTextToSpeech } from '../../lib/speech_synthesizer';
import { useBilingual } from '../BilingualContext';

const COPIED_MS = 2000;

/** Text in the reader's language, speech, save, share and the keys of the article page. */
export function useArticleReader(article: NewsItem) {
  const { lang, toggleBookmark, isBookmarked, markAsRead } = useBilingual();
  const speech = useTextToSpeech(lang);
  const [isCopied, setIsCopied] = useState(false);
  const copiedTimer = useRef<ReturnType<typeof setTimeout>>();

  // `||` on purpose: an empty translated title must fall back to Vietnamese.
  const title = (lang === 'vi' ? article.title_vi : article.title_en) || article.title_vi;
  const summary = lang === 'vi' ? article.summary_vi : article.summary_en;

  // Child effects run before the provider has read localStorage; marking right away would overwrite the stored list.
  useEffect(() => {
    const timer = setTimeout(() => markAsRead(article.id));
    return () => clearTimeout(timer);
  }, [article.id, markAsRead]);
  useEffect(() => () => clearTimeout(copiedTimer.current), []);

  const toggleSpeech = () => {
    if (!speech.isPlaying) speech.speak(buildSpeechScript({ title, points: summary, sourceName: article.sourceName }, lang));
    else if (speech.isPaused) speech.resume();
    else speech.pause();
  };

  // B saves, O opens the original.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === 'b') toggleBookmark(article);
      else if (key === 'o') window.open(article.url, '_blank', 'noopener,noreferrer');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [article, toggleBookmark]);

  /** Phones get the system share sheet; a mouse user gets the link on the clipboard, with confirmation. */
  const share = async () => {
    const url = `${window.location.origin}/article/${encodeURIComponent(article.id)}`;
    if (typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return; // closed by the reader
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setIsCopied(true);
      clearTimeout(copiedTimer.current);
      copiedTimer.current = setTimeout(() => setIsCopied(false), COPIED_MS);
    } catch (error) {
      console.warn('[Reader] Could not copy the link:', error);
    }
  };

  return {
    title,
    summary,
    speech,
    toggleSpeech,
    isSaved: isBookmarked(article.id),
    toggleSave: () => toggleBookmark(article),
    isCopied,
    share,
  };
}

export type ArticleReader = ReturnType<typeof useArticleReader>;
