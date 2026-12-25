/**
 * Gemini model chain with free-tier quota awareness.
 *
 * Limits come from the AI Studio rate-limit dashboard (2026-12-08, free tier). The dashboard lists models a
 * project can no longer call (gemini-2.5-flash-lite is listed but answers 404 "no longer available to new
 * users"), so every id here is also checked against real calls in the Actions log.
 */

export interface GeminiModelSpec {
  /** API model id, e.g. "gemini-3.5-flash-lite". */
  id: string;
  /** Requests per minute. */
  rpm: number;
  /** Requests per day. */
  rpd: number;
  /**
   * For models whose API id we have not seen, only the dashboard name: pick the id from the key's own model
   * list instead of guessing it. No match means the model is skipped at run time with a warning.
   */
  match?: RegExp;
}

/** Variants of a family that cannot summarize text. */
const NOT_TEXT_MODEL = /(?:tts|live|image|audio|embedding|transcribe|translate|robotics|computer-use)/;

/**
 * Best first. The two Lite models carry the load (500 requests/day each); the 20-per-day models are reserves that
 * only catch what the workhorses cannot answer, so a whole day's crawl never depends on them.
 *
 * Gemini 4 family, from the dashboard: only Hydrogen has free quota (5 RPM, 20/day). Neon, Carbon and Argon are
 * 0/0 (no free quota) and Genie 4 / Omni are not text models, so they are not listed; to use Neon/Carbon/Argon on
 * a paid plan set GEMINI_EXTRA_MODELS (see parseExtraModels) instead of editing this table.
 * Removed: gemini-2.5-flash and gemini-2.5-flash-lite (404 for this project, Actions run #362).
 * gemini-3.5-flash and gemini-3.7-flash are left out: Google routes them to newer models (deprecations page, 2026-12-25).
 * gemini-helium is free and meant for high-volume work (models page, 2026-12-25), but its quota is not in the docs, so
 * it starts with the reserve limits. Raise them once the dashboard shows the real ones.
 */
export const GEMINI_MODEL_SPECS: readonly GeminiModelSpec[] = [
  { id: 'gemini-3.5-flash-lite', rpm: 15, rpd: 500 },
  { id: 'gemini-3.1-flash-lite', rpm: 15, rpd: 500 },
  { id: 'gemini-helium', rpm: 5, rpd: 20 },
  { id: 'gemini-4-hydrogen', rpm: 5, rpd: 20, match: new RegExp(`^gemini-4-hydrogen(?!.*${NOT_TEXT_MODEL.source})`) },
  { id: 'gemini-3.8-flash', rpm: 5, rpd: 20 },
  { id: 'gemini-3.6-flash', rpm: 5, rpd: 20 },
  { id: 'gemini-3-flash', rpm: 5, rpd: 20 },
];

/**
 * Extra models without editing code, e.g. after moving to a paid plan:
 *   GEMINI_EXTRA_MODELS="gemini-4-neon:30:1000,gemini-4-carbon:15:500"   (id:requestsPerMinute:requestsPerDay)
 * A model with 100+ requests/day joins the workhorses, fewer makes it a reserve. Invalid entries are reported.
 */
export function parseExtraModels(raw: string | undefined): { specs: GeminiModelSpec[]; invalid: string[] } {
  const specs: GeminiModelSpec[] = [];
  const invalid: string[] = [];
  for (const entry of (raw ?? '').split(',').map((part) => part.trim()).filter(Boolean)) {
    const [id, rpm, rpd] = entry.split(':');
    const rpmNumber = Number(rpm);
    const rpdNumber = Number(rpd);
    const valid =
      /^[a-z0-9][a-z0-9.\-_]*$/i.test(id ?? '') && Number.isInteger(rpmNumber) && rpmNumber > 0 && Number.isInteger(rpdNumber) && rpdNumber > 0;
    if (valid) specs.push({ id, rpm: rpmNumber, rpd: rpdNumber });
    else invalid.push(entry);
  }
  return { specs, invalid };
}

/** Overridable (GEMINI_BASE_URL) so tests can point the client at a local fake server. */
export const GEMINI_BASE_URL = process.env.GEMINI_BASE_URL ?? 'https://generativelanguage.googleapis.com';

