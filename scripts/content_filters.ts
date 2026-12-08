/**
 * Paragraph and article filters for scraped news pages.
 * Kept as pure functions so they can be tested against real snippets.
 */

/** Bylines, timestamps, share bars and author bios that sit inside the article body on many sites. */
const BOILERPLATE_PATTERNS: readonly RegExp[] = [
  /\b\d{1,2}:\d{2}\s*(?:AM|PM)\s*UTC/i, // "Dec 7, 2026, 11:51 PM UTC" (The Verge byline, often glued to the next word)
  /Link\s*Share/, // share bar text glued to the byline
  /\b(?:is|was) (?:a|an|the) (?:senior |staff |contributing |deputy |news |managing )?(?:editor|writer|reporter|correspondent|columnist)\b/i,
  /\b(?:là|từng là) (?:một )?(?:biên tập viên|phóng viên|nhà báo|cây bút)\b/i,
  /\bspent \d+ years (?:editing|writing|covering)\b/i,
  /\bmay earn a commission\b/i,
  /\bcó thể (?:kiếm được|nhận) (?:hoa hồng|tiền hoa hồng)\b/i,
];

export function isBoilerplateParagraph(paragraph: string): boolean {
  return BOILERPLATE_PATTERNS.some((pattern) => pattern.test(paragraph));
}

/** Shopping content: gift guides, deals and affiliate round-ups are not tech news. */
const SHOPPING_TITLE = /\b(?:gift guide|gift ideas|best deals?|deals? of the day|\d+% off|black friday|cyber monday|prime day)\b|\b(?:quà tặng|khuyến mãi|giảm giá \d+%|săn sale)\b/i;
const AFFILIATE_TEXT = /\bmay earn a commission\b|\bcó thể (?:kiếm được|nhận) hoa hồng\b/i;

export function isShoppingContent(title: string, text: string): boolean {
  return SHOPPING_TITLE.test(title) || AFFILIATE_TEXT.test(text);
}

/**
 * Pages that are apps, not articles: repositories, gists, social networks, video. Only these exact hosts
 * (and their subdomains for the social/video ones) are skipped: blog.github.com is the GitHub Blog.
 */
const SKIP_EXACT_HOSTS = ['github.com', 'gist.github.com'];
const SKIP_HOST_SUFFIXES = ['twitter.com', 'x.com', 'reddit.com', 'youtube.com', 'youtu.be'];

export function isScrapableUrl(url: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
  const host = parsed.hostname.toLowerCase();
  if (SKIP_EXACT_HOSTS.includes(host)) return false;
  if (SKIP_HOST_SUFFIXES.some((suffix) => host === suffix || host.endsWith(`.${suffix}`))) return false;
  return !parsed.pathname.toLowerCase().endsWith('.pdf');
}
