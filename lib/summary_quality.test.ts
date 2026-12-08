import { describe, expect, test } from 'vitest';
import { hasMetaOpening, isTemplateSummary } from './summary_quality';

const FILLERS = [
  'Tổng quan bối cảnh, sự kiện then chốt và các diễn biến kỹ thuật nổi bật được ghi nhận về Rust 2.0.',
  'Chi tiết kỹ thuật, giải pháp kiến trúc và cơ chế vận hành được áp dụng trong Rust 2.0.',
  'Đánh giá tác động thực tế và giá trị ứng dụng công nghệ cho cộng đồng kỹ sư, lập trình viên quan tâm đến Rust 2.0.',
  'Key architectural developments and core background regarding Rust 2.0.',
  'In-depth technical breakdown and implementation mechanisms introduced in Rust 2.0.',
  'Practical engineering impact and actionable takeaways for developers building with Rust 2.0.',
];

describe('isTemplateSummary', () => {
  test.each(FILLERS)('flags template sentence: %s', (filler) => {
    expect(isTemplateSummary(['A real first point about the release.', 'Second real point.', filler])).toBe(true);
  });

  test('accepts real summaries', () => {
    expect(
      isTemplateSummary([
        'OpenAI giới thiệu hơn 20 sản phẩm tại DevDay ở San Francisco.',
        'GPT-6.1 Sol có hiệu năng lập trình gần bản chủ lực với chi phí token thấp hơn.',
        'Lập trình viên có thêm lựa chọn mô hình rẻ cho tác vụ agent.',
      ])
    ).toBe(false);
  });

});

describe('hasMetaOpening', () => {
  test.each([
    'Bài viết đi sâu vào cơ chế borrow checker của Rust.',
    'Tác giả làm rõ cách cấu hình ZGC trong JDK 28.',
    'The article analyzes how Chrome 154 sizes iframes.',
    'The author explains the new heap flag.',
  ])('flags: %s', (point) => expect(hasMetaOpening([point])).toBe(true));

  test('accepts points that state the news directly', () => {
    expect(hasMetaOpening(['Chrome 154 thêm thuộc tính CSS frame-sizing cho iframe.', 'Apple ra mắt iOS 27.'])).toBe(false);
  });
});
