'use client';

import React from 'react';
import { Headphones, Pause, Play, Square } from 'lucide-react';
import { useBilingual } from '../BilingualContext';
import { iconButton } from '../home/styles';
import { secondaryButton } from './styles';
import type { ArticleReader } from './useArticleReader';

/** Listen / pause / resume, plus stop and speed while the voice is on. */
export const Listen: React.FC<{ reader: ArticleReader }> = ({ reader }) => {
  const { t } = useBilingual();
  const { speech, toggleSpeech } = reader;
  const Icon = !speech.isPlaying ? Headphones : speech.isPaused ? Play : Pause;
  return (
    <div className="flex items-center gap-1">
      <button type="button" onClick={toggleSpeech} className={secondaryButton}>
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
