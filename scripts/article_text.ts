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

/** Blocks that never hold article text. Non-greedy is safe here: these tags are not nested in practice. */
function stripNoise(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|template|iframe|head|nav|header|footer|aside|form)\b[\s\S]*?<\/\1>/gi, ' ');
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
  return (fragment.match(/<p\b[^>]*>[\s\S]*?<\/p>/gi) ?? []).map(toText);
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
