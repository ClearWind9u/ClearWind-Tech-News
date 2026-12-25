'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { NewsItem } from '../../types/news';
import { useBilingual } from '../BilingualContext';
import { useTextToSpeech } from '../../lib/speech_synthesizer';
import { recordUserAction } from '../../lib/user_interest_tracker';

const COPIED_MS = 2000;

/** What the article page and the reader dialog share: text in the reader's language, speech, save, share. */
export function useArticleReader(article: NewsItem | null) {
  const { lang, toggleBookmark, isBookmarked } = useBilingual();
  const speech = useTextToSpeech(lang);
  const { speak, stop } = speech;
  const [isCopied, setIsCopied] = useState(false);
  const copiedTimer = useRef<ReturnType<typeof setTimeout>>();

  // `||` on purpose: an empty translated title must fall back to Vietnamese.
  const title = article ? (lang === 'vi' ? article.title_vi : article.title_en) || article.title_vi : '';
  const summary = useMemo(() => (article ? (lang === 'vi' ? article.summary_vi : article.summary_en) : []), [article, lang]);

  // Another story, or leaving the reader: silence the voice and drop the "copied" note.
  useEffect(
    () => () => {
      stop();
      clearTimeout(copiedTimer.current);
      setIsCopied(false);
    },
    [article?.id, stop]
  );

  const startSpeech = useCallback(() => {
    if (article) speak(title, summary, article.sourceName);
  }, [article, speak, title, summary]);

  const toggleSpeech = () => {
    if (!speech.isPlaying) startSpeech();
    else if (speech.isPaused) speech.resume();
    else speech.pause();
  };

  const toggleSave = () => {
    if (!article) return;
    toggleBookmark(article);
    recordUserAction(article, 'bookmark');
  };

  /** Phones get the system share sheet; a mouse user gets the link on the clipboard, with confirmation. */
  const share = async () => {
    if (!article) return;
    recordUserAction(article, 'share');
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
    startSpeech,
    toggleSpeech,
    isSaved: article ? isBookmarked(article.id) : false,
    toggleSave,
    isCopied,
    share,
  };
}

export type ArticleReader = ReturnType<typeof useArticleReader>;
