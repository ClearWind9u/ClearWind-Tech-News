'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Check, Plus } from 'lucide-react';
import { isFollowed, MAX_TOPICS, toggleTopic } from '@/lib/follows';
import { useBilingual } from '../BilingualContext';
import { iconButton } from '../home/styles';
import { textLink } from './styles';

interface TopicTagsProps {
  tags: string[];
  /** The tags with enough stories to follow. */
  followable: string[];
}

/** Tags of a story: each opens its stories, topics can also be followed. */
export const TopicTags: React.FC<TopicTagsProps> = ({ tags, followable }) => {
  const { t, follows, saveFollows } = useBilingual();
  const [isFull, setIsFull] = useState(false);
  /** A pressed button stays, so unfollowing can be undone and keyboard focus is not lost. */
  const [pressed, setPressed] = useState<string[]>([]);

  const toggle = (tag: string) => {
    const next = toggleTopic(follows, tag);
    setIsFull(next === null);
    setPressed((prev) => [...prev, tag]);
    if (next) saveFollows(next);
  };

  return (
    <div className="mt-4">
      <ul className="flex flex-wrap gap-x-3" aria-label={t.techTags}>
        {tags.map((tag) => {
          const followed = isFollowed(follows, tag);
          const label = (followed ? t.readerUnfollow : t.readerFollow).replace('{topic}', tag);
          return (
            <li key={tag} className="flex items-center">
              <Link href={`/?tag=${encodeURIComponent(tag)}`} className={`inline-flex min-h-[44px] items-center text-sm ${textLink}`}>
                {tag}
              </Link>
              {followed || followable.includes(tag) || pressed.includes(tag) ? (
                <button type="button" onClick={() => toggle(tag)} className={`${iconButton} ${followed ? '!text-accent' : ''}`} aria-label={label} title={label}>
                  {followed ? <Check className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
                </button>
              ) : (
                // Room for the button: a followed topic that lost its stories gets one after the page has loaded.
                <span className="w-11" aria-hidden="true" />
              )}
            </li>
          );
        })}
      </ul>
      <p role="alert" className="text-sm text-body empty:hidden">{isFull && t.homeFollowFull.replace('{n}', String(MAX_TOPICS))}</p>
    </div>
  );
};
