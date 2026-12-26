import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { LOGO_SVG } from './og_brand';

it('uses the same logo as public/icon.svg', () => {
  expect(LOGO_SVG).toBe(readFileSync('public/icon.svg', 'utf8').replace(/\r\n/g, '\n').trim());
});
