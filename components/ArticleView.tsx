'use client';

import React from 'react';
import Link from 'next/link';
import { NewsItem, getCategoryLabel, formatRelativeTime } from '../types/news';
import { useBilingual } from './BilingualContext';
import { optimizeThumbnailUrl } from '../lib/thumbnail';
import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react';

interface ArticleViewProps {
  article: NewsItem;
  related: NewsItem[];
}

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400';

/**
 * Body of /article/[id]. Rendered on the server in Vietnamese (the default) and switched to the
 * reader's chosen language on the client; metadata and JSON-LD stay in the server page.
 */
export const ArticleView: React.FC<ArticleViewProps> = ({ article, related }) => {
  const { lang, t } = useBilingual();
  const other = lang === 'vi' ? 'en' : 'vi';
  const title = (lang === 'vi' ? article.title_vi : article.title_en) || article.title_vi;
  const otherTitle = (other === 'vi' ? article.title_vi : article.title_en) || '';
  const summary = lang === 'vi' ? article.summary_vi : article.summary_en;
  const otherSummary = other === 'vi' ? article.summary_vi : article.summary_en;
  const category = getCategoryLabel(article.category, lang);
  const categoryHref = `/?category=${encodeURIComponent(article.category)}`;
  const publishedFull = new Date(article.publishedAt).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US', { dateStyle: 'full' });

  return (
    <div className="min-h-screen bg-canvas text-body">
      <nav className="sticky top-0 z-40 border-b border-line bg-canvas">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" aria-label={t.backHome} className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg text-sm text-muted hover:text-body ${focusRing}`}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="font-semibold text-body">ClearWind</span>
          </Link>
          <a href={article.url} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2 text-sm text-muted hover:text-body ${focusRing}`}>
            {t.openOriginal}
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </nav>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
        <p className="mb-4 flex flex-wrap items-center gap-x-2 text-sm text-muted">
          <Link href={categoryHref} className={`inline-flex min-h-[36px] items-center font-medium text-body hover:underline underline-offset-2 ${focusRing}`}>
            {category}
          </Link>
          <span aria-hidden="true">·</span>
          <span>{article.sourceName}</span>
          <span aria-hidden="true">·</span>
          <span>{article.sourceOrigin === 'vietnam' ? t.vnOrigins : t.globalOrigins}</span>
        </p>

        <h1 className="mb-5 text-2xl font-bold leading-tight sm:text-3xl">{title}</h1>

        <p className="mb-8 flex flex-wrap gap-x-3 gap-y-1 border-b border-line pb-6 text-sm text-muted">
          <time dateTime={article.publishedAt} title={publishedFull}>
            {formatRelativeTime(article.publishedAt, lang)}
          </time>
          <span>
            {article.readTimeMinutes} {t.readTime}
          </span>
          {article.upvotes > 0 && (
            <span>
              {article.upvotes} {t.engagementPoints} · {article.commentsCount} {t.engagementComments}
            </span>
          )}
          {article.authorName && article.authorName !== article.sourceName && (
            <span>
              {t.byAuthor} {article.authorName}
            </span>
          )}
        </p>

        {article.thumbnailUrl && (
          <img
            src={optimizeThumbnailUrl(article.thumbnailUrl, 1200)}
            alt=""
            referrerPolicy="no-referrer"
            className="mb-8 aspect-[16/9] w-full rounded-xl bg-subtle object-cover"
            onError={(e) => (e.currentTarget.style.display = 'none')}
          />
        )}

        <section aria-labelledby="summary-main" className="mb-8">
          <h2 id="summary-main" className="mb-3 text-sm font-semibold text-body">
            {t.summaryHeading}
          </h2>
          <ol className="list-decimal space-y-3 pl-5 text-base leading-relaxed marker:text-faint">
            {summary.map((point, i) => (
              <li key={i}>{point}</li>
            ))}
          </ol>
        </section>

        <details lang={other} className="mb-8 rounded-xl border border-line px-4 py-3">
          <summary className={`cursor-pointer text-sm font-semibold text-body ${focusRing}`}>{t.otherLanguageSummary}</summary>
          {otherTitle && otherTitle !== title && <p className="mt-3 text-sm font-medium text-body">{otherTitle}</p>}
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-muted marker:text-faint">
            {otherSummary.map((point, i) => (
              <li key={i}>{point}</li>
            ))}
          </ol>
        </details>

        {article.tags.length > 0 && (
          <ul className="mb-8 flex flex-wrap gap-2" aria-label={t.techTags}>
            {article.tags.map((tag) => (
              <li key={tag}>
                <Link
                  href={`/?tag=${encodeURIComponent(tag)}`}
                  className={`inline-flex min-h-[36px] items-center rounded-md border border-line px-2.5 text-sm text-muted hover:border-line-strong hover:text-body ${focusRing}`}
                >
                  {tag}
                </Link>
              </li>
            ))}
          </ul>
        )}

        <a
          href={article.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 font-semibold text-white hover:bg-emerald-800 ${focusRing}`}
        >
          {t.readFullAt} {article.sourceName}
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </a>

        {related.length > 0 && (
          <aside aria-labelledby="related-title" className="mt-12 border-t border-line pt-8">
            <h2 id="related-title" className="mb-4 text-sm font-semibold text-body">
              {t.moreInCategory} {category}
            </h2>
            <ul className="divide-y divide-line">
              {related.map((rel) => (
                <li key={rel.id}>
                  <Link href={`/article/${rel.id}`} className={`block py-3 hover:text-emerald-700 dark:hover:text-emerald-400 ${focusRing}`}>
                    <span className="block font-semibold leading-snug">{(lang === 'vi' ? rel.title_vi : rel.title_en) || rel.title_vi}</span>
                    <span className="mt-1 block text-sm text-muted">
                      {rel.sourceName} · {rel.readTimeMinutes} {t.readTime}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link href={categoryHref} className={`mt-4 inline-flex min-h-[40px] items-center gap-1.5 text-sm text-muted hover:text-body ${focusRing}`}>
              {t.seeAllInCategory} {category}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </aside>
        )}
      </main>
    </div>
  );
};
