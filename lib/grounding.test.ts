import { describe, expect, test } from 'vitest';
import { findUngroundedNumbers } from './grounding';

const source = 'OpenAI ra mắt GPT-6.1 tại DevDay 2026, giá 1,25 USD cho 1 triệu token; hơn 20 sản phẩm mới.';

describe('findUngroundedNumbers', () => {
  test('numbers that appear in the source are grounded', () => {
    expect(findUngroundedNumbers(['OpenAI giới thiệu hơn 20 sản phẩm tại DevDay 2026.'], source)).toEqual([]);
  });

  test('decimal separators may differ between languages', () => {
    expect(findUngroundedNumbers(['Price is $1.25 per 1 million tokens for GPT-6.1.'], source)).toEqual([]);
  });

  test('reports numbers the source never mentions', () => {
    expect(findUngroundedNumbers(['Mô hình nhanh hơn 40% và có 128 nghìn token ngữ cảnh.'], source)).toEqual(['40', '128']);
  });

  test('Vietnamese month numbers are translations of month names', () => {
    expect(findUngroundedNumbers(['Bản phát hành ngày 18 tháng 9.'], 'Released on 18 September.')).toEqual([]);
  });

  test('ignores small counting words like 1 to 3 that summaries use for structure', () => {
    expect(findUngroundedNumbers(['Bài viết nêu 3 điểm chính và 2 rủi ro.'], 'No numbers here.')).toEqual([]);
  });
});

describe('findUngroundedNumbers: equivalent forms', () => {
  test('English number words in the source ground digits in the summary', () => {
    expect(findUngroundedNumbers(['Dự án kéo dài 5 năm và có 12 kỹ sư.'], 'The project took five years with twelve engineers.')).toEqual([]);
  });
  test('leading zeros and ISO dates', () => {
    expect(findUngroundedNumbers(['Ra mắt ngày 7.'], 'Released 2026-12-07.')).toEqual([]);
  });
  test('Vietnamese day/month dates', () => {
    expect(findUngroundedNumbers(['Sự kiện diễn ra ngày 7/12.'], 'The event is on Dec 7.')).toEqual([]);
  });
  test('still catches invented figures', () => {
    expect(findUngroundedNumbers(['Doanh thu tăng 35%.'], 'Revenue grew sharply.')).toEqual(['35']);
  });
});
