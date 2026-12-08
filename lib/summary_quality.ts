/**
 * Openings of the sentence templates the old fallback generator produced when it had no real content.
 * They read like a summary but say nothing about the article, so they must never reach readers.
 */
const TEMPLATE_OPENINGS: readonly RegExp[] = [
  /^Tổng quan bối cảnh, sự kiện then chốt và các diễn biến kỹ thuật nổi bật được ghi nhận về/i,
  /^Chi tiết kỹ thuật, giải pháp kiến trúc và cơ chế vận hành được áp dụng trong/i,
  /^Đánh giá tác động thực tế và giá trị ứng dụng công nghệ cho cộng đồng/i,
  /^Key architectural developments and core background regarding/i,
  /^In-depth technical breakdown and implementation mechanisms introduced in/i,
  /^Practical engineering impact and actionable takeaways for developers/i,
];

export function isTemplateSummary(points: readonly string[]): boolean {
  return points.some((point) => TEMPLATE_OPENINGS.some((pattern) => pattern.test(point.trim())));
}

/**
 * Points that talk about the article instead of the news ("Bài viết phân tích…", "The author explains…").
 * They read as machine-written and push the actual fact further down the sentence.
 */
const META_OPENING = /^(?:bài viết|bài báo|trong bài(?: viết)?|tác giả|thông qua bài|the article|this article|in this article|the author|the post|this post)(?=[\s,:]|$)/i; // not \b: it fails after Vietnamese letters

export function hasMetaOpening(points: readonly string[]): boolean {
  return points.some((point) => META_OPENING.test(point.trim()));
}
