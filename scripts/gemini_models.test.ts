import { describe, expect, test } from 'vitest';
import {
  classifyGeminiError,
  GEMINI_MODEL_SPECS,
  minIntervalMs,
  ModelPool,
  parseExtraModels,
  resolveAvailable,
  type GeminiModelSpec,
} from './gemini_models';

const lite: GeminiModelSpec = { id: 'lite', rpm: 15, rpd: 500 };
const flash: GeminiModelSpec = { id: 'flash', rpm: 5, rpd: 20 };

describe('classifyGeminiError', () => {
  test('per-day quota', () => {
    expect(classifyGeminiError('[429 Too Many Requests] Quota exceeded ... GenerateRequestsPerDayPerProjectPerModel-FreeTier')).toBe('daily');
  });
  test('per-minute and generic 429', () => {
    expect(classifyGeminiError('[429 Too Many Requests] Quota exceeded for metric ... PerMinute')).toBe('rate');
    expect(classifyGeminiError('[429 Too Many Requests] Resource has been exhausted')).toBe('rate');
  });
  test('unknown model', () => {
    expect(classifyGeminiError('[404 Not Found] models/gemini-9 is not found for API version v1beta')).toBe('missing');
  });
  test('a retired model is missing, not rate limited', () => {
    expect(classifyGeminiError('[404 Not Found] This model models/gemini-2.5-flash is no longer available to new users.')).toBe('missing');
  });
  test('a rejected key is fatal; any other 400 means this model refuses the request', () => {
    expect(classifyGeminiError('[400 Bad Request] API key not valid. Please pass a valid API key. API_KEY_INVALID')).toBe('fatal');
    expect(classifyGeminiError('[403 Forbidden] Your API key was reported as leaked.')).toBe('fatal');
    expect(classifyGeminiError('[400 Bad Request] Invalid JSON payload received. Unknown name "responseSchema"')).toBe('unsupported');
  });
  test('overload and network trouble are transient', () => {
    expect(classifyGeminiError('[503 Service Unavailable] This model is currently experiencing high demand.')).toBe('overloaded');
    expect(classifyGeminiError('timeout 30s')).toBe('timeout');
    expect(classifyGeminiError('[GoogleGenerativeAI Error]: Request aborted when fetching https://x')).toBe('timeout');
  });
  test('bad answers are not capacity problems', () => {
    expect(classifyGeminiError('invalid shape at summary_en: Array must contain 3')).toBe('other');
    expect(classifyGeminiError('numbers not in source: 10')).toBe('other');
  });
});

describe('model table', () => {
  test('retired models are not in the chain', () => {
    expect(GEMINI_MODEL_SPECS.map((m) => m.id)).not.toContain('gemini-2.5-flash-lite');
    expect(GEMINI_MODEL_SPECS.map((m) => m.id)).not.toContain('gemini-2.5-flash');
  });
  test('best-quota models come first and every model has a positive limit', () => {
    const rpd = GEMINI_MODEL_SPECS.map((m) => m.rpd);
    expect(rpd[0]).toBeGreaterThanOrEqual(500);
    expect(rpd[1]).toBeGreaterThanOrEqual(500);
    expect(GEMINI_MODEL_SPECS.every((m) => m.rpm > 0 && m.rpd > 0)).toBe(true);
    expect(new Set(GEMINI_MODEL_SPECS.map((m) => m.id)).size).toBe(GEMINI_MODEL_SPECS.length);
  });
  test('pacing stays under the published RPM', () => {
    expect(60_000 / minIntervalMs(lite)).toBeLessThan(lite.rpm);
    expect(60_000 / minIntervalMs(flash)).toBeLessThan(flash.rpm);
  });
});

describe('resolveAvailable', () => {
  test('keeps listed models, maps -preview ids, reports the rest', () => {
    const { models, missing } = resolveAvailable(
      [lite, flash, { id: 'gone', rpm: 5, rpd: 20 }],
      ['models/lite', 'models/flash-preview']
    );
    expect(models.map((m) => m.id)).toEqual(['lite', 'flash-preview']);
    expect(missing).toEqual(['gone']);
  });
});

