import { NewsItem } from '../types/news';
import { getNewsDatabase, saveNewsDatabase } from '../lib/db';
import { resummarizeStoredArticle } from './fetch_news';
import { runMain } from './run_main';
import { hasVietnameseSpecificLetters, isEditorialCleanArticle } from './it_translator';

// Modern Browser User-Agent to prevent anti-scraping blocks from VnExpress, Tuổi Trẻ, etc.
const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 ClearWindLinkAuditor/1.0',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'Accept-Language': 'vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7',
  'Cache-Control': 'no-cache',
};

interface CheckResult {
  isAlive: boolean;
  statusCode?: number;
  reason?: string;
}

/**
 * Checks URL availability.
 * Uses HTTP HEAD first for speed, falls back to GET if server rejects HEAD.
 */
async function checkUrlAvailability(url: string, retryCount = 0): Promise<CheckResult> {
  try {
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return { isAlive: false, reason: 'Invalid Protocol' };
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'HEAD',
        headers: BROWSER_HEADERS,
        redirect: 'follow',
        signal: controller.signal,
      });

      if ([405, 406, 501].includes(response.status)) {
        clearTimeout(timeoutId);
        const getController = new AbortController();
        const getTimeout = setTimeout(() => getController.abort(), 8000);
        response = await fetch(url, {
          method: 'GET',
          headers: BROWSER_HEADERS,
          redirect: 'follow',
          signal: getController.signal,
        });
        clearTimeout(getTimeout);
      }
    } catch (err: any) {
      clearTimeout(timeoutId);
      if (retryCount < 1) {
        await new Promise((res) => setTimeout(res, 1500));
        return checkUrlAvailability(url, retryCount + 1);
      }
      return { isAlive: false, reason: err?.name === 'AbortError' ? 'Timeout' : 'Network/DNS Error' };
    }

    clearTimeout(timeoutId);

    if (response.status === 404 || response.status === 410) {
      return { isAlive: false, statusCode: response.status, reason: `HTTP ${response.status} (Deleted)` };
    }

    if (response.redirected) {
      const finalUrl = new URL(response.url);
      const isRoot = finalUrl.pathname === '/' || finalUrl.pathname === '';
      const originalPath = parsed.pathname;
      if (originalPath.length > 6 && isRoot) {
        return { isAlive: false, statusCode: 301, reason: 'Redirected to Root Domain' };
      }
      if (
        finalUrl.pathname.includes('/404') ||
        finalUrl.pathname.includes('/error') ||
        finalUrl.pathname.includes('/not-found')
      ) {
        return { isAlive: false, statusCode: 404, reason: 'Redirected to Error Page' };
      }
    }

    if (response.status >= 200 && response.status < 400) {
      return { isAlive: true, statusCode: response.status };
    }

    // WAF/anti-bot: 403/406/429 — do NOT prune, human users can still access
    if ([403, 406, 429].includes(response.status)) {
      return { isAlive: true, statusCode: response.status, reason: 'Protected by WAF (Preserved)' };
    }

    if (response.status >= 500 && retryCount < 1) {
      await new Promise((res) => setTimeout(res, 2000));
      return checkUrlAvailability(url, retryCount + 1);
    }

    return { isAlive: false, statusCode: response.status, reason: `HTTP ${response.status}` };
  } catch (err: any) {
    if (retryCount < 1) {
      await new Promise((res) => setTimeout(res, 1500));
      return checkUrlAvailability(url, retryCount + 1);
    }
    return { isAlive: false, reason: err?.message ?? 'Connection Refused' };
  }
}

/**
 * Worker pool to process items concurrently with bounded parallelism
 */
async function asyncPool<T, R>(
  poolLimit: number,
  items: T[],
  iteratorFn: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results: R[] = [];
  const executing: Promise<any>[] = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const p = Promise.resolve().then(() => iteratorFn(item, i));
    results.push(p as any);

    if (poolLimit <= items.length) {
      const e: Promise<any> = p.then(() => executing.splice(executing.indexOf(e), 1));
      executing.push(e);
      if (executing.length >= poolLimit) {
        await Promise.race(executing);
      }
    }
  }
  return Promise.all(results);
}

