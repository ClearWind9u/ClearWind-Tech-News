'use client';

import React from 'react';
import { Bookmark, Check, Link2 } from 'lucide-react';
import { useBilingual } from '../BilingualContext';
import { iconButton } from '../home/styles';
import { usePopOnIncrease } from '../usePopOnIncrease';
import type { ArticleReader } from './useArticleReader';

/** Save and copy-link buttons; labels show from lg up. */
export const ReaderActions: React.FC<{ reader: ArticleReader }> = ({ reader }) => {
  const { t } = useBilingual();
  const { isSaved, isCopied } = reader;
  const pop = usePopOnIncrease(Number(isSaved));
  const saveLabel = isSaved ? t.removeBookmark : t.saveArticle;
  return (
    <>
      <button type="button" onClick={reader.toggleSave} aria-pressed={isSaved} aria-label={saveLabel} title={`${saveLabel} (B)`} className={`${iconButton} gap-2 text-sm lg:px-3 ${isSaved ? '!text-accent' : ''}`}>
        <Bookmark className={`h-[18px] w-[18px] ${pop} ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
        <span className="hidden lg:inline">{saveLabel}</span>
      </button>
      <button type="button" onClick={reader.share} aria-label={t.readerCopyLink} title={t.readerCopyLink} className={`${iconButton} gap-2 text-sm lg:px-3 ${isCopied ? '!text-accent' : ''}`}>
        {isCopied ? <Check className="h-[18px] w-[18px]" aria-hidden="true" /> : <Link2 className="h-[18px] w-[18px]" aria-hidden="true" />}
        <span className="hidden lg:inline">{isCopied ? t.copied : t.readerCopyLink}</span>
      </button>
      <span role="status" className="sr-only">
        {isCopied ? t.copied : ''}
      </span>
    </>
  );
};
