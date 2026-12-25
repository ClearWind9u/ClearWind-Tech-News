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

import { homeStrings } from '../lib/i18n/home';
import { searchStrings } from '../lib/i18n/search';
import { readerStrings } from '../lib/i18n/reader';
import { brandStrings } from '../lib/i18n/brand';

export type Language = 'vi' | 'en';
export type ViewMode = 'grid' | 'compact';

interface CoreTranslations {
  subTagline: string;
  searchPlaceholder: string;
  allCategories: string;
  vnOrigins: string;
  globalOrigins: string;
  bookmarks: string;
  savedCount: string;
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
  moreInCategory: string;
  seeAllInCategory: string;
  readArticle: string;
  shortcutsFeed: string;
  shortcutsReader: string;
  shortcutsApp: string;
  scMoveFocus: string;
  scOpen: string;
  scListenFocused: string;
  scSaveFocused: string;
  scOpenOriginal: string;
  scPage: string;
  scNextPrevArticle: string;
  scListen: string;
  scSave: string;
  scCloseReader: string;
  scSearch: string;
  scBriefing: string;
  scView: string;
  scLang: string;
  scTheme: string;
  scHelp: string;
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
  gridView: string;
  compactView: string;
  shortcuts: string;
  tabLatest: string;
  tabTrending: string;
  tabForYou: string;
  relatedArticles: string;
  markAllRead: string;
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
  morningBriefing: string;
  playBriefing: string;
  prevStory: string;
  nextStory: string;
  storyCounter: string;
  closeBriefing: string;
  expandPlaylist: string;
  playFilteredList: string;
  addToQueue: string;
  removeFromQueue: string;
  multiSourceBadge: string;
  customPlaylist: string;
  filteredPlaylist: string;
  clearAudioQueue: string;
  dailyBriefingTitle: string;
  briefingCollapse: string;
}

const coreStrings: Record<Language, CoreTranslations> = {
  vi: {
    subTagline: 'Tin công nghệ cho lập trình viên, tóm tắt 3 ý, song ngữ Việt – Anh.',
    searchPlaceholder: 'Tìm tin, công nghệ, nguồn…',
    allCategories: 'Tất cả',
    vnOrigins: 'Việt Nam',
    globalOrigins: 'Quốc tế',
    bookmarks: 'Đã lưu',
    savedCount: 'bài đã lưu',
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
    moreInCategory: 'Cùng chuyên mục',
    seeAllInCategory: 'Xem tất cả bài',
    readArticle: 'Đọc bài này',
    shortcutsFeed: 'Danh sách tin',
    shortcutsReader: 'Khi đang đọc bài',
    shortcutsApp: 'Chung',
    scMoveFocus: 'Chọn bài tiếp / trước',
    scOpen: 'Mở bài đang chọn',
    scListenFocused: 'Nghe bài đang chọn',
    scSaveFocused: 'Lưu bài đang chọn, hoặc mở danh sách đã lưu',
    scOpenOriginal: 'Mở bài gốc ở tab mới',
    scPage: 'Trang trước / trang sau',
    scNextPrevArticle: 'Bài sau / bài trước',
    scListen: 'Nghe / tạm dừng tóm tắt',
    scSave: 'Lưu / bỏ lưu bài',
    scCloseReader: 'Đóng cửa sổ đọc',
    scSearch: 'Tìm kiếm',
    scBriefing: 'Bật / tắt bản tin',
    scView: 'Đổi dạng lưới / danh sách',
    scLang: 'Đổi ngôn ngữ',
    scTheme: 'Đổi giao diện sáng / tối',
    scHelp: 'Mở bảng phím tắt này',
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
    gridView: 'Lưới',
    compactView: 'Danh sách',
    shortcuts: 'Phím tắt',
    tabLatest: 'Mới nhất',
    tabTrending: 'Nổi bật',
    tabForYou: 'Dành cho bạn',
    relatedArticles: 'Có thể bạn quan tâm',
    markAllRead: 'Đánh dấu tất cả đã đọc',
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
    morningBriefing: 'Nghe tin nổi bật',
    playBriefing: 'Phát',
    prevStory: 'Bài trước',
    nextStory: 'Bài tiếp',
    storyCounter: 'Bài',
    closeBriefing: 'Đóng trình phát',
    expandPlaylist: 'Mở rộng danh sách phát',
    playFilteredList: 'Nghe danh sách này',
    addToQueue: 'Thêm vào danh sách nghe',
    removeFromQueue: 'Bỏ khỏi danh sách nghe',
    multiSourceBadge: 'nguồn cùng đưa tin',
    customPlaylist: 'Danh sách nghe của bạn',
    filteredPlaylist: 'Danh sách hiện tại',
    clearAudioQueue: 'Xóa danh sách nghe',
    dailyBriefingTitle: 'Tin nổi bật gần đây',
    briefingCollapse: 'Thu gọn',
  },
  en: {
    subTagline: 'Tech news for developers, summarized in 3 points, in Vietnamese and English.',
    searchPlaceholder: 'Search news, tech, sources…',
    allCategories: 'All',
    vnOrigins: 'Vietnam',
    globalOrigins: 'Global',
    bookmarks: 'Saved',
    savedCount: 'saved',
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
    moreInCategory: 'More in',
    seeAllInCategory: 'See all in',
    readArticle: 'Read this story',
    shortcutsFeed: 'Feed',
    shortcutsReader: 'While reading',
    shortcutsApp: 'General',
    scMoveFocus: 'Move to next / previous story',
    scOpen: 'Open the selected story',
    scListenFocused: 'Listen to the selected story',
    scSaveFocused: 'Save the selected story, or open saved',
    scOpenOriginal: 'Open the original in a new tab',
    scPage: 'Previous / next page',
    scNextPrevArticle: 'Next / previous story',
    scListen: 'Listen / pause the summary',
    scSave: 'Save / unsave',
    scCloseReader: 'Close the reader',
    scSearch: 'Search',
    scBriefing: 'Play / stop the briefing',
    scView: 'Switch grid / list',
    scLang: 'Switch language',
    scTheme: 'Switch light / dark',
    scHelp: 'Show this list',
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
    gridView: 'Grid',
    compactView: 'Compact',
    shortcuts: 'Shortcuts',
    tabLatest: 'Latest',
    tabTrending: 'Trending',
    tabForYou: 'For you',
    relatedArticles: 'You might also like',
    markAllRead: 'Mark all as read',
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
    morningBriefing: 'Listen to top stories',
    playBriefing: 'Play',
    prevStory: 'Previous',
    nextStory: 'Next',
    storyCounter: 'Story',
    closeBriefing: 'Close player',
    expandPlaylist: 'Show playlist',
    playFilteredList: 'Listen to this list',
    addToQueue: 'Add to audio queue',
    removeFromQueue: 'Remove from queue',
    multiSourceBadge: 'sources covering this',
    customPlaylist: 'Your queue',
    filteredPlaylist: 'Current list',
    clearAudioQueue: 'Clear audio queue',
    dailyBriefingTitle: 'Top stories right now',
    briefingCollapse: 'Collapse',
  },
};