/** A model with fewer requests per day than this is a reserve, not a workhorse. */
const ABUNDANT_RPD = 100;

/** Stay under the published RPM: the dashboard showed 17/15 when calls were not paced. */
const RPM_SAFETY = 0.8;
/** A per-minute limit clears within a minute. */
const RATE_COOLDOWN_MS = 60_000;
/** Overload (503) and timeouts are usually a short spike on Google's side. */
const TRANSIENT_COOLDOWN_MS = 20_000;
/** A model that keeps failing the same way is treated as out for the rest of the run. */
const MAX_RATE_HITS = 3;
const MAX_TRANSIENT_HITS = 5;
/** Crawls plus the audit per day; a reserve model may spend only its daily quota divided by this in one run. */
const RUNS_PER_DAY = 5;
/** Each article may cost several calls when the first model's answer is rejected; cap the run. */
export const MAX_GEMINI_CALLS_PER_RUN = 100;

/**
 * daily/missing/unsupported/fatal: the model (or all of them) is out for the run.
 * rate/overloaded/timeout: pause it and try again later.
 * other: a bad answer (shape, template text, invented numbers): no penalty, the next model may do better.
 */
export type FailureKind = 'daily' | 'rate' | 'overloaded' | 'timeout' | 'missing' | 'unsupported' | 'fatal' | 'other';

/**
 * The failure was about capacity, the network or our own configuration (retired model, request refused, bad
 * API key), not about the article, so it must never count against the article.
 */
export function isTransient(kind: FailureKind): boolean {
  return kind !== 'other';
}

