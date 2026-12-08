import { describe, expect, test } from 'vitest';
import { parseGeminiResponse } from './gemini_response';

const source = 'Rust 1.90 adds a new borrow checker. The release lands on 18 September with 40% faster builds.';
const valid = {
  isITRelated: true,
  title_vi: 'Rust 1.90 ra mắt borrow checker mới',
  title_en: 'Rust 1.90 ships a new borrow checker',
  summary_vi: [
    'Rust 1.90 được phát hành với borrow checker viết lại hoàn toàn.',
    'Bản phát hành ngày 18 tháng 9 giúp build nhanh hơn 40% trên dự án lớn.',
    'Lập trình viên nên nâng cấp để rút ngắn thời gian CI cho dự án Rust.',
  ],
  summary_en: [
    'Rust 1.90 is out with a rewritten borrow checker for the compiler.',
    'The 18 September release makes builds 40% faster on large projects.',
    'Teams should upgrade to cut CI time on their Rust codebases.',
  ],
  category: 'Software Engineering',
  tags: ['Rust', 'Compiler'],
  readTimeMinutes: 4,
};

describe('parseGeminiResponse', () => {
  test('accepts a grounded, well-formed answer (also inside a ```json fence)', () => {
    const fenced = '```json\n' + JSON.stringify(valid) + '\n```';
    expect(parseGeminiResponse(fenced, source)).toMatchObject({ isITRelated: true, category: 'Software Engineering' });
  });

  test('a skipped article keeps its reason; empty placeholder fields are fine', () => {
    const empty = { isITRelated: false, skipReason: 'too_thin', title_vi: '', title_en: '', summary_vi: [], summary_en: [], category: 'none', tags: [], readTimeMinutes: 1 };
    expect(parseGeminiResponse(JSON.stringify(empty), source)).toEqual({ isITRelated: false, skipReason: 'too_thin' });
  });

  test('a skipped article without a valid reason is retryable (too_thin), never a final verdict', () => {
    expect(parseGeminiResponse('{"isITRelated": false}', source)).toEqual({ isITRelated: false, skipReason: 'too_thin' });
  });

  test('rejects anything other than exactly 3 points', () => {
    const twoPoints = { ...valid, summary_en: valid.summary_en.slice(0, 2) };
    expect(() => parseGeminiResponse(JSON.stringify(twoPoints), source)).toThrow(/summary_en/);
  });

  test('rejects an unknown category', () => {
    expect(() => parseGeminiResponse(JSON.stringify({ ...valid, category: 'Gaming' }), source)).toThrow(/category/);
  });

  test('rejects invented numbers', () => {
    const invented = { ...valid, summary_en: [...valid.summary_en.slice(0, 2), 'Adoption grew 75% in the first week after the release.'] };
    expect(() => parseGeminiResponse(JSON.stringify(invented), source)).toThrow(/75/);
  });

  test('rejects malformed JSON', () => {
    expect(() => parseGeminiResponse('{not json', source)).toThrow();
  });
});
