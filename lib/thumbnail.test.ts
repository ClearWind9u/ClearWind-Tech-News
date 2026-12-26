import { describe, expect, test } from 'vitest';
import { optimizeThumbnailUrl } from './thumbnail';

describe('optimizeThumbnailUrl', () => {
  test('adds a width to The Verge images and keeps existing params', () => {
    const out = optimizeThumbnailUrl('https://platform.theverge.com/a.jpg?quality=90&strip=all', 720);
    const url = new URL(out);
    expect(url.searchParams.get('w')).toBe('720');
    expect(url.searchParams.get('quality')).toBe('90');
  });

  test('rewrites the Dev.to size segment and keeps the aspect ratio', () => {
    const src = 'https://media2.dev.to/dynamic/image/width=1000,height=420,fit=cover/https%3A%2F%2Fx.png';
    expect(optimizeThumbnailUrl(src, 720)).toBe(
      'https://media2.dev.to/dynamic/image/width=720,height=302,fit=cover/https%3A%2F%2Fx.png'
    );
  });

  test('leaves signed or unsupported CDNs untouched', () => {
    const signed = 'https://vcdn1-vnexpress.vnecdn.net/a.jpg?w=1200&q=100&s=abc';
    expect(optimizeThumbnailUrl(signed, 720)).toBe(signed);
    expect(optimizeThumbnailUrl('https://cdn2.tuoitre.vn/thumb_w/1200/a.png', 720)).toBe(
      'https://cdn2.tuoitre.vn/thumb_w/1200/a.png'
    );
  });

  test('returns invalid input unchanged', () => {
    expect(optimizeThumbnailUrl('not a url', 720)).toBe('not a url');
  });
});
