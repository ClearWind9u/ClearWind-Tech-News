/**
 * Gemini model chain with free-tier quota awareness.
 *
 * Limits below come from the AI Studio rate-limit dashboard (2026-12-08, free tier). Re-check the
 * dashboard when adding or reordering models: limits change and a model missing from it has no free quota.
 */

export interface GeminiModelSpec {
  /** API model id, e.g. "gemini-3.5-flash-lite". */
  id: string;
  /** Requests per minute. */
  rpm: number;
  /** Requests per day. */
  rpd: number;
}

/**
 * Best first. The two Lite models carry the load (500 requests/day each); the 20-per-day models only
 * catch what they cannot answer, so a whole day's crawl never depends on them.
 * Not listed on the dashboard, so no free quota: gemini-2.5-flash, gemini-3.5-flash, gemini-2.0-*, Pro, the "4" family.
 */
export const GEMINI_MODEL_SPECS: readonly GeminiModelSpec[] = [
  { id: 'gemini-3.5-flash-lite', rpm: 15, rpd: 500 },
  { id: 'gemini-3.1-flash-lite', rpm: 15, rpd: 500 },
  { id: 'gemini-3.8-flash', rpm: 5, rpd: 20 },
  { id: 'gemini-3.6-flash', rpm: 5, rpd: 20 },
  { id: 'gemini-3-flash', rpm: 5, rpd: 20 },
  { id: 'gemini-2.5-flash-lite', rpm: 10, rpd: 20 },
];

/** Stay under the published RPM: the dashboard showed 17/15 when calls were not paced. */
const RPM_SAFETY = 0.8;
/** A per-minute limit clears within a minute. */
const RATE_COOLDOWN_MS = 60_000;
/** A model that keeps hitting rate limits is treated as out of quota for the rest of the run. */
const MAX_RATE_HITS = 3;
/** Each article may cost several calls when the first model's answer is rejected; cap the run. */
export const MAX_GEMINI_CALLS_PER_RUN = 100;

export type FailureKind = 'daily' | 'rate' | 'missing' | 'other';

/** Reads the SDK error text: per-day quota and unknown models end a model for the run; per-minute limits only pause it. */
export function classifyGeminiError(message: string): FailureKind {
  if (/\[404\b|is not found|not supported for generateContent/i.test(message)) return 'missing';
  if (/PerDay|per day|daily/i.test(message)) return 'daily';
  if (/\[429\b|RESOURCE_EXHAUSTED|quota|rate.?limit/i.test(message)) return 'rate';
  return 'other';
}

export function minIntervalMs(spec: GeminiModelSpec): number {
  return Math.ceil(60_000 / (spec.rpm * RPM_SAFETY));
}

/** Keeps the configured models the key can actually call (a "-preview" id counts as the same model). */
export function resolveAvailable(
  specs: readonly GeminiModelSpec[],
  listedNames: readonly string[]
): { models: GeminiModelSpec[]; missing: string[] } {
  const names = new Set(listedNames.map((name) => name.replace(/^models\//, '')));
  const models: GeminiModelSpec[] = [];
  const missing: string[] = [];
  for (const spec of specs) {
    if (names.has(spec.id)) models.push(spec);
    else if (names.has(`${spec.id}-preview`)) models.push({ ...spec, id: `${spec.id}-preview` });
    else missing.push(spec.id);
  }
  return { models, missing };
}

/** Model ids (without "models/") that support generateContent for this API key. */
export async function listGenerativeModels(apiKey: string): Promise<string[]> {
  const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000', {
    headers: { 'x-goog-api-key': apiKey },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`models.list answered ${response.status}`);
  const body = (await response.json()) as { models?: Array<{ name?: string; supportedGenerationMethods?: string[] }> };
  return (body.models ?? [])
    .filter((m) => m.name && m.supportedGenerationMethods?.includes('generateContent'))
    .map((m) => (m.name as string).replace(/^models\//, ''));
}

/** Tracks pacing, cool-downs and exhausted models during one run. */
export class ModelPool {
  private readonly lastCall = new Map<string, number>();
  private readonly blockedUntil = new Map<string, number>();
  private readonly rateHits = new Map<string, number>();
  private readonly dead = new Map<string, string>();
  private readonly callCounts = new Map<string, number>();

  constructor(
    readonly specs: readonly GeminiModelSpec[],
    private readonly now: () => number = Date.now
  ) {}

  /** Models worth trying right now, best first. */
  usable(): GeminiModelSpec[] {
    const time = this.now();
    return this.specs.filter((spec) => !this.dead.has(spec.id) && (this.blockedUntil.get(spec.id) ?? 0) <= time);
  }

  /** True when every model is out for the run, so only lower-quality fallbacks remain. */
  isExhausted(): boolean {
    return this.specs.every((spec) => this.dead.has(spec.id));
  }

  /** Milliseconds to wait so the next call to this model stays within its RPM. */
  waitMs(spec: GeminiModelSpec): number {
    const last = this.lastCall.get(spec.id);
    return last === undefined ? 0 : Math.max(0, last + minIntervalMs(spec) - this.now());
  }

  recordCall(id: string): void {
    this.lastCall.set(id, this.now());
    this.callCounts.set(id, (this.callCounts.get(id) ?? 0) + 1);
  }

  recordSuccess(id: string): void {
    this.rateHits.delete(id);
  }

  recordFailure(id: string, kind: FailureKind): void {
    if (kind === 'daily' || kind === 'missing') {
      this.dead.set(id, kind === 'daily' ? 'daily quota used up' : 'not available');
    } else if (kind === 'rate') {
      const hits = (this.rateHits.get(id) ?? 0) + 1;
      this.rateHits.set(id, hits);
      if (hits >= MAX_RATE_HITS) this.dead.set(id, 'rate limited repeatedly');
      else this.blockedUntil.set(id, this.now() + RATE_COOLDOWN_MS);
    }
  }

  get totalCalls(): number {
    return Array.from(this.callCounts.values()).reduce((sum, n) => sum + n, 0);
  }

  /** One line for logs: calls per model and which models dropped out. */
  summary(): string {
    const used = Array.from(this.callCounts, ([id, n]) => `${id} ×${n}`).join(', ') || 'no calls';
    const out = Array.from(this.dead, ([id, why]) => `${id} (${why})`).join(', ');
    return out ? `${used}; out: ${out}` : used;
  }
}
