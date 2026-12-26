'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  BOOKMARKS_STORAGE_KEY,
  BookmarkEntry,
  BookmarkSource,
  enrichBookmarkEntries,
  parseStoredBookmarks,
  toggleBookmarkEntry,
} from '../lib/bookmarks';

import { EMPTY_FOLLOWS, FOLLOWS_STORAGE_KEY, parseFollows, type Follows } from '../lib/follows';
import { readStored, writeStored } from '../lib/safe_storage';
import { homeStrings } from '../lib/i18n/home';
import { searchStrings } from '../lib/i18n/search';
import { readerStrings } from '../lib/i18n/reader';

export type Language = 'vi' | 'en';

interface CoreTranslations {
  subTagline: string;
  searchPlaceholder: string;
  allCategories: string;
  vnOrigins: string;
  globalOrigins: string;
  bookmarks: string;
  openOriginal: string;
  bookmarkGone: string;
  removeBookmark: string;
  close: string;
  articleCountOne: string;
  searchResultOne: string;
  engagementPoints: string;
  engagementComments: string;
  byAuthor: string;
  otherLanguageSummary: string;
  readFullAt: string;
  searchResults: string;
  clearSearch: string;
  resumeAudio: string;
  sortBy: string;
  errorTitle: string;
  errorBody: string;
  retry: string;
  backHome: string;
  saveArticle: string;
  categoryLabel: string;
  listenSummary: string;
  noResultsHint: string;
  pagination: string;
  prevPage: string;
  nextPage: string;
  noResults: string;
  readTime: string;
  copied: string;
  themeToggle: string;
  clearAll: string;
  tabLatest: string;
  tabTrending: string;
  timeHorizon: string;
  timeAll: string;
  time24h: string;
  time7d: string;
  resetFilters: string;
  filters: string;
  techTags: string;
  articlesCount: string;
  stopAudio: string;
  pauseAudio: string;
  audioSpeed: string;
}

