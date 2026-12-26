'use client';

import { useEffect, useState } from 'react';
import { leaveVisit, parseVisit, recordVisit, VISIT_STORAGE_KEY, type Visit } from '@/lib/last_visit';
import { readStored, writeStored } from '@/lib/safe_storage';
import { useBilingual } from './BilingualContext';

/** Often enough that a tab in use is never taken for a reader who was away. */
const ACTIVE_EVERY_MS = 5 * 60_000;

const loadVisit = () => parseVisit(readStored(VISIT_STORAGE_KEY), Date.now());
const saveVisit = (visit: Visit | null) => {
  if (visit) writeStored(VISIT_STORAGE_KEY, JSON.stringify(visit));
  return visit;
};

/**
 * Keeps track of the current visit and returns its marker: stories newer than this are new to the reader.
 * `newestShown`: newest story of the plain front page, or null on any other page, which only counts as activity.
 */
export function useVisit(newestShown: string | null): string | null {
  const { isRestored } = useBilingual();
  const [marker, setMarker] = useState<string | null>(null);

  useEffect(() => {
    if (!isRestored) return; // muted sources are not known yet, so `newestShown` may be one of theirs
    const arrive = () => setMarker(saveVisit(recordVisit(loadVisit(), Date.now(), newestShown))?.marker ?? null);
    const leave = () => {
      const visit = loadVisit();
      if (visit) saveVisit(leaveVisit(visit, Date.now()));
    };
    const onVisibilityChange = () => (document.visibilityState === 'visible' ? arrive() : leave());
    arrive();
    const timer = window.setInterval(() => document.visibilityState === 'visible' && arrive(), ACTIVE_EVERY_MS);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      leave();
    };
  }, [isRestored, newestShown]);

  return marker;
}
