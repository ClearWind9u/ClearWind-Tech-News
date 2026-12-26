import { expect, test } from 'vitest';
import { stepsToList } from './list_history';

const site = 'https://news.test';
const steps = (paths: Array<string | null>, current = paths.length - 1) =>
  stepsToList(paths.map((path) => path && site + path), current);

test('finds the nearest list before the current page', () => {
  expect(steps(['/', '/article/a'])).toBe(-1);
  expect(steps(['/', '/?tag=Rust&page=2', '/article/a', '/article/b'])).toBe(-2);
});

test('ignores lists ahead of the reader and entries without a readable address', () => {
  expect(steps(['/article/a', '/'], 0)).toBeNull();
  expect(steps([null, '/article/a'])).toBeNull();
  expect(steps([])).toBeNull();
});
