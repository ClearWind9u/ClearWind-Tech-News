'use client';

import React from 'react';
import { Headphones, Pause, Play, Square } from 'lucide-react';
import { useBilingual } from '../BilingualContext';
import { Mascot } from '../brand/Mascot';
import { WindLines } from '../brand/WindLines';
import { iconButton, primaryButton, secondaryButton } from './styles';
import type { ArticleReader } from './useArticleReader';

interface ListenProps {
  reader: ArticleReader;
}

/** Listen / pause / resume, plus stop and speed while the voice is on. */
export const ListenControls: React.FC<ListenProps & { isPrimary?: boolean }> = ({ reader, isPrimary = false }) => {
  const { t } = useBilingual();
  const { speech, toggleSpeech } = reader;
  const Icon = !speech.isPlaying ? Headphones : speech.isPaused ? Play : Pause;
  return (
    <div className="flex items-center gap-1">
      <button type="button" onClick={toggleSpeech} className={isPrimary ? primaryButton : secondaryButton}>
        <Icon className="h-4 w-4" aria-hidden="true" />
        {!speech.isPlaying ? t.listenSummary : speech.isPaused ? t.resumeAudio : t.pauseAudio}
      </button>
      {speech.isPlaying && (
        <>
          <button type="button" onClick={speech.stop} className={iconButton} aria-label={t.stopAudio} title={t.stopAudio}>
            <Square className="h-4 w-4" aria-hidden="true" />
          </button>
          <button type="button" onClick={speech.cyclePlaybackRate} className={`${iconButton} text-sm font-semibold tabular-nums`} aria-label={`${t.audioSpeed} ${speech.playbackRate}x`} title={t.audioSpeed}>
            {speech.playbackRate}x
          </button>
        </>
      )}
    </div>
  );
};

/** Desktop side panel: Sáo reads the story aloud and says where it is. */
export const ListenPanel: React.FC<ListenProps> = ({ reader }) => {
  const { t } = useBilingual();
  const { speech, summary } = reader;
  const index = speech.currentTakeawayIndex;
  const status = !speech.isPlaying
    ? t.readerListenTitle
    : speech.isPaused
      ? t.readerListenPaused
      : index !== null && index >= 0
        ? `${t.readerListenPoint} ${index + 1}/${summary.length}`
        : t.readerListenIntro;

  return (
    <section aria-label={t.listenSummary} className="relative overflow-hidden rounded-xl bg-emerald-500/10 p-4">
      <div className="absolute inset-x-0 bottom-0 h-16">
        <WindLines />
      </div>
      <div className="relative flex items-center gap-4">
        <Mascot interactive mood={speech.isPlaying ? 'listening' : 'reading'} size={76} className="shrink-0" />
        <div className="min-w-0">
          <p className="font-semibold leading-snug text-body tabular-nums">{status}</p>
          <p className="mt-1 text-sm leading-snug text-muted">{t.readerListenBody}</p>
        </div>
      </div>
      <div className="relative mt-4">
        <ListenControls reader={reader} isPrimary />
      </div>
    </section>
  );
};
