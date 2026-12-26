/** UI strings of the reader area. Both languages must have the same keys (checked by the type below). */
const vi = {
  readerBack: 'Bảng tin',
  readerSummary: 'Ba điểm chính',
  readerCopyLink: 'Sao chép liên kết',
  readerRelated: 'Tin liên quan',
  readerKeepReading: 'Đọc tiếp',
  readerOlder: 'Tin cũ hơn',
  readerNewer: 'Tin mới hơn',
  readerEmptyTitle: 'Chưa lưu tin nào',
  readerEmptyBody: 'Bấm biểu tượng dấu trang ở một tin để giữ lại và đọc sau.',
  readerClearConfirm: 'Xóa tất cả tin đã lưu? Bạn sẽ không khôi phục lại được.',
  readerClearYes: 'Xóa tất cả',
  readerCancel: 'Giữ lại',
  readerFollow: 'Theo dõi {topic}',
  readerUnfollow: 'Bỏ theo dõi {topic}',
};

const en: Record<keyof typeof vi, string> = {
  readerBack: 'All stories',
  readerSummary: 'Three key points',
  readerCopyLink: 'Copy link',
  readerRelated: 'Related stories',
  readerKeepReading: 'Keep reading',
  readerOlder: 'Older story',
  readerNewer: 'Newer story',
  readerEmptyTitle: 'Nothing saved yet',
  readerEmptyBody: 'Use the bookmark icon on a story to keep it for later.',
  readerClearConfirm: 'Remove all saved stories? This cannot be undone.',
  readerClearYes: 'Remove all',
  readerCancel: 'Keep them',
  readerFollow: 'Follow {topic}',
  readerUnfollow: 'Unfollow {topic}',
};

export const readerStrings = { vi, en };
