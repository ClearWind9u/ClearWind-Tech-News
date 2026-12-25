'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import { NewsItem, getCategoryLabel } from '../types/news';
import { useBilingual } from './BilingualContext';
import { getCategoryVisual } from '../lib/category_visuals';
import { formatPublishedAt } from '../lib/reader_text';
import { Mascot } from './brand/Mascot';
import { Footer } from './Footer';
import { Cover } from './reader/Cover';
import { ListenControls, ListenPanel } from './reader/Listen';
import { ReaderActions } from './reader/ReaderActions';
import { ReadingProgress } from './reader/ReadingProgress';
import { StoryLinks } from './reader/StoryLinks';
import { Takeaways } from './reader/Takeaways';
import { useArticleReader } from './reader/useArticleReader';
import { focusRing, iconButton, primaryButton } from './reader/styles';
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronDown, MessageSquare, ThumbsUp } from 'lucide-react';

interface ArticleViewProps {
  article: NewsItem;
  related: NewsItem[];
  /** Neighbours by publish time. */
  newer?: NewsItem;
  older?: NewsItem;
}

/** Titles run from 14 to 137 characters; long ones step down so the summary stays in the first screen. */
const LONG_TITLE = 85;

/**
 * Body of /article/[id]. Rendered on the server in Vietnamese (the default) and switched to the
 * reader's chosen language on the client; metadata and JSON-LD stay in the server page.
 */
