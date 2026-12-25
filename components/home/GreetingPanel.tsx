'use client';

import React, { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { DAILY_READING_GOAL } from '@/lib/reading_goal';
import type { UseDailyBriefingReturn } from '@/lib/speech_synthesizer';
import { useBilingual } from '../BilingualContext';
import { Mascot, type MascotMood } from '../brand/Mascot';
import { WindLines } from '../brand/WindLines';
import { primaryButton } from './styles';

interface GreetingPanelProps {
  recentCount: number;
  readToday: number;
  player: UseDailyBriefingReturn;
  onPlay: () => void;
}

const LINE_INTERVAL_MS = 9000;
/** Sáo climbs this many px per story read, up to the goal. */
const CLIMB_PX = 5;

function useGreeting(): string {
  const { t } = useBilingual();
  const [hour, setHour] = useState<number | null>(null); // unknown on the server
  useEffect(() => setHour(new Date().getHours()), []);
  if (hour === null) return t.homeHello;
  if (hour >= 4 && hour < 11) return t.homeMorning;
  if (hour >= 11 && hour < 13) return t.homeNoon;
  if (hour >= 13 && hour < 18) return t.homeAfternoon;
  return t.homeEvening;
}

/** Five small kites: one fills for every story opened today. */
const GoalKites: React.FC<{ done: number }> = ({ done }) => (
  <span className="flex items-center gap-1" aria-hidden="true">
    {Array.from({ length: DAILY_READING_GOAL }, (_, i) => {
      const filled = i < done;
      return (
        <svg key={`${i}-${filled}`} viewBox="0 0 20 26" className={`h-[18px] w-3.5 sm:h-6 sm:w-[18px] ${filled ? 'pop text-amber-500 dark:text-amber-400' : 'text-emerald-800/45 dark:text-emerald-200/45'}`}>
          <path d="M10 2L18 10.5L10 23L2 10.5Z" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    })}
  </span>
);

/** Sáo's corner: how much is new, one tap to listen, and today's reading goal. A single strip on phones. */
export const GreetingPanel: React.FC<GreetingPanelProps> = ({ recentCount, readToday, player, onPlay }) => {
  const { t, isMotionOn } = useBilingual();
  const greeting = useGreeting();
  const [lineIndex, setLineIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const isSpeaking = player.isPlaying && !player.isPaused;
  const isGoalReached = readToday >= DAILY_READING_GOAL;
  const goalLine = isGoalReached
    ? t.homeGoalDone
    : readToday === 0
      ? t.homeGoalStart
      : t.homeGoalLeft.replace('{n}', String(DAILY_READING_GOAL - readToday));
  const lines = [goalLine, t.homeTipThreePoints, t.homeTipListen, t.homeTipQueue, t.homeTipSearch];
  const nextLine = () => setLineIndex((i) => (i + 1) % lines.length);
  const lineCount = lines.length;

  useEffect(() => {
    if (!isMotionOn || isHovered || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setLineIndex((i) => (i + 1) % lineCount), LINE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [isMotionOn, isHovered, lineCount]);

  // Progress is news: show it as soon as it changes.
  useEffect(() => setLineIndex(0), [readToday]);

  const mood: MascotMood = isSpeaking ? 'listening' : isGoalReached ? 'happy' : 'idle';
  const climb = Math.min(readToday, DAILY_READING_GOAL) * CLIMB_PX;
  const PlayIcon = isSpeaking ? Pause : Play;
  const playLabel = isSpeaking ? t.pauseAudio : player.isPlaying ? t.resumeAudio : t.homeListenTop;

  return (
    <div
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
      className="relative flex items-center gap-3 overflow-hidden rounded-lg bg-emerald-100 px-3 py-2 text-emerald-950 dark:bg-emerald-950 dark:text-emerald-50 sm:gap-6 sm:px-6 lg:max-xl:gap-3 lg:max-xl:px-5 sm:py-5"
    >
      <WindLines />

      <div className="relative min-w-0 flex-1 max-sm:order-2">
        <p className="hidden text-sm font-medium text-emerald-900 dark:text-emerald-200 sm:block">{greeting}</p>
        <p className="text-sm font-bold sm:mt-0.5 sm:text-[28px] lg:text-2xl xl:text-[28px] sm:font-extrabold sm:leading-[1.15] sm:tracking-[-0.025em]">
          <span className="tabular-nums">{recentCount}</span> {recentCount === 1 ? t.homeNewStoriesOne : t.homeNewStories}{' '}
          <span className="sm:block">{t.homeIn24h}</span>
        </p>
        <p key={`${lineIndex}-${goalLine}`} className="reveal mt-2 hidden min-h-[40px] text-sm leading-snug text-emerald-900 dark:text-emerald-200 sm:block">
          {lines[lineIndex]}
        </p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-3 sm:mt-3">
          <button type="button" onClick={onPlay} className={`${primaryButton} max-sm:hidden`}>
            <PlayIcon className="h-4 w-4 fill-current" aria-hidden="true" />
            {playLabel}
          </button>
          <div className="flex items-center gap-2">
            <GoalKites done={readToday} />
            <p className="text-xs font-medium text-emerald-900 dark:text-emerald-200">
              <span className="tabular-nums">{readToday}/{DAILY_READING_GOAL}</span> {t.homeGoalToday}
            </p>
          </div>
        </div>
      </div>

      {/* Clicks on Sáo bubble here: the kite loops and says the next line. */}
      <div
        onClick={nextLine}
        className="relative shrink-0 transition-transform duration-700 ease-out max-sm:order-1 max-sm:[&_svg]:h-[58px] max-sm:[&_svg]:w-[46px] lg:max-xl:[&_svg]:h-[130px] lg:max-xl:[&_svg]:w-[104px]"
        style={{ transform: `translateY(${10 - climb}px)` }}
      >
        <Mascot mood={mood} size={128} interactive className="block" />
      </div>

      <button type="button" onClick={onPlay} aria-label={playLabel} className={`${primaryButton} relative order-3 min-w-[44px] !px-0 sm:hidden`}>
        <PlayIcon className="h-4 w-4 fill-current" aria-hidden="true" />
      </button>
    </div>
  );
};
