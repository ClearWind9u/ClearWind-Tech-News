'use client';

import { useCallback, useEffect, useState } from 'react';
import { addToReadingDay, localDayKey, parseReadingDay, READING_GOAL_KEY, type ReadingDay } from '@/lib/reading_goal';

function load(): ReadingDay {
  const today = localDayKey(new Date());
  try {
    return parseReadingDay(localStorage.getItem(READING_GOAL_KEY), today);
  } catch {
    return parseReadingDay(null, today);
  }
}

/** Stories opened today. Zero until mounted, then follows localStorage and the local calendar day. */
export function useReadingGoal() {
  const [readToday, setReadToday] = useState(0);

  useEffect(() => {
    const refresh = () => setReadToday(load().ids.length);
    refresh();
    document.addEventListener('visibilitychange', refresh); // a tab left open overnight, or read in another tab
    return () => document.removeEventListener('visibilitychange', refresh);
  }, []);

  const recordRead = useCallback((id: string) => {
    const next = addToReadingDay(load(), id, localDayKey(new Date()));
    try {
      localStorage.setItem(READING_GOAL_KEY, JSON.stringify(next));
    } catch {
      // Private browsing: progress is shown but not kept.
    }
    setReadToday(next.ids.length);
  }, []);

  return { readToday, recordRead };
}
