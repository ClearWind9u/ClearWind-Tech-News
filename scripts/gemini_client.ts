import { z } from 'zod';
import {
  classifyGeminiError,
  parseExtraModels,
  GEMINI_BASE_URL,
  GEMINI_MODEL_SPECS,
  isTransient,
  listGenerativeModels,
  ModelPool,
  resolveAvailable,
  type FailureKind,
} from './gemini_models';
import { GEMINI_RESPONSE_SCHEMA, parseGeminiResponse, type GeminiResult } from './gemini_response';

/**
 * One request. The timeout must abort the HTTP request itself: racing a timer against it left the socket open,
 * and the Actions run #362 sat 10 minutes after "Pipeline Done".
 */
const REQUEST_TIMEOUT_MS = 30_000;
/** All models failed for capacity reasons: wait for the first one to recover only if that is quick. */
const MAX_RECOVERY_WAIT_MS = 25_000;
/** Give up on one article after this long, so a bad stretch of API weather cannot eat the run budget. */
const ITEM_DEADLINE_MS = 90_000;
const MAX_PASSES = 2;

/** `system` holds our rules; `user` holds the untrusted article, so text inside it cannot pose as instructions. */
export interface GeminiPrompt {
  system: string;
  user: string;
}

const GenerateContentResponseSchema = z.object({
  candidates: z
    .array(
      z.object({
        content: z.object({ parts: z.array(z.object({ text: z.string().optional(), thought: z.boolean().optional() })).optional() }).optional(),
        finishReason: z.string().optional(),
      })
    )
    .optional(),
  promptFeedback: z.object({ blockReason: z.string().optional() }).optional(),
});

/**
 * One generateContent call over REST (https://ai.google.dev/api/generate-content). The old SDK
 * (@google/generative-ai) is no longer maintained, and its successor brings retries and auth code we do not use.
 * No temperature: Gemini 3.6 and newer ignore it. Errors read "[status STATUS] message" for classifyGeminiError.
 */
