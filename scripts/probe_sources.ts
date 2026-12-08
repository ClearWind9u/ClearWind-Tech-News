/**
 * Measures how much article text each feed gives the summarizer, so sources are chosen on data.
 *   npm run probe-sources                          current feeds
 *   npm run probe-sources -- --feed=https://x/rss  also test a candidate feed (repeatable)
 * A source is healthy when at least 4 of its 5 newest items reach MIN_ARTICLE_CHARS (RSS blurb or scraped page).
 */
import Parser from 'rss-parser';
import { MIN_ARTICLE_CHARS, RSS_FEEDS, cleanHtml, fetchFullArticleText } from './fetch_news';
import { runMain } from './run_main';

const ITEMS = 5;
const HEALTHY_AT_LEAST = 4;
const parser = new Parser({
  timeout: 12_000,
  headers: {
    'User-Agent': 'Mozilla/5.0 ClearWind-Tech-Bot/2.0',
    Accept: 'application/rss+xml, application/xml, text/xml, */*',
  },
});

async function measure(name: string, url: string): Promise<string> {
  try {
    const feed = await parser.parseURL(url);
    const lengths: number[] = [];
    for (const item of (feed.items ?? []).slice(0, ITEMS)) {
      if (!item.link) continue;
      const blurb = cleanHtml(item.contentSnippet ?? item.content ?? item.summary ?? item.description ?? '').length;
      const page = (await fetchFullArticleText(item.link.trim())).text.length;
      lengths.push(Math.max(blurb, page));
    }
    const usable = lengths.filter((length) => length >= MIN_ARTICLE_CHARS).length;
    const median = [...lengths].sort((a, b) => a - b)[Math.floor(lengths.length / 2)] ?? 0;
    const verdict = usable >= HEALTHY_AT_LEAST ? 'ok' : 'WEAK';
    return `${name.padEnd(28)} ${`${usable}/${lengths.length}`.padEnd(6)} median ${String(median).padStart(5)} chars  ${verdict}`;
  } catch (error) {
    return `${name.padEnd(28)} FEED ERROR: ${error instanceof Error ? error.message.split('\n')[0].slice(0, 60) : error}`;
  }
}

async function main(): Promise<void> {
  const candidates = process.argv
    .filter((arg) => arg.startsWith('--feed='))
    .map((arg) => ({ name: `candidate ${new URL(arg.slice('--feed='.length)).hostname}`, url: arg.slice('--feed='.length) }));
  const feeds = [...RSS_FEEDS.map((feed) => ({ name: feed.name, url: feed.url })), ...candidates];
  // One feed at a time: a burst of parallel page downloads trips HTTP-client bugs and rate limits.
  for (const feed of feeds) console.log(await measure(feed.name, feed.url));
}

runMain(main, 10 * 60 * 1000);
