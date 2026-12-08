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

const NotRelevantSchema = z.object({ isITRelated: z.literal(false) });

export type GeminiSummary = z.infer<typeof RelevantSchema>;
export type GeminiResult = GeminiSummary | z.infer<typeof NotRelevantSchema>;

/**
 * Response schema sent to Gemini (structured output) so the model cannot drift from the expected shape.
 * Mirrors RelevantSchema; `isITRelated: false` answers may omit the other fields.
 */
export const GEMINI_RESPONSE_SCHEMA: ObjectSchema = {
  type: SchemaType.OBJECT,
  properties: {
    isITRelated: { type: SchemaType.BOOLEAN },
    title_vi: { type: SchemaType.STRING },
    title_en: { type: SchemaType.STRING },
    summary_vi: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
    summary_en: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
    category: { type: SchemaType.STRING, format: 'enum', enum: [...CANONICAL_CATEGORIES] },
    tags: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
    readTimeMinutes: { type: SchemaType.INTEGER },
  },
  required: ['isITRelated'],
};

/**
 * Parses and checks one Gemini answer. Throws with a short reason when the answer must not be used,
 * so the caller can try the next model.
 */
export function parseGeminiResponse(rawText: string, sourceText: string): GeminiResult {
  const json: unknown = JSON.parse(rawText.replace(/^```json\s*/, '').replace(/\s*```$/, ''));
  if (NotRelevantSchema.safeParse(json).success) return { isITRelated: false };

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