describe('ModelPool', () => {
  function pool(start = 0) {
    let time = start;
    const p = new ModelPool([lite, flash], () => time);
    return { p, advance: (ms: number) => void (time += ms) };
  }

  test('reserve books the next slot, so concurrent callers are spaced out', () => {
    const { p, advance } = pool();
    expect(p.reserve(lite)).toBe(0);
    expect(p.reserve(lite)).toBe(minIntervalMs(lite)); // second caller waits one interval
    expect(p.reserve(lite)).toBe(2 * minIntervalMs(lite)); // third waits two
    advance(10 * minIntervalMs(lite));
    expect(p.reserve(lite)).toBe(0);
  });

  test('daily quota or a missing model removes the model for the run', () => {
    const { p } = pool();
    p.recordFailure('lite', 'daily');
    expect(p.usable().map((m) => m.id)).toEqual(['flash']);
    p.recordFailure('flash', 'missing');
    expect(p.isExhausted()).toBe(true);
    expect(p.summary()).toContain('lite (daily quota used up)');
  });

  test('a rate limit pauses the model for a minute, then it returns', () => {
    const { p, advance } = pool();
    p.recordFailure('lite', 'rate');
    expect(p.usable().map((m) => m.id)).toEqual(['flash']);
    advance(60_001);
    expect(p.usable().map((m) => m.id)).toEqual(['lite', 'flash']);
  });

  test('repeated rate limits end the model; a success resets the count', () => {
    const { p, advance } = pool();
    p.recordFailure('lite', 'rate');
    advance(61_000);
    p.recordSuccess('lite');
    p.recordFailure('lite', 'rate');
    advance(61_000);
    p.recordFailure('lite', 'rate');
    advance(61_000);
    expect(p.isExhausted()).toBe(false);
    p.recordFailure('lite', 'rate');
    expect(p.usable().map((m) => m.id)).toEqual(['flash']);
  });

  test('overload pauses a model for 20 s; repeated overload ends it', () => {
    const { p, advance } = pool();
    p.recordFailure('lite', 'overloaded');
    expect(p.usable().map((m) => m.id)).toEqual(['flash']);
    expect(p.nextAvailableInMs()).toBe(20_000); // we wait for the workhorse; the 20/day reserve is held back
    advance(20_001);
    expect(p.usable().map((m) => m.id)).toEqual(['lite', 'flash']);
    for (let i = 0; i < 5; i++) {
      p.recordFailure('lite', 'timeout');
      advance(20_001);
    }
    expect(p.usable().map((m) => m.id)).toEqual(['flash']);
    expect(p.summary()).toContain('lite (timeout repeatedly)');
  });

  test('nextAvailableInMs reports the shortest wait, and infinity when everything is out', () => {
    const { p } = pool();
    p.recordFailure('lite', 'overloaded');
    p.recordFailure('flash', 'rate');
    expect(p.nextAvailableInMs()).toBe(20_000);
    p.recordFailure('lite', 'daily');
    p.recordFailure('flash', 'missing');
    expect(p.nextAvailableInMs()).toBe(Number.POSITIVE_INFINITY);
  });

  test('reserve models wait while a workhorse is only resting, and take over once the workhorses are out', () => {
    let time = 0;
    const p = new ModelPool([lite, flash], () => time);
    p.recordFailure('lite', 'overloaded');
    expect(p.eligible().map((m) => m.id)).toEqual([]); // flash (20/day) is held back
    expect(p.nextAvailableInMs()).toBe(20_000); // we wait for lite, not for flash
    time += 20_001;
    expect(p.eligible().map((m) => m.id)).toEqual(['lite']);
    p.recordFailure('lite', 'daily');
    expect(p.eligible().map((m) => m.id)).toEqual(['flash']);
  });

  test('a rejected API key ends every model and is remembered', () => {
    const { p } = pool();
    p.recordFailure('lite', 'fatal');
    expect(p.isExhausted()).toBe(true);
    expect(p.fatalReason).toBe('API key rejected');
  });

  test('a model that refuses the request is dropped without touching the others', () => {
    const { p } = pool();
    p.recordFailure('lite', 'unsupported');
    expect(p.usable().map((m) => m.id)).toEqual(['flash']);
    expect(p.fatalReason).toBeUndefined();
  });

  test('counts calls per model', () => {
    const { p } = pool();
    p.reserve(lite);
    p.reserve(lite);
    p.reserve(flash);
    expect(p.totalCalls).toBe(3);
    expect(p.summary()).toContain('lite ×2');
  });
});

