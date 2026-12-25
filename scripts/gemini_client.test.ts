import http from 'http';
import type { AddressInfo } from 'net';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { callGeminiWithFallback, GeminiUnavailableError } from './gemini_client';
import { ModelPool, type GeminiModelSpec } from './gemini_models';

type Behavior = 'ok' | '503' | '404' | 'daily429' | 'badkey' | 'hang' | 'badshape' | 'blocked';

const source = 'Rust 1.90 adds a new borrow checker. The release lands on 18 September with 40% faster builds.';
const valid = {
  isITRelated: true,
  skipReason: 'none',
  title_vi: 'Rust 1.90 ra mắt borrow checker mới',
  title_en: 'Rust 1.90 ships a new borrow checker',
  summary_vi: [
    'Rust 1.90 được phát hành với borrow checker viết lại hoàn toàn.',
    'Bản phát hành ngày 18 tháng 9 giúp build nhanh hơn 40% trên dự án lớn.',
    'Lập trình viên nên nâng cấp để rút ngắn thời gian CI cho dự án Rust.',
  ],
  summary_en: [
    'Rust 1.90 is out with a rewritten borrow checker for the compiler.',
    'The 18 September release makes builds 40% faster on large projects.',
    'Teams should upgrade to cut CI time on their Rust codebases.',
  ],
  category: 'Software Engineering',
  tags: ['Rust', 'Compiler'],
  readTimeMinutes: 4,
};
const geminiBody = (payload: unknown) => ({
  candidates: [{ content: { role: 'model', parts: [{ text: JSON.stringify(payload) }] }, finishReason: 'STOP' }],
});

// Fast pacing (rpm 6000 -> 12.5 ms) so the tests do not wait for real rate limits.
const specs: GeminiModelSpec[] = ['m1', 'm2', 'm3'].map((id) => ({ id, rpm: 6000, rpd: 500 }));

let server: http.Server;
let baseUrl: string;
let behaviors: Record<string, Behavior>;
let calls: string[];
let lastBody: string;
let closedWhileHanging: number;

