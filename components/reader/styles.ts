/** Control styles only the article page, the dialogs and the status pages need; the common ones are in home/styles.ts. */
import { focusRing } from '../home/styles';

export const secondaryButton = `press inline-flex min-h-[44px] items-center justify-center gap-2 rounded border border-line-strong px-4 text-sm font-semibold text-body hover:bg-surface-hover ${focusRing}`;
export const dangerButton = `press inline-flex min-h-[44px] items-center justify-center gap-2 rounded bg-rose-700 px-4 text-sm font-semibold text-white hover:bg-rose-800 ${focusRing}`;
export const textLink = `rounded text-accent underline-offset-4 hover:underline ${focusRing}`;
export const backdrop = 'absolute inset-0 animate-fade-in bg-slate-900/50 dark:bg-black/70';
