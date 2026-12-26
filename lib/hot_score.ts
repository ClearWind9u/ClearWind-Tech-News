import type { NewsItem } from '../types/news';

/** Score for an item with no engagement signal (most RSS items). */
export const BASELINE_HOT_SCORE = 50;
const MAX_HOT_SCORE = 99;
/** Points added per order of magnitude of engagement: 10 → +12, 100 → +24, 1000 → +36. */
const POINTS_PER_DECADE = 12;
/** A comment signals more interest than an upvote. */
const COMMENT_WEIGHT = 2;

type EngagementSignals = Partial<Pick<NewsItem, 'upvotes' | 'commentsCount'>>;

function nonNegative(value: number | undefined): number {
  return value !== undefined && Number.isFinite(value) && value > 0 ? value : 0;
}

/**
 * Deterministic "hotness" from real engagement (Hacker News points, Dev.to reactions, comments).
 * Never random and never guessed by the LLM.
 */
export function computeHotScore(signals: EngagementSignals): number {
  const engagement = nonNegative(signals.upvotes) + COMMENT_WEIGHT * nonNegative(signals.commentsCount);
  const score = BASELINE_HOT_SCORE + POINTS_PER_DECADE * Math.log10(1 + engagement);
  return Math.min(MAX_HOT_SCORE, Math.round(score));
}
