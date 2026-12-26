/** Page column shared by the header, the feed and the footer. */
export const container = 'mx-auto w-full max-w-page px-4 sm:px-6';

export const focusRing = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';

export const iconButton = `press inline-flex h-11 min-w-[44px] shrink-0 items-center justify-center rounded text-muted hover:bg-surface-hover hover:text-body ${focusRing}`;

/** Makes a whole `relative` story clickable through its headline link. */
export const storyLink = `story-link rounded hover:text-accent after:absolute after:inset-0 after:content-[''] ${focusRing}`;

export const primaryButton = `press inline-flex min-h-[44px] items-center justify-center gap-2 rounded bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-400 dark:text-emerald-950 dark:hover:bg-emerald-300 ${focusRing}`;
