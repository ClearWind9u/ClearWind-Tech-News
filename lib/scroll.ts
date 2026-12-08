'use client';

/** "smooth" unless the reader asked the OS for reduced motion. */
export function scrollBehavior(): ScrollBehavior {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

/**
 * Brings the feed into view and moves keyboard focus to it, so focus is not lost when the control
 * that triggered the change (e.g. "reset filters") disappears.
 */
export function focusFeed(): void {
  const feed = document.getElementById('news-feed-container');
  if (!feed) return;
  feed.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
  feed.focus({ preventScroll: true });
}
