export const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400';

export const iconButton = `press inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-md text-muted hover:bg-surface-hover hover:text-body ${focusRing}`;

/** Makes a whole `relative` card clickable through its title link and shows focus on the card. */
export const cardLink =
  "focus-visible:outline-none after:absolute after:inset-0 after:rounded-[inherit] after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-emerald-600 dark:focus-visible:after:ring-emerald-400";

export const primaryButton = `press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-pill bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-400 dark:text-emerald-950 dark:hover:bg-emerald-300 ${focusRing}`;