export const ArticleView: React.FC<ArticleViewProps> = ({ article, related, newer, older }) => {
  const { lang, t } = useBilingual();
  const reader = useArticleReader(article);
  const articleRef = useRef<HTMLElement>(null);
  const { title, summary, speech } = reader;

  const other = lang === 'vi' ? 'en' : 'vi';
  const otherTitle = other === 'vi' ? article.title_vi : article.title_en;
  const otherSummary = other === 'vi' ? article.summary_vi : article.summary_en;
  const category = getCategoryLabel(article.category, lang);
  const categoryHref = `/?category=${encodeURIComponent(article.category)}`;
  const visual = getCategoryVisual(article.category);
  const CategoryIcon = visual.icon;
  const neighbours = [
    ...(older ? [{ story: older, label: t.readerOlder }] : []),
    ...(newer ? [{ story: newer, label: t.readerNewer }] : []),
  ];

  return (
    <div className="min-h-screen bg-canvas text-body">
      <nav className="sticky top-0 z-40 border-b border-line bg-canvas">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-1 px-4 sm:px-6 lg:px-8">
          <Link href="/" aria-label={t.backHome} className={`press group mr-auto inline-flex min-h-[44px] items-center gap-2 rounded-md pr-2 ${focusRing}`}>
            <ArrowLeft className="h-4 w-4 text-muted transition-transform group-hover:-translate-x-1" aria-hidden="true" />
            <img src="/icon.svg" alt="" className="h-8 w-8" />
            <span className="font-display text-lg font-bold">ClearWind</span>
          </Link>
          <ReaderActions reader={reader} />
          <a href={article.url} target="_blank" rel="noopener noreferrer" aria-label={t.openOriginal} title={t.openOriginal} className={`${iconButton} gap-2 text-sm sm:px-3`}>
            <span className="hidden sm:inline">{t.openOriginal}</span>
            <ArrowUpRight className="h-[18px] w-[18px]" aria-hidden="true" />
          </a>
        </div>
        <ReadingProgress target={articleRef} />
      </nav>

      <main>
        <article ref={articleRef}>
          <header className={`border-b border-line ${visual.tint}`}>
            <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:items-center lg:gap-12 lg:px-8 lg:py-10">
              <div>
                <Link href={categoryHref} className={`press inline-flex min-h-[40px] items-center gap-2 rounded-pill bg-surface px-3.5 text-sm font-semibold hover:underline underline-offset-4 ${visual.tone} ${focusRing}`}>
                  <CategoryIcon className="h-4 w-4" aria-hidden="true" />
                  {category}
                </Link>
                <h1 className={`mt-4 text-balance font-display text-[1.75rem] font-extrabold leading-[1.2] sm:text-4xl sm:leading-[1.2] ${title.length > LONG_TITLE ? '' : 'lg:text-5xl lg:leading-[1.18]'}`}>
                  {title}
                </h1>
                <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted">
                  <span className="font-semibold text-body">{article.sourceName}</span>
                  <time dateTime={article.publishedAt} className="tabular-nums">
                    {formatPublishedAt(article.publishedAt, lang)}
                  </time>
                  <span>
                    {article.readTimeMinutes} {t.readTime}
                  </span>
                  {article.authorName && article.authorName !== article.sourceName && (
                    <span>
                      {t.byAuthor} {article.authorName}
                    </span>
                  )}
                  {article.upvotes > 0 && (
                    <span className="inline-flex items-center gap-3 tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                        {article.upvotes} {t.engagementPoints}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                        {article.commentsCount} {t.engagementComments}
                      </span>
                    </span>
                  )}
                </p>
              </div>
              <Cover article={article} width={1200} priority className="aspect-[2/1] w-full rounded-lg sm:aspect-[16/9] lg:aspect-[16/10]" />
            </div>
          </header>

          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-16 lg:px-8 lg:py-12">
            <div className="min-w-0">
              <section aria-labelledby="summary-main">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                  <h2 id="summary-main" className="font-display text-xl font-bold sm:text-2xl">
                    {summary.length} {t.readerKeyPoints}
                  </h2>
                  <div className="lg:hidden">
                    <ListenControls reader={reader} />
                  </div>
                </div>
                <Takeaways points={summary} activeIndex={speech.isPlaying ? speech.currentTakeawayIndex : null} />
              </section>

              <section aria-label={t.openOriginal} className="mt-10 flex items-center gap-5 border-y border-line py-6">
                <Mascot mood={speech.isPlaying ? 'listening' : 'happy'} size={56} className="shrink-0 lg:hidden" />
                <div className="flex min-w-0 flex-1 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="max-w-sm text-balance text-sm leading-relaxed text-muted">{t.readerSourceNote}</p>
                  <a href={article.url} target="_blank" rel="noopener noreferrer" className={`${primaryButton} group py-2.5 sm:shrink-0 sm:min-h-[48px] sm:px-5 sm:text-base`}>
                    {t.readFullAt} {article.sourceName}
                    <ArrowUpRight className="h-4 w-4 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                  </a>
                </div>
              </section>

              <details lang={other} className="group border-b border-line">
                <summary className={`flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold hover:text-emerald-700 dark:hover:text-emerald-400 [&::-webkit-details-marker]:hidden ${focusRing}`}>
                  <span lang={lang}>{t.otherLanguageSummary}</span>
                  <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <div className="pb-6">
                  {otherTitle && otherTitle !== title && <p className="mb-4 max-w-[44rem] font-semibold leading-snug">{otherTitle}</p>}
                  <Takeaways points={otherSummary} size="compact" />
                </div>
              </details>

              {article.tags.length > 0 && (
                <ul className="mt-6 flex flex-wrap gap-2" aria-label={t.techTags}>
                  {article.tags.map((tag) => (
                    <li key={tag}>
                      <Link href={`/?tag=${encodeURIComponent(tag)}`} className={`press inline-flex min-h-[40px] items-center rounded-pill border border-line-strong px-3.5 text-sm text-muted hover:border-emerald-600 hover:text-body ${focusRing}`}>
                        {tag}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <aside className="lg:sticky lg:top-24 lg:self-start">
              <div className="hidden lg:block">
                <ListenPanel reader={reader} />
              </div>
              {related.length > 0 && (
                <section aria-labelledby="related-title" className="lg:mt-8">
                  <h2 id="related-title" className="mb-3 font-display text-lg font-bold">
                    {t.moreInCategory} {lang === 'en' && category}
                  </h2>
                  <StoryLinks stories={related} />
                  <Link href={categoryHref} className={`group mt-2 inline-flex min-h-[44px] items-center gap-1.5 rounded-sm text-sm font-semibold text-emerald-700 hover:underline underline-offset-4 dark:text-emerald-400 ${focusRing}`}>
                    {t.seeAllInCategory} {category}
                    <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </Link>
                </section>
              )}
            </aside>
          </div>
        </article>

        {neighbours.length > 0 && (
          <nav aria-label={t.readerKeepReading} className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="mb-4 font-display text-xl font-bold sm:text-2xl">{t.readerKeepReading}</h2>
            <ul className={`grid gap-4 ${neighbours.length > 1 ? 'md:grid-cols-2' : ''}`}>
              {neighbours.map(({ story, label }) => (
                <li key={story.id}>
                  <Link href={`/article/${story.id}`} className={`lift group flex h-full items-stretch overflow-hidden rounded-lg border border-line bg-surface ${focusRing}`}>
                    <Cover article={story} width={480} className="w-28 shrink-0 sm:w-44" />
                    <span className="min-w-0 flex-1 p-4 sm:p-5">
                      <span className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                        {label}
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                      </span>
                      <span className="mt-1.5 line-clamp-3 font-semibold leading-snug sm:text-lg sm:leading-snug">
                        {(lang === 'vi' ? story.title_vi : story.title_en) || story.title_vi}
                      </span>
                      <span className="mt-2 block text-sm text-muted">{story.sourceName}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </main>
      <Footer />
    </div>
  );
};
