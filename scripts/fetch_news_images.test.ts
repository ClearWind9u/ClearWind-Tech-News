import { beforeEach, expect, test, vi } from 'vitest';
import type { NewsDatabase } from '../types/news';
import { runCrawlerPipeline, parseRunOptions } from './fetch_news';

const saved = vi.hoisted(() => ({ db: undefined as NewsDatabase | undefined }));
vi.mock('../lib/db', () => ({
  getNewsDatabase: async () => ({ lastUpdated: '2026-12-01T00:00:00.000Z', totalArticles: 0, articles: [] }),
  saveNewsDatabase: async (db: NewsDatabase) => {
    saved.db = db;
    return true;
  },
}));
vi.mock('./rejected_cache', () => ({ loadRejected: () => ({}), saveRejected: () => undefined, isSuppressed: () => false, recordRejection: () => undefined }));
vi.mock('./gemini_client', () => ({
  activeModelPool: () => undefined,
  GeminiUnavailableError: class extends Error {},
  callGeminiWithFallback: async () => ({
    model: 'test-model',
    result: {
      isITRelated: true,
      title_vi: 'Rust ra mắt borrow checker mới',
      title_en: 'Rust ships a new borrow checker',
      summary_vi: ['Rust phát hành borrow checker viết lại.', 'Bản mới giúp build nhanh hơn trước.', 'Nhóm dùng Rust nên nâng cấp sớm.'],
      summary_en: ['Rust released a rewritten borrow checker.', 'The new version makes builds faster.', 'Rust teams should upgrade early on.'],
      category: 'Software Engineering',
      tags: ['Rust'],
      readTimeMinutes: 3,
    },
  }),
}));

const PAGE = 'https://dev.to/rust/post';
const TEXT = 'Rust ships a rewritten borrow checker that makes builds faster on large projects for every team. ';
let pageFetches = 0;

async function crawl(description: string, coverImage: string | null, page: () => Response) {
  vi.stubGlobal('fetch', async (url: string) => {
    if (url !== PAGE) return Response.json([{ url: PAGE, title: 'Rust ships a new borrow checker', description, cover_image: coverImage }]);
    pageFetches += 1;
    return page();
  });
  await runCrawlerPipeline(parseRunOptions(['--source=dev.to']));
  return saved.db?.articles[0];
}
const htmlPage = () =>
  new Response(`<head><meta property="og:image" content="/cover.jpg"></head>${`<p>${TEXT.repeat(3)}</p><p>${TEXT.repeat(4)}</p>`}`, {
    headers: { 'content-type': 'text/html' },
  });

beforeEach(() => {
  saved.db = undefined;
  pageFetches = 0;
  vi.stubEnv('GEMINI_API_KEY', 'k');
});

test.each([
  ['short feed text: the page read for its text also gives the image', TEXT],
  ['long feed text: the page is read once, for the image', TEXT.repeat(20)],
])('%s', async (_name, description) => {
  expect((await crawl(description, null, htmlPage))?.thumbnailUrl).toBe('https://dev.to/cover.jpg');
  expect(pageFetches).toBe(1);
});

test('a feed image is kept and no page is read for it', async () => {
  expect((await crawl(TEXT.repeat(20), 'https://cdn.example.com/feed.jpg', htmlPage))?.thumbnailUrl).toBe('https://cdn.example.com/feed.jpg');
  expect(pageFetches).toBe(0);
});

test('a failed image lookup never rejects the story', async () => {
  const story = await crawl(TEXT.repeat(20), null, () => new Response('', { status: 503 }));
  expect(story?.title_en).toBe('Rust ships a new borrow checker');
  expect(story?.thumbnailUrl).toBeUndefined();
});
