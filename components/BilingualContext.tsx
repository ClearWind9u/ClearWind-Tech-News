'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { DEFAULT_TIME_FILTER, TimeFilterOption } from '../types/news';
import {
  BOOKMARKS_STORAGE_KEY,
  BookmarkEntry,
  BookmarkSource,
  enrichBookmarkEntries,
  parseStoredBookmarks,
  toggleBookmarkEntry,
} from '../lib/bookmarks';

export type Language = 'vi' | 'en';
export type ViewMode = 'grid' | 'compact';
export type SortOption = 'latest' | 'trending' | 'forYou';

interface Translations {
  subTagline: string;
  searchPlaceholder: string;
  allCategories: string;
  allOrigins: string;
  vnOrigins: string;
  globalOrigins: string;
  bookmarks: string;
  noBookmarks: string;
  savedCount: string;
  openOriginal: string;
  bookmarkGone: string;
  confirmClearBookmarks: string;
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
  searchAllInFeed: string;
  searchFor: string;
  clearSearch: string;
  resumeAudio: string;
  sortBy: string;
  summaryHeading: string;
  errorTitle: string;
  errorBody: string;
  retry: string;
  backHome: string;
  saveArticle: string;
  language: string;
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
  share: string;
  tabLatest: string;
  tabTrending: string;
  tabForYou: string;
  tabUnread: string;
  relatedArticles: string;
  markAllRead: string;
  unreadBadge: string;
  timeHorizon: string;
  timeAll: string;
  time24h: string;
  time7d: string;
  resetFilters: string;
  filters: string;
  sourceOrigin: string;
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
  playSelectedQueue: string;
  addToQueue: string;
  removeFromQueue: string;
  multiSourceBadge: string;
  customPlaylist: string;
  filteredPlaylist: string;
  clearAudioQueue: string;
  dailyBriefingTitle: string;
  dailyBriefingSubtitle: string;
  playAll3Min: string;
  briefingCollapse: string;
  briefingExpand: string;
}

const translationsDict: Record<Language, Translations> = {
  vi: {
    subTagline: 'Tin công nghệ cho lập trình viên, tóm tắt 3 ý, song ngữ Việt – Anh.',
    searchPlaceholder: 'Tìm tin, công nghệ, nguồn…',
    allCategories: 'Tất cả',
    allOrigins: 'Tất cả nguồn',
    vnOrigins: 'Việt Nam',
    globalOrigins: 'Quốc tế',
    bookmarks: 'Đã lưu',
    noBookmarks: 'Chưa lưu bài nào. Bấm biểu tượng dấu trang trên bài viết để đọc lại sau.',
    savedCount: 'bài đã lưu',
    openOriginal: 'Mở bài gốc',
    bookmarkGone: 'Bài này không còn trong kho tin',
    confirmClearBookmarks: 'Xóa tất cả bài đã lưu? Không thể hoàn tác.',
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
    scListenFocused: 'Nghe bài đang chọn, hoặc bản tin',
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
    searchAllInFeed: 'Xem tất cả kết quả cho',
    searchFor: 'Kết quả cho',
    clearSearch: 'Bỏ tìm kiếm',
    resumeAudio: 'Nghe tiếp',
    sortBy: 'Sắp xếp',
    summaryHeading: 'Tóm tắt',
    errorTitle: 'Đã có lỗi xảy ra',
    errorBody: 'Trang không tải được. Thử lại, hoặc quay về trang chủ.',
    retry: 'Thử lại',
    backHome: 'Về trang chủ',
    saveArticle: 'Lưu bài',
    language: 'Ngôn ngữ',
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
    share: 'Chia sẻ',
    tabLatest: 'Mới nhất',
    tabTrending: 'Nổi bật',
    tabForYou: 'Dành cho bạn',
    tabUnread: 'Chỉ bài chưa đọc',
    relatedArticles: 'Có thể bạn quan tâm',
    markAllRead: 'Đánh dấu tất cả đã đọc',
    unreadBadge: 'Mới',
    timeHorizon: 'Thời gian đăng',
    timeAll: 'Mọi thời gian',
    time24h: '24 giờ qua',
    time7d: '7 ngày qua',
    resetFilters: 'Đặt lại bộ lọc',
    filters: 'Bộ lọc',
    sourceOrigin: 'Nguồn tin',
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
    playSelectedQueue: 'Nghe các bài đã chọn',
    addToQueue: 'Thêm vào danh sách nghe',
    removeFromQueue: 'Bỏ khỏi danh sách nghe',
    multiSourceBadge: 'nguồn cùng đưa tin',
    customPlaylist: 'Danh sách nghe của bạn',
    filteredPlaylist: 'Danh sách hiện tại',
    clearAudioQueue: 'Xóa danh sách nghe',
    dailyBriefingTitle: 'Tin nổi bật gần đây',
    dailyBriefingSubtitle: '3 tin, mỗi tin một chuyên mục',
    playAll3Min: 'Nghe cả 3 tin',
    briefingCollapse: 'Thu gọn',
    briefingExpand: 'Mở rộng',
  },
  en: {
    subTagline: 'Tech news for developers, summarized in 3 points, in Vietnamese and English.',
    searchPlaceholder: 'Search news, tech, sources…',
    allCategories: 'All',
    allOrigins: 'All sources',
    vnOrigins: 'Vietnam',
    globalOrigins: 'Global',
    bookmarks: 'Saved',
    noBookmarks: 'Nothing saved yet. Use the bookmark icon on an article to read it later.',
    savedCount: 'saved',
    openOriginal: 'Open original',
    bookmarkGone: 'No longer in the news feed',
    confirmClearBookmarks: 'Remove all saved articles? This cannot be undone.',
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
    scListenFocused: 'Listen to the selected story, or the briefing',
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
    searchAllInFeed: 'See all results for',
    searchFor: 'Results for',
    clearSearch: 'Clear search',
    resumeAudio: 'Resume',
    sortBy: 'Sort by',
    summaryHeading: 'Summary',
    errorTitle: 'Something went wrong',
    errorBody: 'This page failed to load. Try again or go back home.',
    retry: 'Try again',
    backHome: 'Back to home',
    saveArticle: 'Save',
    language: 'Language',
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
    share: 'Share',
    tabLatest: 'Latest',
    tabTrending: 'Trending',
    tabForYou: 'For you',
    tabUnread: 'Unread only',
    relatedArticles: 'You might also like',
    markAllRead: 'Mark all as read',
    unreadBadge: 'New',
    timeHorizon: 'Published',
    timeAll: 'Any time',
    time24h: 'Last 24 hours',
    time7d: 'Last 7 days',
    resetFilters: 'Reset filters',
    filters: 'Filters',
    sourceOrigin: 'Source',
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
    playSelectedQueue: 'Play selected queue',
    addToQueue: 'Add to audio queue',
    removeFromQueue: 'Remove from queue',
    multiSourceBadge: 'sources covering this',
    customPlaylist: 'Your queue',
    filteredPlaylist: 'Current list',
    clearAudioQueue: 'Clear audio queue',
    dailyBriefingTitle: 'Top stories right now',
    dailyBriefingSubtitle: '3 stories, one per category',
    playAll3Min: 'Play all 3',
    briefingCollapse: 'Collapse',
    briefingExpand: 'Expand',
  },
};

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
  sortOption: SortOption;
  setSortOption: (sort: SortOption) => void;
  timeFilter: TimeFilterOption;
  setTimeFilter: (time: TimeFilterOption) => void;
  upvotes: Record<string, boolean>;
  toggleUpvote: (id: string) => void;
  isUpvoted: (id: string) => boolean;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  isDark: boolean;
  toggleTheme: () => void;
  selectedTag: string | null;
  setSelectedTag: (tag: string | null) => void;
}

