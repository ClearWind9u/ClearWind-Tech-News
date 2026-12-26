import { z } from 'zod';
import { CANONICAL_CATEGORIES } from '../types/news';
import { findUngroundedNumbers } from '../lib/grounding';
import { hasVietnameseSpecificLetters } from './it_translator';
import { hasMetaOpening, isTemplateSummary } from '../lib/summary_quality';

const ThreePoints = z.array(z.string().trim().min(20)).length(3);

const RelevantSchema = z.object({
  isITRelated: z.literal(true),
  title_vi: z.string().trim().min(5),
  title_en: z.string().trim().min(5),
  summary_vi: ThreePoints,
  summary_en: ThreePoints,
  category: z.enum(CANONICAL_CATEGORIES),
  tags: z.array(z.string().trim().min(1)).min(1).max(6),
  readTimeMinutes: z.number().int().min(1).max(30),
});

/** not_it: a real verdict, final. too_thin: not enough text to summarize, may be retried later. */
export type SkipReason = 'not_it' | 'too_thin';

const NotRelevantSchema = z.object({
  isITRelated: z.literal(false),
  skipReason: z.enum(['not_it', 'too_thin']).catch('too_thin'),
});

type GeminiSummary = z.infer<typeof RelevantSchema>;
export type GeminiResult = GeminiSummary | { isITRelated: false; skipReason: SkipReason };

/**
 * Response schema sent to Gemini (structured output). Every field is required: with only `isITRelated`
 * required, lite models answered `true` and left out `summary_vi` ("invalid shape at summary_vi: Required").
 * For a skipped article the model fills the other fields with empty values.
 */
export const GEMINI_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    isITRelated: { type: 'BOOLEAN' },
    skipReason: { type: 'STRING', format: 'enum', enum: ['none', 'not_it', 'too_thin'] },
    title_vi: { type: 'STRING' },
    title_en: { type: 'STRING' },
    summary_vi: { type: 'ARRAY', items: { type: 'STRING' } },
    summary_en: { type: 'ARRAY', items: { type: 'STRING' } },
    category: { type: 'STRING', format: 'enum', enum: [...CANONICAL_CATEGORIES, 'none'] },
    tags: { type: 'ARRAY', items: { type: 'STRING' } },
    readTimeMinutes: { type: 'INTEGER' },
  },
  required: ['isITRelated', 'skipReason', 'title_vi', 'title_en', 'summary_vi', 'summary_en', 'category', 'tags', 'readTimeMinutes'],
};

/** "Freenet 1.0", "Lantern v2": a capitalised word before a version. "1.1 million" and "4.8 GB" are amounts. */
const NAME_BEFORE_VERSION = /(?<![\w-])([A-Z][\w-]*) (?:v\d+(?:\.\d+)*|\d+(?:\.\d+)+)\b(?! ?(?:%|(?:[Tt]housand|[MmBb]illion|[Tt]rillion|[Pp]ercent|[Tt]imes|[KMGTP]i?B|[MG]Hz|nm|x)\b))/g;
/** Ordinary words that headlines capitalise in front of a version or a number. */
const NOT_A_NAME = /^(?:version|release|update|over|under|top|hits|nearly|about|around|than|in|to|by|at|of|for|and|with|from|is|the|rated|scores?|magnitude|cvss|january|february|march|april|may|june|july|august|september|october|november|december)$/i;
/** GitHub, iPhone, hashCode; not three-letter acronyms such as DoD or PhD, which have Vietnamese names. */
const MIXED_CASE = /^(?![A-Z][a-z][A-Z]s?$)(?!e(?:Books?|Commerce|Sports?|Readers?)$)[A-Za-z][\w-]*$/;
/** GPT-6.1, W3C, RDNA3; not quarters, fiscal years or "Under-16". */
const NAME_WITH_DIGIT = /^(?!(?:Q[1-4]|H[12]|FY\d+)$)(?!(?:under|over|top|mid|pre|post|sub|late|early|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)-)[A-Z][\w.-]*\d/i;

/** Names in an English title that title_vi lost, e.g. "Freenet 1.0" published as "Mạng miễn phí 1.0". */
export function findMissingNames(originalTitle: string, titleVi: string): string[] {
  if (hasVietnameseSpecificLetters(originalTitle)) return [];
  const beforeVersion = Array.from(originalTitle.matchAll(NAME_BEFORE_VERSION), (match) => match[1]).filter(
    (word) => !NOT_A_NAME.test(word)
  );
  const tokens = originalTitle
    .split(/[\s/]+/)
    .map((token) => token.replace(/['’]s?$/, '').replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '').replace(/['’]s$/, ''))
    .filter((token) => (MIXED_CASE.test(token) && /[a-z][A-Z]/.test(token)) || (/^[A-Z]/.test(token) && NAME_WITH_DIGIT.test(token)));

  // "Wi-Fi" = "WiFi", "GPT 6.1" = "GPT-6.1", and Vietnamese has no plural -s.
  const squash = (text: string) => text.toLowerCase().replace(/[\s\u2010-\u2013-]+/g, '');
  const haystack = squash(titleVi);
  return Array.from(new Set([...beforeVersion, ...tokens])).filter((name) => !haystack.includes(squash(name).replace(/s$/, '')));
}

/**
 * Parses and checks one Gemini answer. Throws with a short reason when the answer must not be used,
 * so the caller can try the next model.
 */
export function parseGeminiResponse(rawText: string, sourceText: string, originalTitle = ''): GeminiResult {
  const json: unknown = JSON.parse(rawText.replace(/^```json\s*/, '').replace(/\s*```$/, ''));
  const skipped = NotRelevantSchema.safeParse(json);
  if (skipped.success) return skipped.data;

  const parsed = RelevantSchema.safeParse(json);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new Error(`invalid shape at ${issue.path.join('.') || '(root)'}: ${issue.message}`);
  }

  const summary = parsed.data;
  if (isTemplateSummary([...summary.summary_vi, ...summary.summary_en])) {
    throw new Error('template summary');
  }
  if (hasMetaOpening([...summary.summary_vi, ...summary.summary_en])) {
    throw new Error('point starts with "the article/bài viết…" instead of the news');
  }
  const lostNames = findMissingNames(originalTitle, summary.title_vi);
  if (lostNames.length > 0) {
    throw new Error(`names missing from title_vi: ${lostNames.join(', ')}`);
  }
  const ungrounded = findUngroundedNumbers([...summary.summary_vi, ...summary.summary_en], sourceText);
  if (ungrounded.length > 0) {
    throw new Error(`numbers not in source: ${ungrounded.join(', ')}`);
  }
  return summary;
}
