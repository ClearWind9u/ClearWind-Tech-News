import { NewsItemSchema } from '../types/news';
import { decodeHtml } from './it_translator';
import { isBoilerplateParagraph, isShoppingContent } from './content_filters';

/** Shorter paragraphs are captions, labels and menu items. */
const MIN_PARAGRAPH_CHARS = 40;
/** Fewer usable paragraphs than this means the chosen scope was wrong (or the page is not an article). */
const MIN_PARAGRAPHS = 3;

/**
 * Page chrome and forum noise only. Words like "podcast" or "github copilot" are article content on
 * tech sites: the old list contained them and erased every GitHub Blog post about Copilot.
 */
const CHROME_PHRASES = [
  'sign in', 'sign up', 'appearance settings', 'skip to content', 'cookie policy', 'privacy policy',
  'terms of service', 'all rights reserved', 'subscribe to our', 'toggle navigation', 'create an account',
  'đăng nhập', 'đăng xuất', 'cài đặt tài khoản', 'bản quyền thuộc về', 'tin liên quan',
  'thíchkhông thích', 'likelikedislike', 'ngu vl', 'phò phạch', 'xàm xàm',
];

export interface ExtractedPage {
  text: string;
  /** The page carries an affiliate disclosure, i.e. it is a shopping post. */
  isAffiliate: boolean;
}

const NOISE_TAGS = ['script', 'style', 'noscript', 'svg', 'template', 'iframe', 'head', 'nav', 'header', 'footer', 'aside', 'form'];

/**
 * Finds `<tag ...>` ... `</tag>` blocks with indexOf scans instead of a lazy regex. The regex rescanned to the end
 * of the page for every opener without a closer (quadratic: seconds on a hostile page, with every timer blocked);
 * here a tag whose closer is missing is looked up once and never again.
 */
function blocksOf(html: string, tag: string): Array<{ start: number; end: number }> {
  const lower = html.toLowerCase();
  const opener = `<${tag}`;
  const closer = `</${tag}>`;
  const blocks: Array<{ start: number; end: number }> = [];
  let from = 0;
  while (from < lower.length) {
    const start = lower.indexOf(opener, from);
    if (start < 0) break;
    const next = lower.charCodeAt(start + opener.length);
    const isWordChar = (next >= 97 && next <= 122) || (next >= 48 && next <= 57);
    if (isWordChar) {
      from = start + opener.length; // e.g. <pre when looking for <p
      continue;
    }
    const close = lower.indexOf(closer, start);
    if (close < 0) break; // no closer anywhere after this point: later openers cannot have one either
    blocks.push({ start, end: close + closer.length });
    from = close + closer.length;
  }
  return blocks;
}

function removeBlocks(html: string, tag: string): string {
  const blocks = blocksOf(html, tag);
  if (blocks.length === 0) return html;
  let out = '';
  let cursor = 0;
  for (const { start, end } of blocks) {
    out += `${html.slice(cursor, start)} `;
    cursor = end;
  }
  return out + html.slice(cursor);
}

/** Blocks that never hold article text. Non-greedy is safe here: these tags are not nested in practice. */
function stripNoise(html: string): string {
  return NOISE_TAGS.reduce(removeBlocks, html.replace(/<!--[\s\S]*?-->/g, ' '));
}

/** From the first <article> to the last </article>, or the whole page when there is none. */
function articleScope(html: string): string {
  const start = html.search(/<article\b/i);
  const end = html.toLowerCase().lastIndexOf('</article>');
  return start >= 0 && end > start ? html.slice(start, end + '</article>'.length) : html;
}

