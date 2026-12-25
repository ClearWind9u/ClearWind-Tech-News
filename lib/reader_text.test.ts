import { describe, expect, it } from 'vitest';
import { formatPublishedAt, splitFigures } from './reader_text';

const figures = (text: string) => splitFigures(text).filter((p) => p.isFigure).map((p) => p.text);

describe('splitFigures', () => {
  it.each([
    ['Violet Phone giá 99 USD, RAM 4GB và pin 5.000 mAh.', ['99 USD', '4GB', '5.000 mAh']],
    ['Doanh thu tăng 12,5% lên 2,3 tỷ USD.', ['12,5%', '2,3 tỷ USD']],
    ['It raised $480 million, or about €10.', ['$480 million', '€10']],
    ['A $2.5B deal.', ['$2.5B']],
  ])('finds measured figures in %s', (text, expected) => {
    expect(figures(text)).toEqual(expected);
  });

  it.each(['Ngày 24-12-2026 vá CVE-2026-154269 trong LXD 9.9.', 'GPT-4 có 127 mô hình', 'Bản 5 GBase', ''])(
    'leaves dates, ids, versions and bare counts plain: %s',
    (text) => {
      expect(figures(text)).toEqual([]);
    }
  );

  it('never changes the text', () => {
    const text = '(99% và $5) rồi 3 triệu USD.';
    expect(splitFigures(text).map((p) => p.text).join('')).toBe(text);
  });
});

describe('formatPublishedAt', () => {
  it('uses Vietnam time in both languages, crossing midnight', () => {
    expect(formatPublishedAt('2026-12-24T18:41:00.000Z', 'vi')).toBe('25/12/2026, 01:41');
    expect(formatPublishedAt('2026-12-24T18:41:00.000Z', 'en')).toBe('Dec 25, 2026, 01:41 GMT+7');
  });

  it('returns an empty string for an invalid date', () => {
    expect(formatPublishedAt('soon', 'vi')).toBe('');
  });
});