const BilingualContext = createContext<BilingualContextType | undefined>(undefined);

export function BilingualProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>('vi');
  const [bookmarkEntries, setBookmarkEntries] = useState<BookmarkEntry[]>([]);
  const bookmarks = useMemo(() => bookmarkEntries.map((entry) => entry.id), [bookmarkEntries]);
  const [readArticles, setReadArticles] = useState<string[]>([]);
  const [sortOption, setSortOption] = useState<SortOption>('latest');
  const [timeFilter, setTimeFilterState] = useState<TimeFilterOption>(DEFAULT_TIME_FILTER);
  const [upvotes, setUpvotes] = useState<Record<string, boolean>>({});
  const [viewMode, setViewModeState] = useState<ViewMode>('grid');
  const [isDark, setIsDark] = useState<boolean>(true);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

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

    const savedUpvotes = localStorage.getItem('tech_news_upvotes');
    if (savedUpvotes) {
      try {
        const parsed = JSON.parse(savedUpvotes);
        if (parsed && typeof parsed === 'object') setUpvotes(parsed);
      } catch (e) {}
    }

    const savedView = localStorage.getItem('tech_news_view') as ViewMode;
    if (savedView === 'grid' || savedView === 'compact') setViewModeState(savedView);

    // The class was already applied before first paint by THEME_INIT_SCRIPT in app/layout.tsx.
    setIsDark(document.documentElement.classList.contains('dark'));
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

  const setTimeFilter = useCallback((newTime: TimeFilterOption) => {
    setTimeFilterState(newTime);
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

  const toggleUpvote = useCallback((id: string) => {
    setUpvotes((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      localStorage.setItem('tech_news_upvotes', JSON.stringify(next));
      return next;
    });
  }, []);

  const isUpvoted = useCallback((id: string) => !!upvotes[id], [upvotes]);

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
        sortOption,
        setSortOption,
        timeFilter,
        setTimeFilter,
        upvotes,
        toggleUpvote,
        isUpvoted,
        viewMode,
        setViewMode,
        isDark,
        toggleTheme,
        selectedTag,
        setSelectedTag,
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