/** Reads the API error text: per-day quota and unknown models end a model for the run; per-minute limits only pause it. */
export function classifyGeminiError(message: string): FailureKind {
  if (/\[404\b|is not found|no longer available|not supported for generateContent/i.test(message)) return 'missing';
  // A rejected key answers HTTP 400 "API key not valid", so this must come before the generic 400 rule.
  if (/\[40[13]\b|API key not valid|API_KEY_INVALID|PERMISSION_DENIED|API key.*(?:leaked|expired)/i.test(message)) return 'fatal';
  if (/\[400\b|INVALID_ARGUMENT/i.test(message)) return 'unsupported';
  if (/PerDay|per day|daily/i.test(message)) return 'daily';
  if (/\[429\b|RESOURCE_EXHAUSTED|quota|rate.?limit/i.test(message)) return 'rate';
  if (/\[50[0234]\b|UNAVAILABLE|overloaded|high demand|try again later/i.test(message)) return 'overloaded';
  if (/timeout\b|aborted|ETIMEDOUT|ECONNRESET|fetch failed/i.test(message)) return 'timeout';
  return 'other';
}

export function minIntervalMs(spec: GeminiModelSpec): number {
  return Math.ceil(60_000 / (spec.rpm * RPM_SAFETY));
}

/**
 * Keeps the configured models the key can actually call. A "-preview" id counts as the same model; a spec
 * with `match` takes the shortest listed id that matches. Specs without free quota (0/day) are ignored.
 */
export function resolveAvailable(
  specs: readonly GeminiModelSpec[],
  listedNames: readonly string[]
): { models: GeminiModelSpec[]; missing: string[] } {
  const names = listedNames.map((name) => name.replace(/^models\//, ''));
  const nameSet = new Set(names);
  const models: GeminiModelSpec[] = [];
  const missing: string[] = [];
  for (const spec of specs) {
    if (spec.rpd <= 0) continue;
    if (spec.match) {
      const found = names.filter((name) => spec.match?.test(name)).sort((a, b) => a.length - b.length || a.localeCompare(b))[0];
      if (found) models.push({ ...spec, id: found });
      else missing.push(spec.id);
    } else if (nameSet.has(spec.id)) models.push(spec);
    else if (nameSet.has(`${spec.id}-preview`)) models.push({ ...spec, id: `${spec.id}-preview` });
    else missing.push(spec.id);
  }
  return { models, missing };
}

/** Model ids (without "models/") that support generateContent for this API key. */
export async function listGenerativeModels(apiKey: string, baseUrl = GEMINI_BASE_URL): Promise<string[]> {
  const response = await fetch(`${baseUrl}/v1beta/models?pageSize=1000`, {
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
  private readonly transientHits = new Map<string, number>();
  private readonly dead = new Map<string, string>();
  private readonly callCounts = new Map<string, number>();
  /** Set when the API key is rejected: nothing will work until it is fixed. */
  fatalReason: string | undefined;

  constructor(
    readonly specs: readonly GeminiModelSpec[],
    private readonly now: () => number = Date.now
  ) {}

  /** Models worth trying right now, best first. */
  usable(): GeminiModelSpec[] {
    const time = this.now();
    return this.specs.filter(
      (spec) => !this.dead.has(spec.id) && (this.blockedUntil.get(spec.id) ?? 0) <= time && !this.overRunShare(spec)
    );
  }

  /** A reserve model may only spend its share of the daily quota in one run, so later runs still have some. */
  private overRunShare(spec: GeminiModelSpec): boolean {
    return spec.rpd < ABUNDANT_RPD && (this.callCounts.get(spec.id) ?? 0) >= Math.max(1, Math.floor(spec.rpd / RUNS_PER_DAY));
  }

  /**
   * Models to try now. A reserve model (under 100 requests/day) normally waits while a workhorse is alive;
   * `includeReserves` (used once the workhorses have failed for the current article) lets them in too.
   */
  eligible(includeReserves = false): GeminiModelSpec[] {
    const workhorseAlive = this.specs.some((spec) => spec.rpd >= ABUNDANT_RPD && !this.dead.has(spec.id));
    const usable = this.usable();
    return workhorseAlive && !includeReserves ? usable.filter((spec) => spec.rpd >= ABUNDANT_RPD) : usable;
  }

  /** True when every model is out for the run, so only lower-quality fallbacks remain. */
  isExhausted(): boolean {
    return this.specs.every((spec) => this.dead.has(spec.id));
  }

  /**
   * Books the next call slot for this model and returns how long to wait for it. Booking and waiting are one
   * step on purpose: with several workers (the audit runs 3 at once) a separate "check, then record" would let
   * all of them pass the check together and burst past the RPM.
   */
  reserve(spec: GeminiModelSpec): number {
    const time = this.now();
    const last = this.lastCall.get(spec.id);
    const slot = last === undefined ? time : Math.max(time, last + minIntervalMs(spec));
    this.lastCall.set(spec.id, slot);
    this.callCounts.set(spec.id, (this.callCounts.get(spec.id) ?? 0) + 1);
    return slot - time;
  }

  recordSuccess(id: string): void {
    this.rateHits.delete(id);
    this.transientHits.delete(id);
  }

  /** Milliseconds until some model that is not out for the run can be tried again (0 when one can now). */
  nextAvailableInMs(): number {
    const time = this.now();
    const alive = this.specs.filter((spec) => !this.dead.has(spec.id));
    const workhorses = alive.filter((spec) => spec.rpd >= ABUNDANT_RPD);
    const waits = (workhorses.length > 0 ? workhorses : alive).map((spec) =>
      Math.max(0, (this.blockedUntil.get(spec.id) ?? 0) - time)
    );
    return waits.length === 0 ? Number.POSITIVE_INFINITY : Math.min(...waits);
  }

  recordFailure(id: string, kind: FailureKind): void {
    if (kind === 'fatal') {
      this.fatalReason = 'API key rejected';
      for (const spec of this.specs) this.dead.set(spec.id, 'API key rejected');
    } else if (kind === 'daily' || kind === 'missing' || kind === 'unsupported') {
      this.dead.set(id, kind === 'daily' ? 'daily quota used up' : kind === 'missing' ? 'not available' : 'request rejected');
    } else if (kind === 'rate') {
      const hits = (this.rateHits.get(id) ?? 0) + 1;
      this.rateHits.set(id, hits);
      if (hits >= MAX_RATE_HITS) this.dead.set(id, 'rate limited repeatedly');
      else this.blockedUntil.set(id, this.now() + RATE_COOLDOWN_MS);
    } else if (kind === 'overloaded' || kind === 'timeout') {
      const hits = (this.transientHits.get(id) ?? 0) + 1;
      this.transientHits.set(id, hits);
      if (hits >= MAX_TRANSIENT_HITS) this.dead.set(id, `${kind} repeatedly`);
      else this.blockedUntil.set(id, this.now() + TRANSIENT_COOLDOWN_MS);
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
