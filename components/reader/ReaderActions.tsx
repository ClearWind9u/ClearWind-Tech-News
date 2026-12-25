'use client';

import React from 'react';
import { Bookmark, Check, Link2 } from 'lucide-react';
import { useBilingual } from '../BilingualContext';
import { iconButton } from './styles';
import type { ArticleReader } from './useArticleReader';

/** Save and copy-link buttons; labels show from sm up. */
export const ReaderActions: React.FC<{ reader: ArticleReader }> = ({ reader }) => {
  const { t } = useBilingual();
  const { isSaved, isCopied } = reader;
  const saveLabel = isSaved ? t.removeBookmark : t.saveArticle;
  return (
    <>
      <button type="button" onClick={reader.toggleSave} aria-pressed={isSaved} aria-label={saveLabel} title={saveLabel} className={`${iconButton} gap-2 text-sm sm:px-3 ${isSaved ? '!text-emerald-700 dark:!text-emerald-400' : ''}`}>
        <Bookmark key={String(isSaved)} className={`h-[18px] w-[18px] ${isSaved ? 'pop fill-current' : ''}`} aria-hidden="true" />
        <span className="hidden sm:inline">{saveLabel}</span>
      </button>
      <button type="button" onClick={reader.share} aria-label={t.readerCopyLink} title={t.readerCopyLink} className={`${iconButton} gap-2 text-sm sm:px-3 ${isCopied ? '!text-emerald-700 dark:!text-emerald-400' : ''}`}>
        {isCopied ? <Check className="pop h-[18px] w-[18px]" aria-hidden="true" /> : <Link2 className="h-[18px] w-[18px]" aria-hidden="true" />}
        <span className="hidden sm:inline">{isCopied ? t.copied : t.readerCopyLink}</span>
      </button>
      <span role="status" className="sr-only">
        {isCopied ? t.copied : ''}
      </span>
    </>
  );
};