const coreStrings: Record<Language, CoreTranslations> = {
  vi: {
    subTagline: 'Tin công nghệ cho lập trình viên, tóm tắt 3 ý, song ngữ Việt – Anh.',
    searchPlaceholder: 'Tìm tin, công nghệ, nguồn…',
    allCategories: 'Tất cả',
    vnOrigins: 'Việt Nam',
    globalOrigins: 'Quốc tế',
    bookmarks: 'Đã lưu',
    openOriginal: 'Mở bài gốc',
    bookmarkGone: 'Bài này không còn trong kho tin',
    removeBookmark: 'Bỏ lưu',
    close: 'Đóng',
    articleCountOne: 'bài',
    searchResultOne: 'kết quả',
    engagementPoints: 'điểm',
    engagementComments: 'bình luận',
    byAuthor: 'Tác giả',
    otherLanguageSummary: 'Tóm tắt tiếng Anh',
    readFullAt: 'Đọc bài đầy đủ tại',
    searchResults: 'kết quả',
    clearSearch: 'Bỏ tìm kiếm',
    resumeAudio: 'Nghe tiếp',
    sortBy: 'Sắp xếp',
    errorTitle: 'Đã có lỗi xảy ra',
    errorBody: 'Trang không tải được. Thử lại, hoặc quay về trang chủ.',
    retry: 'Thử lại',
    backHome: 'Về trang chủ',
    saveArticle: 'Lưu bài',
    categoryLabel: 'Chuyên mục',
    listenSummary: 'Nghe tóm tắt',
    noResultsHint: 'Thử từ khóa khác, mở rộng khoảng thời gian hoặc chọn chuyên mục khác.',
    pagination: 'Phân trang',
    prevPage: 'Trước',
    nextPage: 'Sau',
    noResults: 'Không tìm thấy bài viết phù hợp.',
    readTime: 'phút đọc',
    copied: 'Đã sao chép',
    themeToggle: 'Đổi giao diện sáng/tối',
    clearAll: 'Xóa tất cả',
    tabLatest: 'Mới nhất',
    tabTrending: 'Nổi bật',
    timeHorizon: 'Thời gian đăng',
    timeAll: 'Mọi thời gian',
    time24h: '24 giờ qua',
    time7d: '7 ngày qua',
    resetFilters: 'Đặt lại bộ lọc',
    filters: 'Bộ lọc',
    techTags: 'Chủ đề',
    articlesCount: 'bài',
    stopAudio: 'Dừng đọc',
    pauseAudio: 'Tạm dừng',
    audioSpeed: 'Tốc độ',
  },
  en: {
    subTagline: 'Tech news for developers, summarized in 3 points, in Vietnamese and English.',
    searchPlaceholder: 'Search news, tech, sources…',
    allCategories: 'All',
    vnOrigins: 'Vietnam',
    globalOrigins: 'Global',
    bookmarks: 'Saved',
    openOriginal: 'Open original',
    bookmarkGone: 'No longer in the news feed',
    removeBookmark: 'Unsave',
    close: 'Close',
    articleCountOne: 'article',
    searchResultOne: 'result',
    engagementPoints: 'points',
    engagementComments: 'comments',
    byAuthor: 'By',
    otherLanguageSummary: 'Vietnamese summary',
    readFullAt: 'Read the full story at',
    searchResults: 'results',
    clearSearch: 'Clear search',
    resumeAudio: 'Resume',
    sortBy: 'Sort by',
    errorTitle: 'Something went wrong',
    errorBody: 'This page failed to load. Try again or go back home.',
    retry: 'Try again',
    backHome: 'Back to home',
    saveArticle: 'Save',
    categoryLabel: 'Categories',
    listenSummary: 'Listen to summary',
    noResultsHint: 'Try other keywords, a wider time range or another category.',
    pagination: 'Pagination',
    prevPage: 'Prev',
    nextPage: 'Next',
    noResults: 'No articles found.',
    readTime: 'min read',
    copied: 'Copied',
    themeToggle: 'Toggle light/dark theme',
    clearAll: 'Clear all',
    tabLatest: 'Latest',
    tabTrending: 'Trending',
    timeHorizon: 'Published',
    timeAll: 'Any time',
    time24h: 'Last 24 hours',
    time7d: 'Last 7 days',
    resetFilters: 'Reset filters',
    filters: 'Filters',
    techTags: 'Topics',
    articlesCount: 'articles',
    stopAudio: 'Stop',
    pauseAudio: 'Pause',
    audioSpeed: 'Speed',
  },
};

/** Area dictionaries live in lib/i18n/*; every area is merged into one flat `t`. */
const stringsFor = (lang: Language) => ({
  ...coreStrings[lang],
  ...homeStrings[lang],
  ...searchStrings[lang],
  ...readerStrings[lang],
});
type Translations = ReturnType<typeof stringsFor>;
const translationsDict: Record<Language, Translations> = { vi: stringsFor('vi'), en: stringsFor('en') };

interface BilingualContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  t: Translations;
  /** Saved article ids, in save order. */
  bookmarks: string[];
  /** Saved articles with their own snapshot (survive the article leaving news.json). */
  bookmarkEntries: BookmarkEntry[];
  toggleBookmark: (article: BookmarkSource) => void;
  /** Persists snapshots for legacy id-only bookmarks whose article is currently loaded. */
  backfillBookmarks: (articles: readonly BookmarkSource[]) => void;
  isBookmarked: (id: string) => boolean;
  clearBookmarks: () => void;
  readArticles: string[];
  markAsRead: (id: string) => void;
  isRead: (id: string) => boolean;
  /** Followed topics and muted sources. */
  follows: Follows;
  saveFollows: (follows: Follows) => void;
  /** False on the server and in the first render: nothing personal is known yet. */
  isRestored: boolean;
  isDark: boolean;
  toggleTheme: () => void;
}

