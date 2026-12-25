/** Shared control styles of the reading area (article page, reader dialog, drawer, player, footer). */
import { focusRing } from '../home/styles';

export { focusRing, primaryButton } from '../home/styles';
export const iconButton = `press inline-flex h-11 min-w-[44px] shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface-hover hover:text-body disabled:pointer-events-none disabled:opacity-30 ${focusRing}`;
export const secondaryButton = `press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-pill border border-line-strong bg-surface px-5 text-sm font-medium text-body hover:bg-surface-hover ${focusRing}`;
export const dangerButton = `press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-pill bg-rose-700 px-5 text-sm font-semibold text-white hover:bg-rose-800 ${focusRing}`;
export const backdrop = 'absolute inset-0 animate-fade-in bg-slate-900/50 dark:bg-black/70';