describe('Gemini 4 and discovered ids', () => {
  test('Gemini 4 Hydrogen is a reserve found by pattern, never by a guessed id', () => {
    const hydrogen = GEMINI_MODEL_SPECS.find((m) => m.id === 'gemini-4-hydrogen');
    expect(hydrogen).toMatchObject({ rpm: 5, rpd: 20 });
    expect(hydrogen?.match).toBeInstanceOf(RegExp);
  });

  test('the real id comes from the key\'s model list; non-text variants are ignored', () => {
    const { models, missing } = resolveAvailable(GEMINI_MODEL_SPECS, [
      'models/gemini-3.5-flash-lite',
      'models/gemini-4-hydrogen-tts',
      'models/gemini-4-hydrogen-preview-0501',
      'models/gemini-4-hydrogen-preview',
    ]);
    expect(models.map((m) => m.id)).toContain('gemini-4-hydrogen-preview'); // shortest text match
    expect(models.map((m) => m.id)).not.toContain('gemini-4-hydrogen-tts');
    expect(missing).toContain('gemini-3.1-flash-lite');
  });

  test('without any Gemini 4 model on the key it is reported missing and the rest of the chain still works', () => {
    const { models, missing } = resolveAvailable(GEMINI_MODEL_SPECS, ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.5-flash']);
    expect(missing).toContain('gemini-4-hydrogen');
    expect(models.map((m) => m.id)).toEqual(['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.5-flash']);
  });

  test('models without free quota (0 per day) are ignored', () => {
    expect(resolveAvailable([{ id: 'gemini-4-neon', rpm: 0, rpd: 0 }], ['gemini-4-neon']).models).toEqual([]);
  });

  test('the chain keeps several workhorses and several reserves, so one failing model never leaves it empty', () => {
    expect(GEMINI_MODEL_SPECS.filter((m) => m.rpd >= 100).length).toBeGreaterThanOrEqual(2);
    expect(GEMINI_MODEL_SPECS.filter((m) => m.rpd < 100).length).toBeGreaterThanOrEqual(3);
  });
});

describe('parseExtraModels', () => {
  test('reads id:rpm:rpd entries', () => {
    expect(parseExtraModels('gemini-4-neon:30:1000, gemini-4-carbon:15:500')).toEqual({
      specs: [
        { id: 'gemini-4-neon', rpm: 30, rpd: 1000 },
        { id: 'gemini-4-carbon', rpm: 15, rpd: 500 },
      ],
      invalid: [],
    });
  });
  test('reports invalid entries instead of guessing', () => {
    const { specs, invalid } = parseExtraModels('ok-model:5:20,bad,no-limits:x:y,:1:2');
    expect(specs.map((s) => s.id)).toEqual(['ok-model']);
    expect(invalid).toEqual(['bad', 'no-limits:x:y', ':1:2']);
  });
  test('empty or missing means no extra models', () => {
    expect(parseExtraModels(undefined)).toEqual({ specs: [], invalid: [] });
    expect(parseExtraModels('')).toEqual({ specs: [], invalid: [] });
  });
});

describe('reserve models', () => {
  const workhorse: GeminiModelSpec = { id: 'w', rpm: 15, rpd: 500 };
  const reserve: GeminiModelSpec = { id: 'r', rpm: 5, rpd: 20 };

  test('includeReserves lets a reserve in while a workhorse is only resting', () => {
    const p = new ModelPool([workhorse, reserve]);
    p.recordFailure('w', 'overloaded');
    expect(p.eligible().map((m) => m.id)).toEqual([]);
    expect(p.eligible(true).map((m) => m.id)).toEqual(['r']);
  });

  test('a reserve spends at most its daily quota / 5 in one run', () => {
    const p = new ModelPool([workhorse, reserve]);
    for (let i = 0; i < 4; i++) p.reserve(reserve);
    expect(p.eligible(true).map((m) => m.id)).toEqual(['w']); // 20 / 5 = 4 calls used up
  });
});