const BilingualContext = createContext<BilingualContextType | undefined>(undefined);

export function BilingualProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>('vi');
  const [bookmarkEntries, setBookmarkEntries] = useState<BookmarkEntry[]>([]);
  const bookmarks = useMemo(() => bookmarkEntries.map((entry) => entry.id), [bookmarkEntries]);
  const [readArticles, setReadArticles] = useState<string[]>([]);
  const [follows, setFollows] = useState<Follows>(EMPTY_FOLLOWS);
  const [isRestored, setIsRestored] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(true);

  useEffect(() => {
    const savedLang = readStored('tech_news_lang') as Language;
    if (savedLang === 'vi' || savedLang === 'en') setLangState(savedLang);

    setBookmarkEntries(parseStoredBookmarks(readStored(BOOKMARKS_STORAGE_KEY)));

    const savedReads = readStored('tech_news_read_articles');
    if (savedReads) {
      try {
        const parsed = JSON.parse(savedReads);
        if (Array.isArray(parsed)) setReadArticles(parsed);
      } catch (e) {}
    }

    setFollows(parseFollows(readStored(FOLLOWS_STORAGE_KEY)));
    setIsRestored(true);

    // The class was already applied before first paint by THEME_INIT_SCRIPT in app/layout.tsx.
    setIsDark(document.documentElement.classList.contains('dark'));
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // Articles are often opened in a new tab: a topic followed there must not be lost when this tab saves next.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === FOLLOWS_STORAGE_KEY) setFollows(parseFollows(e.newValue));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const saveFollows = useCallback((next: Follows) => {
    setFollows(next);
    writeStored(FOLLOWS_STORAGE_KEY, JSON.stringify(next));
  }, []);

  const setLang = useCallback((newLang: Language) => {
    setLangState(newLang);
    writeStored('tech_news_lang', newLang);
  }, []);

  const toggleBookmark = useCallback((article: BookmarkSource) => {
    setBookmarkEntries((prev) => {
      const next = toggleBookmarkEntry(prev, article);
      writeStored(BOOKMARKS_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const backfillBookmarks = useCallback((articles: readonly BookmarkSource[]) => {
    setBookmarkEntries((prev) => {
      const next = enrichBookmarkEntries(prev, articles);
      if (next !== prev) writeStored(BOOKMARKS_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const clearBookmarks = useCallback(() => {
    setBookmarkEntries([]);
    writeStored(BOOKMARKS_STORAGE_KEY, '[]');
  }, []);

  const isBookmarked = useCallback((id: string) => bookmarks.includes(id), [bookmarks]);

  const markAsRead = useCallback((id: string) => {
    setReadArticles((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      writeStored('tech_news_read_articles', JSON.stringify(next));
      return next;
    });
  }, []);

  const isRead = useCallback((id: string) => readArticles.includes(id), [readArticles]);

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('dark');
        document.documentElement.classList.remove('light');
        writeStored('tech_news_theme', 'dark');
      } else {
        document.documentElement.classList.add('light');
        document.documentElement.classList.remove('dark');
        writeStored('tech_news_theme', 'light');
      }
      return next;
    });
  }, []);

  return (
    <BilingualContext.Provider
      value={{
        lang,
        setLang,
        t: translationsDict[lang],
        bookmarks,
        bookmarkEntries,
        toggleBookmark,
        backfillBookmarks,
        isBookmarked,
        clearBookmarks,
        readArticles,
        markAsRead,
        isRead,
        follows,
        saveFollows,
        isRestored,
        isDark,
        toggleTheme,
      }}
    >
      {children}
    </BilingualContext.Provider>
  );
}

export function useBilingual() {
  const context = useContext(BilingualContext);
  if (!context) {
    throw new Error('useBilingual must be used within a BilingualProvider');
  }
  return context;
}
