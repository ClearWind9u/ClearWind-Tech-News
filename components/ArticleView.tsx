'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowUpRight, ChevronDown } from 'lucide-react';
import { NewsItem, getCategoryLabel } from '../types/news';
import { stepsBackToList } from '../lib/list_history';
import { formatPublishedAt } from '../lib/reader_text';
import { articleParts, listParts, navigateWithStory } from '../lib/view_transition';
import { ArticleMedia } from './ArticleMedia';
import { useBilingual } from './BilingualContext';
import { Footer } from './Footer';
import { container, focusRing, primaryButton } from './home/styles';
import { LanguageButton, ThemeButton } from './PreferenceButtons';
import { Listen } from './reader/Listen';
import { ReaderActions } from './reader/ReaderActions';
import { StoryLinks } from './reader/StoryLinks';
import { Takeaways } from './reader/Takeaways';
import { TopicTags } from './reader/TopicTags';
import { useArticleReader } from './reader/useArticleReader';
import { textLink } from './reader/styles';
import { useVisit } from './useVisit';

interface ArticleViewProps {
  article: NewsItem;
  related: NewsItem[];
  /** Neighbours by publish time. */
  newer?: NewsItem;
  older?: NewsItem;
  /** Tags of this story with enough stories to follow. */
  followable: string[];
}

/**
 * Body of /article/[id]. Rendered on the server in Vietnamese (the default) and switched to the
 * reader's chosen language on the client; metadata and JSON-LD stay in the server page.
 */
export const ArticleView: React.FC<ArticleViewProps> = ({ article, related, newer, older, followable }) => {
  const { lang, t } = useBilingual();
  const reader = useArticleReader(article);
  useVisit(null);
  const router = useRouter();
  /** Goes back in history so the list keeps its page, filters and scroll position; otherwise to "/". */
  const returnToList = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    const steps = stepsBackToList();
    navigateWithStory(
      () => (steps === null ? router.push('/') : window.history.go(steps)),
      articleParts(article.id) ?? [],
      () => listParts(article.id)
    );
  };
  const { title, summary, speech } = reader;

  const other = lang === 'vi' ? 'en' : 'vi';
  const otherTitle = other === 'vi' ? article.title_vi : article.title_en;
  const otherSummary = other === 'vi' ? article.summary_vi : article.summary_en;
  const meta = [
    formatPublishedAt(article.publishedAt, lang),
    `${article.readTimeMinutes} ${t.readTime}`,
    ...(article.authorName && article.authorName !== article.sourceName ? [`${t.byAuthor} ${article.authorName}`] : []),
    ...(article.upvotes > 0 ? [`${article.upvotes} ${t.engagementPoints}`] : []),
    ...(article.commentsCount > 0 ? [`${article.commentsCount} ${t.engagementComments}`] : []),
  ];
  const neighbours = [
    { story: older, label: t.readerOlder },
    { story: newer, label: t.readerNewer },
  ].filter((n): n is { story: NewsItem; label: string } => n.story !== undefined);

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-body">
      <header className="sticky top-0 z-40 border-b border-line bg-canvas">
        <div className={`${container} flex h-14 items-center sm:grid sm:h-16 sm:grid-cols-[1fr_auto_1fr]`}>
          <Link href="/" onNavigate={returnToList} className={`press inline-flex min-h-[44px] shrink-0 items-center gap-2 justify-self-start rounded pr-2 text-sm font-semibold ${focusRing}`}>
            <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
            {t.readerBack}
          </Link>
          <Link href="/" aria-label={t.backHome} className={`press inline-flex min-h-[44px] items-center gap-2 rounded px-2 ${focusRing}`}>
            <img src="/icon.svg" alt="" width={28} height={28} className="h-7 w-7" />
            <span className="hidden text-lg font-extrabold sm:inline">ClearWind</span>
          </Link>
          <div className="-mr-3 ml-auto flex items-center justify-self-end lg:gap-1">
            <ReaderActions reader={reader} />
            <LanguageButton />
            <ThemeButton />
          </div>
        </div>
      </header>

      <main className={`${container} flex-1 pb-16 pt-6 sm:pt-10`}>
        <div className="grid gap-12 lg:grid-cols-[minmax(0,720px)_300px] lg:justify-between">
          <article data-article={article.id} className="flex min-w-0 flex-col">
            <p>
              <Link href={`/?category=${encodeURIComponent(article.category)}`} className={`inline-flex min-h-[44px] items-center text-sm font-semibold sm:min-h-0 ${textLink}`}>
                {getCategoryLabel(article.category, lang)}
              </Link>
            </p>
            <h1 className="text-2xl font-extrabold sm:mt-2 sm:text-3xl">{title}</h1>
            <p className="mt-3 text-sm text-muted">
              <span className="font-semibold text-body">{article.sourceName}</span>
              {meta.map((part) => ` · ${part}`)}
            </p>

            <section aria-label={t.readerSummary} className="mt-6 sm:mt-8">
              <Takeaways points={summary} activeIndex={speech.currentPointIndex} />
            </section>

            <ArticleMedia src={article.thumbnailUrl} width={1200} priority className="mt-8 aspect-video w-full" />

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a href={article.url} target="_blank" rel="noopener noreferrer" title={`${t.openOriginal} (O)`} className={primaryButton}>
                {t.readFullAt} {article.sourceName}
                <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
              <Listen reader={reader} />
            </div>

            <details lang={other} className="group mt-8 border-y border-line">
              <summary className={`flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 rounded text-sm font-semibold hover:text-accent [&::-webkit-details-marker]:hidden ${focusRing}`}>
                <span lang={lang}>{t.otherLanguageSummary}</span>
                <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="pb-6 pt-2">
                {otherTitle && otherTitle !== title && <p className="mb-4 text-lg font-semibold">{otherTitle}</p>}
                <Takeaways points={otherSummary} />
              </div>
            </details>

            {article.tags.length > 0 && <TopicTags tags={article.tags} followable={followable} />}
          </article>

          {related.length > 0 && (
            <aside aria-labelledby="related-title">
              <h2 id="related-title" className="border-b border-line pb-3 text-lg font-extrabold">
                {t.readerRelated}
              </h2>
              <StoryLinks stories={related} />
            </aside>
          )}
        </div>

        {neighbours.length > 0 && (
          <nav aria-label={t.readerKeepReading} className="mt-12 grid gap-x-12 divide-y divide-line border-t border-line sm:grid-cols-2 sm:divide-y-0">
            {neighbours.map(({ story, label }) => (
              <Link key={story.id} href={`/article/${story.id}`} className={`group block py-5 ${focusRing}`}>
                <span className="block text-xs text-muted">{label}</span>
                <span className="mt-1 block text-base font-semibold group-hover:text-accent">
                  {(lang === 'vi' ? story.title_vi : story.title_en) || story.title_vi}
                </span>
              </Link>
            ))}
          </nav>
        )}
      </main>
      <Footer />
    </div>
  );
};
