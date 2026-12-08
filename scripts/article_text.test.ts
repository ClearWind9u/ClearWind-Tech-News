import { describe, expect, test } from 'vitest';
import { extractArticleText } from './article_text';

const para = (text: string) => `<p>${text}</p>`;
const LONG1 = 'Chrome 154 adds a frame-sizing CSS property so embedded iframes can resize themselves without postMessage.';
const LONG2 = 'The property ships in Chrome and Edge 154 and is enabled by an opt-in meta tag in the embedded page.';
const LONG3 = 'Developers can remove the resize observer scripts that responsive embeds needed until now across the web.';

describe('extractArticleText', () => {
  test('reads paragraphs even when the content wrapper closes early (old first-</div> regex returned nothing)', () => {
    const html = `<div class="detail-content"><div class="ad"></div>${para(LONG1)}${para(LONG2)}${para(LONG3)}</div>`;
    const { text } = extractArticleText(html, 6000);
    expect(text).toContain('frame-sizing CSS property');
    expect(text).toContain('opt-in meta tag');
  });

  test('keeps paragraphs that mention words the old junk list banned', () => {
    const html = `<body>${para('GitHub Copilot code review now runs several agents in parallel to cover more of a pull request.')}${para('The podcast episode and the hotline number are ordinary words in a tech article about support tooling.')}${para(LONG3)}</body>`;
    const { text } = extractArticleText(html, 6000);
    expect(text).toContain('GitHub Copilot code review');
    expect(text).toContain('podcast episode');
  });

  test('drops navigation, footer, scripts and cookie banners', () => {
    const html = `<nav>${para('Navigation paragraph that is long enough to pass the length filter easily.')}</nav>
      <script>var x = "<p>script paragraph that is long enough to pass the length filter</p>";</script>
      <body>${para(LONG1)}${para('We use cookies. Read our cookie policy and privacy policy for details about tracking.')}${para(LONG2)}${para(LONG3)}</body>
      <footer>${para('Footer paragraph that is long enough to pass the length filter easily too.')}</footer>`;
    const { text } = extractArticleText(html, 6000);
    expect(text).not.toMatch(/Navigation paragraph|script paragraph|Footer paragraph|cookie policy/);
    expect(text).toContain('frame-sizing');
  });

  test('prefers the <article> element over sidebar paragraphs', () => {
    const html = `<div>${para('Sidebar teaser paragraph that is long enough but does not belong to the article body.')}</div>
      <article>${para(LONG1)}${para(LONG2)}${para(LONG3)}</article>`;
    const { text } = extractArticleText(html, 6000);
    expect(text).not.toContain('Sidebar teaser');
    expect(text).toContain('frame-sizing');
  });

  test('falls back to the whole page when <article> holds too little', () => {
    const html = `<article>${para('A short teaser inside article only.')}</article>${para(LONG1)}${para(LONG2)}${para(LONG3)}`;
    expect(extractArticleText(html, 6000).text).toContain('opt-in meta tag');
  });

  test('reads forum posts that use <br> instead of <p>', () => {
    const html = `<div class="bbWrapper">Mình vừa thử iPhone Duo chạy iOS 27 và thấy chế độ StandBy hoạt động độc lập.<br>Pin trụ được cả ngày với cường độ dùng bình thường trong thử nghiệm của mình.<br>Camera an ninh gia đình xem được ngay trên màn hình khóa rất tiện lợi.</div>
      <div class="bbWrapper">Bình luận của người khác không nên bị lẫn vào nội dung bài viết chính này nhé các bạn.</div>`;
    const { text } = extractArticleText(html, 6000);
    expect(text).toContain('StandBy hoạt động độc lập');
    expect(text).not.toContain('Bình luận của người khác');
  });

  test('flags affiliate disclosures even though the paragraph itself is dropped', () => {
    const html = `<body>${para(LONG1)}${para('If you buy something from a link, The Verge may earn a commission on the sale.')}${para(LONG2)}</body>`;
    const result = extractArticleText(html, 6000);
    expect(result.isAffiliate).toBe(true);
    expect(result.text).not.toContain('may earn a commission');
  });

  test('removes duplicate paragraphs and respects the character cap', () => {
    const html = `<body>${para(LONG1)}${para(LONG1)}${para(LONG2)}${para(LONG3)}</body>`;
    expect(extractArticleText(html, 6000).text.split(LONG1).length - 1).toBe(1);
    expect(extractArticleText(html, 50).text).toHaveLength(50);
  });

  test('a page with no article text yields an empty result', () => {
    expect(extractArticleText('<html><body><div>Loading…</div></body></html>', 6000)).toEqual({ text: '', isAffiliate: false });
  });

  test('a huge page of unclosed tags is cut off instead of stalling the event loop', () => {
    const hostile = '<aside>'.repeat(300_000) + '<p>'.repeat(100_000) + '<form>'.repeat(100_000);
    const started = Date.now();
    extractArticleText(hostile, 6000);
    expect(Date.now() - started).toBeLessThan(1500);
  });
});
