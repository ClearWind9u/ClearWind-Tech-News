'use client';

import React from 'react';
import Link from 'next/link';
import type { NewsItem } from '@/types/news';
import { storyTime, type Clock } from '@/lib/feed_days';
import type { MultiSourceInfo } from '@/lib/trend_clustering';
import { ArticleMedia } from '../ArticleMedia';
import { useBilingual } from '../BilingualContext';
import { StoryMeta } from './StoryMeta';
import { focusRing, storyLink } from './styles';
import { useStory } from './useStory';

interface StoryProps {
  article: NewsItem;
  clock: Clock;
  coverage?: MultiSourceInfo;
}

const MAX_OTHER_REPORTS = 2;

const OtherReport: React.FC<{ article: NewsItem }> = ({ article }) => {
  const { title, linkProps } = useStory(article);
  return (
    <li className="flex items-center gap-2">
      <span className="shrink-0 text-muted">{article.sourceName}</span>
      <Link {...linkProps} className={`relative z-10 truncate rounded font-semibold max-sm:py-[13px] hover:text-accent ${focusRing}`}>
        {title}
      </Link>
    </li>
  );
};

const LeadStory: React.FC<StoryProps & { otherReports: NewsItem[] }> = ({ article, clock, coverage, otherReports }) => {
  const { t } = useBilingual();
  const { title, lead, read, linkProps } = useStory(article);
  return (
    <article className="relative scroll-mt-28">
      <ArticleMedia src={article.thumbnailUrl} width={1280} priority className="mb-3 aspect-video w-full" />
      <h3 className="text-pretty text-2xl font-extrabold text-body lg:text-3xl">
        {/* Larger letters have lower dots: the underline moves down with them. */}
        <Link {...linkProps} className={`${storyLink} !pb-[3px]`}>
          {title}
        </Link>
      </h3>
      <p className="mt-2 line-clamp-2 text-base text-muted">{lead}</p>
      <div className="mt-2">
        <StoryMeta article={article} read={read} time={storyTime(article.publishedAt, clock)} coverage={coverage} />
      </div>
      {otherReports.length > 0 && (
        <div className="mt-2 flex items-baseline gap-3 text-xs max-sm:-mb-3 max-sm:mt-0">
          <h4 className="shrink-0 text-muted">{t.homeAlsoCovered}</h4>
          <ul className="min-w-0">
            {otherReports.map((report) => (
              <OtherReport key={report.id} article={report} />
            ))}
          </ul>
        </div>
      )}
    </article>
  );
};

const SecondStory: React.FC<StoryProps> = ({ article, clock, coverage }) => {
  const { title, read, linkProps } = useStory(article);
  return (
    <article className="relative flex scroll-mt-28 gap-4">
      <div className="min-w-0 flex-1">
        <h3 className={`line-clamp-3 text-pretty text-base font-semibold ${read ? 'text-muted' : 'text-body'}`}>
          <Link {...linkProps} className={storyLink}>
            {title}
          </Link>
        </h3>
        <div className="mt-1.5">
          <StoryMeta article={article} read={read} time={storyTime(article.publishedAt, clock)} coverage={coverage} />
        </div>
      </div>
      <ArticleMedia src={article.thumbnailUrl} width={320} priority className="aspect-video w-24 self-start sm:w-40 lg:w-28" />
    </article>
  );
};

interface TopStoriesProps {
  /** Most important first. */
  stories: NewsItem[];
  /** Everything on the page, to find the other reports of the lead. */
  articles: NewsItem[];
  convergence: Map<string, MultiSourceInfo>;
  clock: Clock;
}

/** Front page opener: the lead on the left, the others on the right; one column on small screens. */
export const TopStories: React.FC<TopStoriesProps> = ({ stories, articles, convergence, clock }) => {
  const { t } = useBilingual();
  const [lead, ...others] = stories;
  if (!lead) return null;

  const leadCoverage = convergence.get(lead.id);
  const otherReports = articles
    .filter((a) => a.id !== lead.id && a.sourceName !== lead.sourceName && leadCoverage?.articleIds.includes(a.id))
    .slice(0, MAX_OTHER_REPORTS);

  return (
    <section aria-labelledby="top-title" className="grid grid-cols-[minmax(0,1fr)] gap-x-10 pt-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <h2 id="top-title" className="sr-only">{t.homeTopStories}</h2>
      <LeadStory article={lead} clock={clock} coverage={leadCoverage} otherReports={otherReports} />
      <ul className="divide-y divide-line max-lg:mt-4 max-lg:border-t max-lg:border-line">
        {others.map((article) => (
          <li key={article.id} className="py-3 lg:first:pt-0 lg:last:pb-0">
            <SecondStory article={article} clock={clock} coverage={convergence.get(article.id)} />
          </li>
        ))}
      </ul>
    </section>
  );
};
