import { describe, expect, test } from 'vitest';
import { toJsonLd } from './json_ld';

describe('toJsonLd', () => {
  test('cannot close the surrounding script tag', () => {
    const out = toJsonLd({ headline: 'Tin AI </script><script>alert(1)</script>' });
    expect(out).not.toContain('</script');
    expect(out).not.toContain('<');
  });
  test('round-trips to the same data', () => {
    const data = { headline: 'a < b </script>', n: 1 };
    expect(JSON.parse(toJsonLd(data))).toEqual(data);
  });
});
