import { describe, expect, test } from 'vitest';
import {
  classifyGeminiError,
  GEMINI_MODEL_SPECS,
  minIntervalMs,
  ModelPool,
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
  test('timeouts and bad answers are not quota problems', () => {
    expect(classifyGeminiError('timeout 45s')).toBe('other');
    expect(classifyGeminiError('invalid shape at summary_en: Array must contain 3')).toBe('other');
  });
});

describe('model table', () => {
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

  test('paces calls to the same model', () => {
    const { p, advance } = pool();
    expect(p.waitMs(lite)).toBe(0);
    p.recordCall('lite');
    expect(p.waitMs(lite)).toBe(minIntervalMs(lite));
    advance(minIntervalMs(lite));
    expect(p.waitMs(lite)).toBe(0);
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

  test('counts calls per model', () => {
    const { p } = pool();
    p.recordCall('lite');
    p.recordCall('lite');
    p.recordCall('flash');
    expect(p.totalCalls).toBe(3);
    expect(p.summary()).toContain('lite ×2');
  });
});