function toText(fragment: string): string {
  return decodeHtml(fragment.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function paragraphsOf(fragment: string): string[] {
  return blocksOf(fragment, 'p').map(({ start, end }) => toText(fragment.slice(start, end)));
}

function isUsable(paragraph: string): boolean {
  if (paragraph.length < MIN_PARAGRAPH_CHARS) return false;
  const lower = paragraph.toLowerCase();
  return !CHROME_PHRASES.some((phrase) => lower.includes(phrase)) && !isBoilerplateParagraph(paragraph);
}

/** Forum threads (XenForo) keep the post body in <div class="bbWrapper"> as text and <br>, not <p>. */
function forumPostLines(html: string): string[] {
  const first = html.search(/class=["'][^"']*\bbbWrapper\b/i);
  if (first < 0) return [];
  const afterFirst = html.slice(first + 1);
  const nextPost = afterFirst.search(/class=["'][^"']*\bbbWrapper\b/i);
  const block = nextPost >= 0 ? afterFirst.slice(0, nextPost) : afterFirst.slice(0, 20_000);
  return block
    .replace(/<br\s*\/?>|<\/p>|<\/div>|<\/li>/gi, '\n')
    .split('\n')
    .map(toText);
}

/** Real article pages are 100-300 KB; anything past this is padding or hostile. */
const MAX_HTML_CHARS = 400_000;

/**
 * Article text from raw HTML: the first `maxChars` characters of the page's real paragraphs.
 * Tries the <article> element first, then the whole page, then forum-style post bodies.
 */
export function extractArticleText(rawHtml: string, maxChars: number): ExtractedPage {
  // The lazy tag regexes below are quadratic on pages full of unclosed tags (a 2 MB page took 93 s and blocks
  // every timer). Real articles are far smaller, so only the head of a huge page is read.
  const page = stripNoise(rawHtml.slice(0, MAX_HTML_CHARS));
  const isAffiliate = paragraphsOf(page).some((paragraph) => isShoppingContent('', paragraph));

  const scoped = articleScope(page);
  let paragraphs = paragraphsOf(scoped).filter(isUsable);
  if (paragraphs.length < MIN_PARAGRAPHS && scoped !== page) paragraphs = paragraphsOf(page).filter(isUsable);
  if (paragraphs.length < 2) paragraphs = forumPostLines(page).filter(isUsable);

  const seen = new Set<string>();
  const unique = paragraphs.filter((paragraph) => !seen.has(paragraph) && seen.add(paragraph));
  return { text: unique.join(' ').slice(0, maxChars), isAffiliate };
}

/** Best first; the first one with a usable URL wins. */
const IMAGE_META_NAMES = ['og:image', 'og:image:secure_url', 'twitter:image'];
/** A longer meta tag is an inline data: image or hostile. */
const MAX_META_CHARS = 4096;
const GENERIC_IMAGE_FILE = /(?:^|[^a-z])(?:logo|favicon|default|placeholder|avatar)(?![a-z])/i;

function metaAttribute(tag: string, name: 'property' | 'name' | 'content'): string | undefined {
  const match = tag.match(new RegExp(`[\\s"']${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i'));
  return match?.[1] ?? match?.[2] ?? match?.[3];
}

/** The page is untrusted: only a public https image URL that is not a site logo may reach readers. */
function safeImageUrl(raw: string, pageUrl: string): string | undefined {
  if (!raw.trim()) return undefined;
  let url: URL;
  try {
    url = new URL(decodeHtml(raw).trim(), pageUrl);
  } catch {
    return undefined;
  }
  if (url.protocol === 'http:') url.protocol = 'https:';
  if (url.protocol !== 'https:' || url.username || url.password) return undefined;
  const host = url.hostname.replace(/\.$/, '');
  const isPrivateHost = !host.includes('.') || /^[\d.]+$/.test(host) || /\.(?:local|localhost|internal)$/.test(host);
  if (isPrivateHost || host.startsWith('[')) return undefined;
  const file = url.pathname.split('/').pop() ?? '';
  if (/\.svgz?$/i.test(file) || GENERIC_IMAGE_FILE.test(file)) return undefined;
  // Viblo renders a PNG card that only repeats the title (57 of 59 stories on 2026-12-26); real covers are JPEGs.
  if (host === 'images.viblo.asia' && /\.png$/i.test(file)) return undefined;
  return NewsItemSchema.shape.thumbnailUrl.parse(url.href);
}

/** The share image a page declares in its meta tags (og:image, then twitter:image). */
export function extractPageImage(rawHtml: string, pageUrl: string): string | undefined {
  const html = rawHtml.slice(0, MAX_HTML_CHARS);
  const found = new Map<string, string>();
  // indexOf plus a capped window per tag keeps this linear on pages full of unclosed tags.
  const lower = html.toLowerCase();
  for (let start = lower.indexOf('<meta'); start >= 0; start = lower.indexOf('<meta', start + 5)) {
    const window = html.slice(start, start + MAX_META_CHARS);
    const end = window.indexOf('>');
    if (end < 0) continue;
    const tag = window.slice(0, end);
    const name = (metaAttribute(tag, 'property') ?? metaAttribute(tag, 'name'))?.toLowerCase();
    if (!name || !IMAGE_META_NAMES.includes(name) || found.has(name)) continue;
    const url = safeImageUrl(metaAttribute(tag, 'content') ?? '', pageUrl);
    if (url) found.set(name, url);
  }
  return IMAGE_META_NAMES.map((name) => found.get(name)).find(Boolean);
}