async function generateContent(apiKey: string, model: string, prompt: GeminiPrompt, baseUrl: string, timeoutMs: number): Promise<string> {
  const response = await fetch(`${baseUrl}/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: prompt.system }] },
      contents: [{ role: 'user', parts: [{ text: prompt.user }] }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: GEMINI_RESPONSE_SCHEMA },
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) {
    // Quota errors name the exhausted limit (per day or per minute) only in `details`.
    const body = (await response.text()).replace(/\s+/g, ' ');
    throw new Error(`[${response.status} ${response.statusText}] ${body.slice(0, 2000)}`);
  }
  const body = GenerateContentResponseSchema.parse(await response.json());
  const candidate = body.candidates?.[0];
  const text = (candidate?.content?.parts ?? []).filter((part) => !part.thought).map((part) => part.text ?? '').join('');
  if (!text) throw new Error(`empty answer (${body.promptFeedback?.blockReason ?? candidate?.finishReason ?? 'no candidate'})`);
  return text;
}

export interface GeminiAttempt {
  result: GeminiResult;
  model: string;
}

/** No model produced a usable answer. `transient` means the cause was capacity or network, not the article. */
export class GeminiUnavailableError extends Error {
  constructor(
    message: string,
    readonly transient: boolean,
    /** The API key was rejected: every call will fail until it is fixed. */
    readonly fatal = false
  ) {
    super(message);
    this.name = 'GeminiUnavailableError';
  }
}

export interface GeminiCallOptions {
  /** Defaults to the shared pool for this process. */
  pool?: ModelPool;
  timeoutMs?: number;
  baseUrl?: string;
  itemDeadlineMs?: number;
  /** Title as published by the source; its names must survive in title_vi. */
  originalTitle?: string;
  sleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** One pool per process (the crawler and the daily audit each run alone), built from what this key can call. */
let sharedPool: ModelPool | undefined;
let sharedPoolPromise: Promise<ModelPool> | undefined;

export function activeModelPool(): ModelPool | undefined {
  return sharedPool;
}

export function getModelPool(apiKey: string): Promise<ModelPool> {
  sharedPoolPromise ??= (async () => {
    try {
      const extra = parseExtraModels(process.env.GEMINI_EXTRA_MODELS);
      if (extra.invalid.length > 0) console.warn(`[Gemini] Ignoring invalid GEMINI_EXTRA_MODELS entries: ${extra.invalid.join(', ')}`);
      const { models, missing } = resolveAvailable([...GEMINI_MODEL_SPECS, ...extra.specs], await listGenerativeModels(apiKey));
      if (missing.length > 0) console.warn(`[Gemini] Not available for this API key, skipped: ${missing.join(', ')}`);
      sharedPool = new ModelPool(models);
    } catch (error) {
      console.warn(`[Gemini] Could not verify the model list (${error instanceof Error ? error.message : error}); using the configured chain.`);
      sharedPool = new ModelPool(GEMINI_MODEL_SPECS.filter((spec) => !spec.match));
    }
    return sharedPool;
  })();
  return sharedPoolPromise;
}

/**
 * Tries models best-first, pacing each to its RPM.
 * - 404 / daily quota: the model is dropped for the run.
 * - 429 per minute, 503 overload, timeout: the model rests briefly; after a full pass fails this way the
 *   call waits for the first model to recover (if soon) and goes round once more.
 * - A rejected answer (shape, template text, meta opening, lost names, invented numbers): next model, no penalty.
 */
export async function callGeminiWithFallback(
  apiKey: string,
  prompt: GeminiPrompt,
  sourceText: string,
  options: GeminiCallOptions = {}
): Promise<GeminiAttempt> {
  const pool = options.pool ?? (await getModelPool(apiKey));
  const sleep = options.sleep ?? defaultSleep;
  const timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
  const deadline = Date.now() + (options.itemDeadlineMs ?? ITEM_DEADLINE_MS);
  const baseUrl = options.baseUrl ?? GEMINI_BASE_URL;

  const errors: string[] = [];
  const kinds: FailureKind[] = [];

  for (let pass = 0; pass < MAX_PASSES && Date.now() < deadline; pass++) {
    // First pass: workhorses. Once they have failed for this article, the reserve models take over.
    for (const spec of pool.eligible(kinds.length > 0)) {
      if (Date.now() >= deadline || pool.fatalReason) break;
      const wait = pool.reserve(spec);
      if (wait > 0) await sleep(wait);

      try {
        const answer = await generateContent(apiKey, spec.id, prompt, baseUrl, timeoutMs);
        const result = parseGeminiResponse(answer, sourceText, options.originalTitle);
        pool.recordSuccess(spec.id);
        return { result, model: spec.id };
      } catch (err) {
        const message = err instanceof Error ? err.message.split('\n')[0] : String(err);
        const kind = classifyGeminiError(message);
        pool.recordFailure(spec.id, kind);
        kinds.push(kind);
        errors.push(`${spec.id}: ${message.slice(0, 200)}`);
      }
    }

    // Another pass only helps when the failures were about capacity and a model will be back soon.
    // Retired, over-quota or refusing models say nothing about capacity elsewhere, so they do not block a retry.
    const capacityOnly = kinds.every((kind) => kind !== 'other' && kind !== 'fatal');
    const recoverIn = pool.nextAvailableInMs();
    // Nothing was even tried (every model is resting): waiting is the only way forward, up to the item deadline.
    // Reserve models that can still answer make waiting pointless.
    if (kinds.length > 0 && pass === 0 && pool.eligible(true).length > 0) continue;
    const maxWait = kinds.length === 0 ? Math.max(0, deadline - Date.now()) : MAX_RECOVERY_WAIT_MS;
    if (pool.fatalReason || !capacityOnly || recoverIn > maxWait || pass === MAX_PASSES - 1) break;
    if (recoverIn > 0) await sleep(recoverIn);
  }

  // Nothing attempted means the models were resting or out of quota: our side, never the article's fault.
  const transient = kinds.length === 0 ? true : kinds.every(isTransient);
  throw new GeminiUnavailableError(
    errors.length > 0 ? errors.join(' | ') : 'no Gemini model available right now',
    transient,
    pool.fatalReason !== undefined
  );
}
