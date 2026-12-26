const DEFAULT_SITE_URL = 'https://windtech-sandy.vercel.app';

/** Canonical origin without trailing slash. `||` on purpose: an empty env var must fall back too. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');

/** Host shown in OG images, e.g. "windtech-sandy.vercel.app". */
export const SITE_HOST = new URL(SITE_URL).host;

export function articleUrl(id: string): string {
  return `${SITE_URL}/article/${encodeURIComponent(id)}`;
}
