import { describe, expect, test } from 'vitest';
import { isBoilerplateParagraph, isScrapableUrl, isShoppingContent } from './content_filters';

describe('isBoilerplateParagraph', () => {
  test.each([
    'Sean HollisterDec 7, 2026, 11:51 PM UTCLinkShareGiftImage: Acer',
    'Sean Hollister is a senior editor and founding member of The Verge who covers gadgets, games, and toys.',
    'He spent 15 years editing the likes of CNET, Gizmodo, and Engadget.',
    'Stevie Bonifield là người viết tin tức về mọi thứ liên quan đến công nghệ tiêu dùng, từng là phóng viên của Laptop Mag.',
    'If you buy something from a link, The Verge may earn a commission.',
  ])('drops: %s', (p) => expect(isBoilerplateParagraph(p)).toBe(true));

  test.each([
    'NASA released the first seven images from the Nancy Grace Roman Space Telescope that launched in August.',
    'Acer’s first shipment of the Predator Atlas 8 sold out almost instantly at $1,300.',
    'The editor in Visual Studio Code now supports multiple cursors by default.',
  ])('keeps: %s', (p) => expect(isBoilerplateParagraph(p)).toBe(false));
});

describe('isShoppingContent', () => {
  test('flags gift guides, deals and affiliate posts', () => {
    expect(isShoppingContent('The Verge’s 2026 fitness and wellness gift guide', '')).toBe(true);
    expect(isShoppingContent('Apple Watch is 30% off today', '')).toBe(true);
    expect(isShoppingContent('Five laptops worth a look', 'If you buy something from a link, we may earn a commission.')).toBe(true);
    expect(isShoppingContent('Gợi ý quà tặng Noel cho dân IT', '')).toBe(true);
  });
  test('keeps normal tech news', () => {
    expect(isShoppingContent('Acer raises the Predator Atlas 8 price to $1,800', 'The handheld now costs more.')).toBe(false);
    expect(isShoppingContent('Nvidia RTX 5090 goes on sale in Vietnam next week', '')).toBe(false);
  });
});

describe('isScrapableUrl', () => {
  test.each([
    ['https://www.phoronix.com/news/linux-7', true],
    ['https://www.dropbox.com/blog/post', true],
    ['https://github.blog/news-insights/x', true],
    ['https://blog.github.com/ai-and-ml/copilot-fusion', true],
    ['https://gist.github.com/someone/abc', false],
    ['https://youtu.be/abc', false],
    ['https://x.com/someone/status/1', false],
    ['https://github.com/org/repo', false],
    ['https://old.reddit.com/r/programming', false],
    ['https://example.com/paper.PDF', false],
    ['javascript:alert(1)', false],
    ['file:///etc/passwd', false],
    ['not a url', false],
  ])('%s -> %s', (url, expected) => expect(isScrapableUrl(url)).toBe(expected));
});