// ─── Phase 2: Content Re-Validator ────────────────────────────────────────────

const VI_DIACRITICS_RE = /[àáảãạăắặẳẵằâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i;

/**
 * Detects whether an existing article's content needs Gemini re-generation.
 * Covers: boilerplate templates, missing VI diacritics in summary_vi,
 * Vietnamese text leaking into summary_en, incomplete/short summaries.
 */
function needsContentRevalidation(article: NewsItem): boolean {
  const BOILERPLATE_PATTERNS = [
    /^tổng quan bối cảnh.*được ghi nhận/i,
    /^thảo luận kiến trúc hệ thống/i,
    /^hướng dẫn xây dựng.*middleware/i,
    /^top trending discussion with \d+ points/i,
    /^phân tích bối cảnh và sự kiện/i,
    /^điểm nhấn công nghệ đặc biệt bao gồm/i,
    /^nâng cao năng lực ứng phó/i,
    /^chủ đề thảo luận kỹ thuật phần mềm/i,
    /key architectural developments and core background regarding/i,
    /in-depth technical breakdown and implementation mechanisms introduced in/i,
    /practical engineering impact and actionable takeaways for developers building with/i,
  ];

  const viSummary = (article.summary_vi ?? []).join(' ');
  const enSummary = (article.summary_en ?? []).join(' ');

  // 1. Boilerplate template text detected in VI summary
  if (BOILERPLATE_PATTERNS.some((p) => p.test(viSummary))) return true;

  // 2. summary_vi has no Vietnamese diacritics at all (likely all-English)
  if (viSummary.length > 20 && !VI_DIACRITICS_RE.test(viSummary)) return true;

  // 3. summary_en contains Vietnamese diacritics (language contamination)
  if (enSummary.length > 20 && hasVietnameseSpecificLetters(enSummary)) return true;

  // 4. Summary arrays have fewer than 3 items
  if (!article.summary_vi || article.summary_vi.length < 3) return true;
  if (!article.summary_en || article.summary_en.length < 3) return true;

  // 5. Any individual summary point is suspiciously short (< 15 chars = truncated/junk)
  const tooShort = [...(article.summary_vi ?? []), ...(article.summary_en ?? [])].some(
    (s) => typeof s === 'string' && s.trim().length < 15
  );
  if (tooShort) return true;

  // 6. Editorial junk patterns (forum comments residue)
  if (!isEditorialCleanArticle(article.title_vi, article.summary_vi, article.contentSnippet)) return true;

  return false;
}

/**
 * Same prompt, structured output and accuracy checks as the crawler (scripts/fetch_news.ts).
 * Null means "keep the stored summary".
 */
async function regenerateSummaryWithGemini(article: NewsItem, apiKey: string): Promise<Partial<NewsItem> | null> {
  return resummarizeStoredArticle(article, apiKey);
}

// ─── Main Export ──────────────────────────────────────────────────────────────

export async function runDeadLinkAudit() {
  console.log('🔍 [Daily Auditor] Starting health check — Phase 1: Dead Links + Phase 2: Content Re-Validation');
  const startTime = Date.now();

  const db = await getNewsDatabase();
  const initialCount = db.articles.length;
  const geminiApiKey = process.env.GEMINI_API_KEY;

  console.log(`📊 Total articles in database: ${initialCount}`);

  // ── PHASE 1: Dead Link & Content Junk Pruning ───────────────────────────────
  console.log('\n📡 [Phase 1/2] Dead Link & Editorial Quality Check...');

  const deadArticles: { article: NewsItem; reason: string }[] = [];
  const aliveArticles: NewsItem[] = [];
  let completed = 0;

  await asyncPool(6, db.articles, async (article) => {
    // 1a. Editorial quality gate first (cheap, no network)
    if (!isEditorialCleanArticle(article.title_vi, article.summary_vi, article.contentSnippet)) {
      completed++;
      deadArticles.push({ article, reason: 'Forum comment junk or toxic slang' });
      process.stdout.write(`\r  [${completed}/${initialCount}] ❌ Junk: ${article.title_vi.slice(0, 45)}...`);
      return;
    }

    // 1b. HTTP URL availability check
    const result = await checkUrlAvailability(article.url);
    completed++;

    if (result.isAlive) {
      aliveArticles.push(article);
      process.stdout.write(`\r  [${completed}/${initialCount}] ✅ OK: ${article.url.slice(0, 55)}...`);
    } else {
      deadArticles.push({ article, reason: result.reason ?? 'Dead link' });
      process.stdout.write(`\r  [${completed}/${initialCount}] ❌ Dead: ${article.url.slice(0, 55)}... (${result.reason})`);
    }
  });

  console.log('\n');
  const deadCount = deadArticles.length;
  const deathRatio = deadCount / initialCount;

  console.log('📋 [Phase 1] Results:');
  console.log(`   ✅ Healthy & Accessible: ${aliveArticles.length}`);
  console.log(`   ❌ Dead / Junk Removed:  ${deadCount} (${(deathRatio * 100).toFixed(1)}%)`);

  // SAFETY CIRCUIT BREAKER: >20% dead → network issue, not real deletions
  if (deathRatio > 0.2) {
    console.error(
      `\n🚨 [CIRCUIT BREAKER] Dead ratio ${(deathRatio * 100).toFixed(1)}% exceeds 20% safety threshold. Aborting to prevent false mass deletion!`
    );
    process.exit(1);
  }

  // ── PHASE 2: Content Re-Validator (Gemini-powered) ──────────────────────────
  let revalidatedCount = 0;

  if (geminiApiKey) {
    console.log('\n🧠 [Phase 2/2] Content Re-Validation with Gemini API...');

    const staleArticles = aliveArticles.filter(needsContentRevalidation);
    console.log(`   Articles needing re-validation: ${staleArticles.length}/${aliveArticles.length}`);

    if (staleArticles.length > 0) {
      // Max 30 per run to stay within GitHub Actions 20-min timeout & free Gemini quota
      const batch = staleArticles.slice(0, 30);
      console.log(`   Processing batch of ${batch.length} articles (max 30/run)...`);

      await asyncPool(3, batch, async (article) => {
        const fixed = await regenerateSummaryWithGemini(article, geminiApiKey);
        if (fixed) {
          const idx = aliveArticles.findIndex((a) => a.id === article.id);
          if (idx !== -1) {
            aliveArticles[idx] = { ...aliveArticles[idx], ...fixed };
            revalidatedCount++;
            console.log(`  ✏️  Fixed: "${fixed.title_vi?.slice(0, 60)}..."`);
          }
        }
      });

      console.log(`\n   ✅ Re-validation complete: ${revalidatedCount}/${batch.length} articles updated.`);
    } else {
      console.log('   ✨ All articles pass content quality — no re-validation needed.');
    }
  } else {
    console.log('\n⚠️  [Phase 2] GEMINI_API_KEY not set — skipping content re-validation (dead link audit only).');
    console.log('   Set GEMINI_API_KEY in GitHub Actions secrets to enable automatic content re-validation.');
  }

  // ── Persist Changes ─────────────────────────────────────────────────────────
  const hasChanges = deadCount > 0 || revalidatedCount > 0;

  if (!hasChanges) {
    console.log('\n✨ [Daily Auditor] All articles are healthy and content is accurate. No changes needed.');
    return;
  }

  if (deadCount > 0) {
    console.log(`\n🧹 Removing ${deadCount} dead/junk article(s):`);
    for (const { article, reason } of deadArticles) {
      console.log(`   🗑️  [${article.id}] "${article.title_vi.slice(0, 60)}..." → ${reason}`);
    }
  }

  db.articles = aliveArticles;
  db.totalArticles = aliveArticles.length;
  db.lastUpdated = new Date().toISOString();
  await saveNewsDatabase(db);

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\n💾 Database updated: ${aliveArticles.length} articles remaining.`);
  console.log(`🎉 [Daily Auditor] Done in ${elapsed}s — Pruned: ${deadCount} | Re-validated: ${revalidatedCount}`);
}

if (require.main === module) {
  // Explicit exit and a hard limit, like the crawler (see run_main.ts).
  runMain(runDeadLinkAudit, 24 * 60 * 1000);
}
