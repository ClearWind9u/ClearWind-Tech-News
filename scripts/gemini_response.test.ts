import { describe, expect, test } from 'vitest';
import { findMissingNames, parseGeminiResponse } from './gemini_response';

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

  test('rejects a title that translated a product name', () => {
    const translated = { ...valid, title_vi: 'Gỉ sét 1.90 ra mắt borrow checker mới' };
    expect(() => parseGeminiResponse(JSON.stringify(translated), source, valid.title_en)).toThrow(/title_vi.*Rust/);
    expect(parseGeminiResponse(JSON.stringify(valid), source, valid.title_en)).toMatchObject({ title_vi: valid.title_vi });
  });

  test('rejects malformed JSON', () => {
    expect(() => parseGeminiResponse('{not json', source)).toThrow();
  });
});

describe('findMissingNames', () => {
  test.each([
    ['Freenet 1.0', 'Mạng miễn phí 1.0', ['Freenet']],
    ['Show HN: Lantern v2 is out', 'Show HN: Đèn lồng v2 ra mắt', ['Lantern']],
    ['GitHub’s new iPhone app', 'Ứng dụng điện thoại mới', ['GitHub', 'iPhone']],
    ['OpenAI ships GPT-6.1', 'OpenAI ra mắt mô hình mới', ['GPT-6.1']],
  ])('%s => %s', (original, titleVi, missing) => {
    expect(findMissingNames(original, titleVi)).toEqual(missing);
  });

  test.each([
    ['Freenet 1.0', 'FREENET 1.0 ra mắt'],
    ['New iPhones get WiFi 8', 'iPhone mới có Wi-Fi 8'],
    ['GPT-6.1 is here', 'GPT 6.1 ra mắt'],
    ['Breach Hits 1.1 Million People', 'Vụ rò rỉ ảnh hưởng 1,1 triệu người'],
    ['Version 2.0 Released', 'Phát hành phiên bản 2.0'],
    ['Agents posed as a colonel on a DoD platform', 'Agent giả danh đại tá trên nền tảng Bộ Quốc phòng Mỹ'],
    ['Under-16 ban starts in Q3 at $75M', 'Lệnh cấm dưới 16 tuổi bắt đầu từ quý 3, trị giá 75 triệu USD'],
    ['A 26B model with a 0-click bug', 'Mô hình 26 tỷ tham số có lỗi không cần nhấp'],
    ['Mạng Freenet 1.0 và GitHub', 'Tiêu đề tiếng Việt không bị kiểm tra'],
  ])('no complaint: %s => %s', (original, titleVi) => {
    expect(findMissingNames(original, titleVi)).toEqual([]);
  });
});

test('ordinary words that only look like names may be translated', () => {
  for (const title of ['Rated 4.5 stars by users', 'Magnitude 6.5 quake hits data center', 'Best eBook readers', 'PhDs leave AI labs', 'July-2026 patch notes']) {
    expect(findMissingNames(title, 'Tiêu đề đã dịch'), title).toEqual([]);
  }
  expect(findMissingNames('Decoder-7 ships', 'Bộ giải mã ra mắt')).toEqual(['Decoder-7']);
});
