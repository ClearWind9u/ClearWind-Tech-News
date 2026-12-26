/** UI strings of the home area. Both languages must have the same keys (checked by the type below). */
const vi = {
  homeSwitchLang: 'Switch to English',
  homeTopStories: 'Tin chính',
  homeAlsoCovered: 'Cùng đưa tin',
  homeSources: '{n} nguồn',
  homeFeed: 'Danh sách tin',
  homeToday: 'Hôm nay',
  homeYesterday: 'Hôm qua',
  homeSortRelevance: 'Khớp nhất',
  homeSortDiscussed: 'Bàn luận nhiều',
  homeFeedFiltered: 'Kết quả lọc',
  homeComments: '{n} bình luận',
  homeRead: 'Đã đọc',
  homePage: 'Trang',
  homeLoadingStories: 'Đang tải tin…',
  homeLoadFailed: 'Chưa tải được tin. Kiểm tra kết nối mạng rồi thử lại.',
};

const en: Record<keyof typeof vi, string> = {
  homeSwitchLang: 'Chuyển sang tiếng Việt',
  homeTopStories: 'Top stories',
  homeAlsoCovered: 'Also covered by',
  homeSources: '{n} sources',
  homeFeed: 'News feed',
  homeToday: 'Today',
  homeYesterday: 'Yesterday',
  homeSortRelevance: 'Best match',
  homeSortDiscussed: 'Most discussed',
  homeFeedFiltered: 'Filtered stories',
  homeComments: '{n} comments',
  homeRead: 'Read',
  homePage: 'Page',
  homeLoadingStories: 'Loading stories…',
  homeLoadFailed: 'Stories could not be loaded. Check your connection and try again.',
};

export const homeStrings = { vi, en };
