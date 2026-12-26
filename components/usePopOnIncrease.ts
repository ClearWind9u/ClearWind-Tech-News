'use client';

import { useState } from 'react';
import { useBilingual } from './BilingualContext';

/** The `pop` class once `count` has grown. Appearing with a stored value, on load or Back, is not growth. */
export function usePopOnIncrease(count: number): string {
  const { isRestored } = useBilingual();
  const [last, setLast] = useState({ count, isRestored, hasGrown: false });
  if (last.count !== count || last.isRestored !== isRestored) {
    setLast({ count, isRestored, hasGrown: last.isRestored && count > last.count });
  }
  return last.hasGrown ? 'pop' : '';
}
