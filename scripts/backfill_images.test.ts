import { describe, expect, test } from 'vitest';
import { findImagesForStories } from './backfill_images';

const story = (id: string, host = 'a.example', sourceName = 'A', thumbnailUrl?: string) => ({
  id,
  url: `https://${host}/${id}`,
  sourceName,
  thumbnailUrl,
});

describe('findImagesForStories', () => {
  test('reads at most 4 pages at once and never two from one host', async () => {
    const stories = Array.from({ length: 24 }, (_, i) => story(`s${i}`, `h${i % 6}.example`));
    const active: string[] = [];
    let peak = 0;
    const images = await findImagesForStories(stories, stories, async (url) => {
      const { hostname, pathname } = new URL(url);
      expect(active).not.toContain(hostname);
      active.push(hostname);
      peak = Math.max(peak, active.length);
      await new Promise((resolve) => setTimeout(resolve, 2));
      active.splice(active.indexOf(hostname), 1);
      return `https://cdn.example${pathname}.jpg`;
    });
    expect(peak).toBe(4);
    expect(images.size).toBe(24);
    expect(images.get('s7')).toBe('https://cdn.example/s7.jpg');
  });

  test('drops an image shared by 3 stories of one source, keeps one shared by 2 or by other sources', async () => {
    const stories = [
      story('d1'), story('d2'), story('d3'), story('own'),
      story('p1', 'b.example', 'B'), story('p2', 'b.example', 'B'), story('p3', 'c.example', 'C'),
    ];
    const images = await findImagesForStories(stories, stories, async (url) => {
      const id = new URL(url).pathname.slice(1);
      return `https://cdn.example/${id === 'own' ? 'own' : id[0]}.jpg`;
    });
    expect(Array.from(images.keys()).sort()).toEqual(['own', 'p1', 'p2', 'p3']);
  });

  test('counts photos that are already stored, and leaves out stories without one', async () => {
    const shared = 'https://cdn.example/share.jpg';
    const missing = [story('new'), story('none')];
    const stored = [...missing, story('old1', 'a.example', 'A', shared), story('old2', 'a.example', 'A', shared)];
    const images = await findImagesForStories(missing, stored, async (url) => (url.endsWith('new') ? shared : undefined));
    expect(images.size).toBe(0);
  });
});
