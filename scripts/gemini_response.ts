import { z } from 'zod';
import { SchemaType, type ObjectSchema } from '@google/generative-ai';
import { CANONICAL_CATEGORIES } from '../types/news';
import { findUngroundedNumbers } from '../lib/grounding';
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
export const GEMINI_RESPONSE_SCHEMA: ObjectSchema = {
  type: SchemaType.OBJECT,
  properties: {
    isITRelated: { type: SchemaType.BOOLEAN },
    skipReason: { type: SchemaType.STRING, format: 'enum', enum: ['none', 'not_it', 'too_thin'] },
    title_vi: { type: SchemaType.STRING },
    title_en: { type: SchemaType.STRING },
    summary_vi: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
    summary_en: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
    category: { type: SchemaType.STRING, format: 'enum', enum: [...CANONICAL_CATEGORIES, 'none'] },
    tags: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
    readTimeMinutes: { type: SchemaType.INTEGER },
  },
  required: ['isITRelated', 'skipReason', 'title_vi', 'title_en', 'summary_vi', 'summary_en', 'category', 'tags', 'readTimeMinutes'],
};

/**
 * Parses and checks one Gemini answer. Throws with a short reason when the answer must not be used,
 * so the caller can try the next model.
 */
export function parseGeminiResponse(rawText: string, sourceText: string): GeminiResult {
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
  const ungrounded = findUngroundedNumbers([...summary.summary_vi, ...summary.summary_en], sourceText);
  if (ungrounded.length > 0) {
    throw new Error(`numbers not in source: ${ungrounded.join(', ')}`);
  }
  return summary;
}
