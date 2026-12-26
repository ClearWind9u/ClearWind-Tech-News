import { describe, expect, test } from 'vitest';
import { classifyCategory, evaluateITRelevance, hasVietnameseSpecificLetters } from './it_translator';

describe('evaluateITRelevance', () => {
  test.each([
    'Chrome 154 Introduces frame-sizing CSS Property, Replacing postMessage Hacks for Responsive Iframes',
    'JEP 546 Lets ZGC Size Its Own Heap in JDK 28, Behind an Opt-In Flag',
    'GitHub Actions adds larger ARM runners for open source projects',
    'Firefox 150 ships WebAssembly garbage collection by default',
  ])('accepts developer news: %s', (title) => {
    expect(evaluateITRelevance(title, '').isIT).toBe(true);
  });

  test('blocks obvious non-tech titles', () => {
    const result = evaluateITRelevance('Hoa hậu Việt Nam 2026 đăng quang', '');
    expect(result.isIT).toBe(false);
    expect(result.blocked).toBe(true);
  });

  test('a blacklisted word in the body does not block a tech title', () => {
    const result = evaluateITRelevance(
      'Mô hình AI mới giúp phát hiện ung thư sớm',
      'Hệ thống được thử nghiệm tại bệnh viện K với 2.000 ca chụp.'
    );
    expect(result.blocked).toBe(false);
    expect(result.isIT).toBe(true);
  });
});

describe('classifyCategory', () => {
  test('returns null when nothing matches, so the feed default applies', () => {
    expect(classifyCategory('Lorem ipsum dolor sit amet')).toBeNull();
  });
  test('Java platform news is software engineering', () => {
    expect(classifyCategory('JEP 546 Lets ZGC Size Its Own Heap in JDK 28, Behind an Opt-In Flag')).toBe('Software Engineering');
  });
});

describe('evaluateITRelevance with blacklisted words', () => {
  test('a clear tech signal outweighs a blacklisted title word', () => {
    const result = evaluateITRelevance('Bệnh viện Bạch Mai bị tấn công ransomware', '');
    expect(result.blocked).toBe(false);
    expect(result.isIT).toBe(true);
  });
});

describe('hasVietnameseSpecificLetters', () => {
  test('ignores accents shared with other languages', () => {
    expect(hasVietnameseSpecificLetters('The new Pokémon game ships with a café mode')).toBe(false);
  });
  test('detects Vietnamese text', () => {
    expect(hasVietnameseSpecificLetters('Bản cập nhật mới')).toBe(true);
    expect(hasVietnameseSpecificLetters('Phạm Minh Chính')).toBe(true);
  });
});