/** Area dictionaries live in lib/i18n/*; every area is merged into one flat `t`. */
const stringsFor = (lang: Language) => ({
  ...coreStrings[lang],
  ...homeStrings[lang],
  ...searchStrings[lang],
  ...readerStrings[lang],
  ...brandStrings[lang],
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
  markAllAsRead: (allIds: string[]) => void;
  isRead: (id: string) => boolean;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  isDark: boolean;
  toggleTheme: () => void;
  /** Reader's own switch for ambient motion; the OS reduced-motion setting always wins in CSS. */
  isMotionOn: boolean;
  toggleMotion: () => void;
}

const BilingualContext = createContext<BilingualContextType | undefined>(undefined);

export function BilingualProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>('vi');
  const [bookmarkEntries, setBookmarkEntries] = useState<BookmarkEntry[]>([]);
  const bookmarks = useMemo(() => bookmarkEntries.map((entry) => entry.id), [bookmarkEntries]);
  const [readArticles, setReadArticles] = useState<string[]>([]);
  const [viewMode, setViewModeState] = useState<ViewMode>('grid');
  const [isDark, setIsDark] = useState<boolean>(true);
  const [isMotionOn, setIsMotionOn] = useState(true);

  useEffect(() => {
    const savedLang = localStorage.getItem('tech_news_lang') as Language;
    if (savedLang === 'vi' || savedLang === 'en') setLangState(savedLang);

    setBookmarkEntries(parseStoredBookmarks(localStorage.getItem(BOOKMARKS_STORAGE_KEY)));

    const savedReads = localStorage.getItem('tech_news_read_articles');
    if (savedReads) {
      try {
        const parsed = JSON.parse(savedReads);
        if (Array.isArray(parsed)) setReadArticles(parsed);
      } catch (e) {}
    }

    const savedView = localStorage.getItem('tech_news_view') as ViewMode;
    if (savedView === 'grid' || savedView === 'compact') setViewModeState(savedView);

    // The class was already applied before first paint by THEME_INIT_SCRIPT in app/layout.tsx.
    setIsDark(document.documentElement.classList.contains('dark'));
    setIsMotionOn(document.documentElement.dataset.motion !== 'off');
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((newLang: Language) => {
    setLangState(newLang);
    localStorage.setItem('tech_news_lang', newLang);
  }, []);

  const setViewMode = useCallback((mode: ViewMode) => {
    setViewModeState(mode);
    localStorage.setItem('tech_news_view', mode);
  }, []);

  const toggleBookmark = useCallback((article: BookmarkSource) => {
    setBookmarkEntries((prev) => {
      const next = toggleBookmarkEntry(prev, article);
      localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const backfillBookmarks = useCallback((articles: readonly BookmarkSource[]) => {
    setBookmarkEntries((prev) => {
      const next = enrichBookmarkEntries(prev, articles);
      if (next !== prev) localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const clearBookmarks = useCallback(() => {
    setBookmarkEntries([]);
    localStorage.removeItem(BOOKMARKS_STORAGE_KEY);
  }, []);

  const isBookmarked = useCallback((id: string) => bookmarks.includes(id), [bookmarks]);

  const markAsRead = useCallback((id: string) => {
    setReadArticles((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      localStorage.setItem('tech_news_read_articles', JSON.stringify(next));
      return next;
    });
  }, []);

  const markAllAsRead = useCallback((allIds: string[]) => {
    setReadArticles(allIds);
    localStorage.setItem('tech_news_read_articles', JSON.stringify(allIds));
  }, []);

  const isRead = useCallback((id: string) => readArticles.includes(id), [readArticles]);

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('dark');
        document.documentElement.classList.remove('light');
        localStorage.setItem('tech_news_theme', 'dark');
      } else {
        document.documentElement.classList.add('light');
        document.documentElement.classList.remove('dark');
        localStorage.setItem('tech_news_theme', 'light');
      }
      return next;
    });
  }, []);

  const toggleMotion = useCallback(() => {
    setIsMotionOn((prev) => {
      const next = !prev;
      if (next) delete document.documentElement.dataset.motion;
      else document.documentElement.dataset.motion = 'off';
      localStorage.setItem('clearwind_motion', next ? 'on' : 'off');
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
        markAllAsRead,
        isRead,
        viewMode,
        setViewMode,
        isDark,
        toggleTheme,
        isMotionOn,
        toggleMotion,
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
