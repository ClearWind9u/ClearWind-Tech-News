/**
 * Asks image CDNs that support on-the-fly resizing for a card-sized image instead of the
 * full-size original. Only hosts verified to shrink the file are rewritten:
 * - platform.theverge.com (WordPress Photon `w=`): ~400 KB -> ~45 KB at 720px
 * - media2.dev.to (`width=…,height=…` path segment): ~180 KB -> ~100 KB at 720px
 * Not rewritten: vnecdn.net (signed URLs, any change returns 401), tuoitre.vn (resized PNG is larger).
 */
export function optimizeThumbnailUrl(url: string, width: number): string {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }

  if (parsed.hostname === 'platform.theverge.com') {
    parsed.searchParams.set('w', String(width));
    return parsed.toString();
  }

  if (parsed.hostname === 'media2.dev.to') {
    return url.replace(/width=(\d+),height=(\d+)/, (_match, w: string, h: string) => {
      const height = Math.round((Number(h) / Number(w)) * width);
      return `width=${width},height=${height}`;
    });
  }

  return url;
}
