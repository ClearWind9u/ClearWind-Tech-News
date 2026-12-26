import { afterEach, expect, test, vi } from 'vitest';
import { readStored, writeStored } from './safe_storage';

afterEach(() => vi.unstubAllGlobals());

test('blocked storage reads as empty and writes are dropped', () => {
  vi.stubGlobal('localStorage', { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } });
  expect(readStored('key')).toBeNull();
  expect(() => writeStored('key', 'value')).not.toThrow();
});