beforeAll(async () => {
  server = http.createServer((req, res) => {
    const model = /models\/([^:/]+):generateContent/.exec(req.url ?? '')?.[1] ?? '?';
    calls.push(model);
    lastBody = '';
    req.on('data', (chunk) => (lastBody += chunk));
    const behavior = behaviors[model] ?? 'ok';
    if (behavior === 'hang') {
      req.on('close', () => {
        closedWhileHanging += 1;
      });
      return; // never answer
    }
    const reply = (status: number, body: unknown) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    if (behavior === '503') return reply(503, { error: { code: 503, status: 'UNAVAILABLE', message: 'This model is currently experiencing high demand.' } });
    if (behavior === '404') return reply(404, { error: { code: 404, status: 'NOT_FOUND', message: `This model models/${model} is no longer available to new users.` } });
    if (behavior === 'daily429') return reply(429, { error: { code: 429, status: 'RESOURCE_EXHAUSTED', message: 'Quota exceeded: GenerateRequestsPerDayPerProjectPerModel-FreeTier' } });
    if (behavior === 'badkey') return reply(400, { error: { code: 400, status: 'INVALID_ARGUMENT', message: 'API key not valid. Please pass a valid API key.' } });
    if (behavior === 'blocked') return reply(200, { promptFeedback: { blockReason: 'SAFETY' } });
    if (behavior === 'badshape') return reply(200, geminiBody({ ...valid, summary_vi: undefined }));
    return reply(200, geminiBody(valid));
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => {
  server.closeAllConnections();
  server.close();
});

beforeEach(() => {
  behaviors = {};
  calls = [];
  closedWhileHanging = 0;
});

const prompt = { system: 'rules', user: 'article' };
const noSleep = async () => undefined;
const opts = (pool: ModelPool, extra = {}) => ({ pool, baseUrl, timeoutMs: 400, sleep: noSleep, ...extra });

describe('callGeminiWithFallback against a fake Gemini server', () => {
  test('returns the first model that answers', async () => {
    const pool = new ModelPool(specs);
    const attempt = await callGeminiWithFallback('k', prompt, source, opts(pool));
    expect(attempt.model).toBe('m1');
    expect(attempt.result).toMatchObject({ isITRelated: true });
    expect(calls).toEqual(['m1']);
  });

  test('sends our rules as the system instruction, the article as user text, and no ignored parameters', async () => {
    await callGeminiWithFallback('k', prompt, source, opts(new ModelPool(specs)));
    const body = JSON.parse(lastBody);
    expect(body.systemInstruction.parts).toEqual([{ text: 'rules' }]);
    expect(body.contents).toEqual([{ role: 'user', parts: [{ text: 'article' }] }]);
    expect(Object.keys(body.generationConfig).sort()).toEqual(['responseMimeType', 'responseSchema']);
  });

  test('an empty (blocked) answer moves on to the next model', async () => {
    behaviors = { m1: 'blocked' };
    expect((await callGeminiWithFallback('k', prompt, source, opts(new ModelPool(specs)))).model).toBe('m2');
  });

  test('503 on the first model moves on to the next and rests the first', async () => {
    behaviors = { m1: '503' };
    const pool = new ModelPool(specs);
    const attempt = await callGeminiWithFallback('k', prompt, source, opts(pool));
    expect(attempt.model).toBe('m2');
    expect(pool.usable().map((m) => m.id)).toEqual(['m2', 'm3']); // m1 is cooling down
  });

  test('a hung request is aborted at the timeout and its socket is closed', async () => {
    behaviors = { m1: 'hang' };
    const pool = new ModelPool(specs);
    const started = Date.now();
    const attempt = await callGeminiWithFallback('k', prompt, source, opts(pool));
    expect(attempt.model).toBe('m2');
    expect(Date.now() - started).toBeLessThan(3000);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(closedWhileHanging).toBe(1); // the server saw the client hang up: no leaked connection
  });

  test('a retired model (404) and an exhausted model (daily 429) are dropped for the run', async () => {
    behaviors = { m1: '404', m2: 'daily429' };
    const pool = new ModelPool(specs);
    const attempt = await callGeminiWithFallback('k', prompt, source, opts(pool));
    expect(attempt.model).toBe('m3');
    expect(pool.usable().map((m) => m.id)).toEqual(['m3']);
    calls = [];
    await callGeminiWithFallback('k', prompt, source, opts(pool));
    expect(calls).toEqual(['m3']); // the dead models are not tried again
  });

  test('when every model is overloaded it reports a transient failure, not a bad article', async () => {
    behaviors = { m1: '503', m2: '503', m3: '503' };
    const pool = new ModelPool(specs);
    await expect(callGeminiWithFallback('k', prompt, source, opts(pool))).rejects.toMatchObject({
      name: 'GeminiUnavailableError',
      transient: true,
    });
  });

  test('answers that fail validation on every model are a permanent failure', async () => {
    behaviors = { m1: 'badshape', m2: 'badshape', m3: 'badshape' };
    const pool = new ModelPool(specs);
    const error = await callGeminiWithFallback('k', prompt, source, opts(pool)).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(GeminiUnavailableError);
    expect((error as GeminiUnavailableError).transient).toBe(false);
  });

  test('stops trying once the per-article deadline has passed', async () => {
    behaviors = { m1: 'hang', m2: 'hang', m3: 'hang' };
    const pool = new ModelPool(specs);
    const started = Date.now();
    await expect(
      callGeminiWithFallback('k', prompt, source, opts(pool, { timeoutMs: 300, itemDeadlineMs: 500 }))
    ).rejects.toBeInstanceOf(GeminiUnavailableError);
    expect(Date.now() - started).toBeLessThan(2500);
  });
});

describe('outage reporting', () => {
  test('a rejected API key is fatal and stops after the first call', async () => {
    behaviors = { m1: 'badkey', m2: 'badkey', m3: 'badkey' };
    const pool = new ModelPool(specs);
    const error = (await callGeminiWithFallback('k', prompt, source, opts(pool)).catch((e: unknown) => e)) as GeminiUnavailableError;
    expect(error).toMatchObject({ transient: true, fatal: true });
    expect(calls).toEqual(['m1']);
  });

  test('all models resting is a transient outage that attempts nothing', async () => {
    const pool = new ModelPool(specs);
    for (const m of specs) pool.recordFailure(m.id, 'overloaded');
    const error = (await callGeminiWithFallback('k', prompt, source, opts(pool, { itemDeadlineMs: 50 })).catch((e: unknown) => e)) as GeminiUnavailableError;
    expect(error).toMatchObject({ transient: true, fatal: false });
    expect(calls).toEqual([]);
  });
});

describe('reserve fallback', () => {
  const mixed: GeminiModelSpec[] = [
    { id: 'm1', rpm: 6000, rpd: 500 },
    { id: 'm2', rpm: 6000, rpd: 500 },
    { id: 'r1', rpm: 6000, rpd: 20 },
  ];

  test('when both workhorses are overloaded the reserve answers instead of the crawl giving up', async () => {
    behaviors = { m1: '503', m2: '503' };
    const attempt = await callGeminiWithFallback('k', prompt, source, opts(new ModelPool(mixed)));
    expect(attempt.model).toBe('r1');
    expect(calls).toEqual(['m1', 'm2', 'r1']);
  });

  test('the reserve is not touched while a workhorse answers', async () => {
    await callGeminiWithFallback('k', prompt, source, opts(new ModelPool(mixed)));
    expect(calls).toEqual(['m1']);
  });
});
