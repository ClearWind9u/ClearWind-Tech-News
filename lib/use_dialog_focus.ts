'use client';

import { RefObject, useEffect } from 'react';

const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Accessible dialog focus: moves focus into the dialog when it opens, keeps Tab inside it,
 * and returns focus to whatever was focused before when it closes.
 */
export function useDialogFocus(
  isOpen: boolean,
  panelRef: RefObject<HTMLElement>,
  initialFocusRef?: RefObject<HTMLElement>
): void {
  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    (initialFocusRef?.current ?? panelRef.current)?.focus();

    const trapTab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !panelRef.current) return;
      // Skip controls hidden at this breakpoint (e.g. `hidden sm:inline-flex`): they cannot take focus.
      const focusable = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.getClientRects().length > 0
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', trapTab);
    return () => {
      document.removeEventListener('keydown', trapTab);
      previouslyFocused?.focus();
    };
  }, [isOpen, panelRef, initialFocusRef]);
}
