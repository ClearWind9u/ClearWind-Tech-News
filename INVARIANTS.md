# ClearWind Tech News - Project Invariants (Bộ Quy Tắc Bất Biến)

Tài liệu lưu trữ các yêu cầu kiến trúc và tính năng mang tính **BẤT BIẾN (Immutable Invariants)**. Mọi tác vụ lập trình (Frontend, Backend, Pipeline, UI/UX) **BẮT BUỘC** tuân thủ nghiêm ngặt bảng quy chuẩn này.

---

## Danh Sách Các Quy Tắc Bất Biến (Active Invariants)

### 1. Giao Diện & Thẩm Mỹ (UI/UX Invariants)
- **Dark / Light Mode**: 100% component hỗ trợ 2 theme qua class `.dark` (`bg-slate-50 dark:bg-[#090A0F]`, `border-slate-200 dark:border-white/10`). Cấm hardcode màu chết.
- **Thư Viện Icon Thống Nhất**: 100% icon sử dụng **`lucide-react`**. **CẤM TUYỆT ĐỐI** chèn emoji thô (`🇻🇳`, `🌐`, `🔥`, `⚡`, `✨`...) vào JSX làm icon.
- **Nhận Diện Thương Hiệu**: Logo và linh vật là **Sáo**, con diều bo tròn có đuôi cuộn thành luồng gió (`public/icon.svg`, `components/brand/`). Chỉ phần thương hiệu được dùng SVG tự vẽ; icon chức năng vẫn là `lucide-react`. Linh vật là hình tĩnh (chỉ nghiêng một lần khi mở, xem Chuyển Động), chỉ xuất hiện ở logo, trang lỗi/404, danh sách lưu trống và khi tìm không ra tin.
- **Chuyển Động**: Chỉ animate `transform`/`opacity`, dùng các class có sẵn trong `app/globals.css`. Chuyển động chỉ để phản hồi thao tác, không lặp vô hạn, và phải dừng khi hệ điều hành bật giảm chuyển động. Có đúng hai ngoại lệ, thêm ngày 2026-12-26 theo yêu cầu của người dùng: gạch chân tiêu đề khi rê chuột hoặc focus bàn phím (animate `background-size`), và linh vật nghiêng một lần 300 ms khi một trạng thái trống mở ra.
- **Chuyển Trang (View Transitions)**: Chỉ gọi `document.startViewTransition` qua `lib/view_transition.ts`; không bật `experimental.viewTransition`. Dùng cho việc mở tin từ danh sách, link "Bảng tin" và đổi giao diện sáng/tối. Trang không được đứng yên quá 200 ms: quá hạn thì bỏ hiệu ứng, vẫn chuyển trang. Nút Back của trình duyệt chuyển ngay, không có hiệu ứng. Trình duyệt không hỗ trợ hoặc bật giảm chuyển động thì chuyển trang như thường.
- **Một Nơi Đọc Duy Nhất**: Tin chỉ mở ở trang `/article/<id>`; không tạo hộp thoại đọc thứ hai. Tin không có ảnh thì chỉ hiện chữ, không thay bằng tranh vẽ.
- **Tìm Kiếm Duy Nhất (Single Search Capsule)**: Duy nhất một ô tìm kiếm Spotlight (`⌘K` / `Ctrl+K`) trên Navbar. Tìm kiếm và bộ lọc nâng cao dùng chung hộp thoại này và một `FeedFilters` (`lib/filters.ts`); không tạo ô search thứ hai.
- **`hotScore` từ tín hiệu thật**: Tính tất định bằng `computeHotScore` (`lib/hot_score.ts`) từ upvotes/bình luận; cấm `Math.random` hoặc để LLM đoán. Giao diện không hiển thị điểm thô; chỉ hiện số điểm/bình luận gốc khi nguồn có (HN, Dev.to).

### 2. Dữ Liệu & Song Ngữ (Data & Language Invariants)
- **Song Ngữ Toàn Diện (100% Bilingual VI & EN)**: Mọi chuỗi văn bản tĩnh lấy từ `t.<key>` trong `BilingualContext.tsx`. Tin quốc tế ở chế độ VI phải dịch chuẩn thuật ngữ IT (`title_vi`, `summary_vi`), không pha tạp tiếng Anh thô.
- **Chuẩn Tóm Tắt 3 Điểm Vàng (3 Takeaways)**: `summary_vi` và `summary_en` luôn là mảng đúng 3 chuỗi kỹ thuật có chiều sâu (Bối cảnh $\rightarrow$ Công nghệ/Kiến trúc $\rightarrow$ Giá trị thực chiến). Mỗi ý dài 25-45 từ. Không đủ nội dung thật thì bỏ bài; cấm câu mẫu điền sẵn (`lib/summary_quality.ts` chặn cả khi lưu lẫn khi đọc).
- **Kiểm Định Schema Bắt Buộc (Zod Validation)**: Mọi bản ghi dữ liệu trước khi lưu vào `data/news.json` hoặc render UI phải qua `NewsItemSchema.safeParse()`. Cấm lạm dụng toán tử `||` mơ hồ; ưu tiên dùng `??` (Nullish Coalescing) và các hàm trích xuất an toàn.

### 3. Vận Hành & Kiến Trúc (Architecture & Operations Invariants)
- **Zero Login Friction**: Độc giả không cần đăng nhập. Toàn bộ bookmark, lịch sử đọc tin, chủ đề theo dõi, nguồn đang ẩn và mốc "Đã xem tới đây" lưu client-side tại `localStorage`.
- **Chi Phí Vận Hành 0đ (100% Free Tier)**: Hệ thống chạy trên Vercel SSG/ISR, Cloudflare và GitHub Actions Cron. Dữ liệu lưu trong Git (`data/news.json`). Không sử dụng database có phí hay VPS riêng.
- **Rà Soát Link Tự Động Hàng Ngày**: Workflow GitHub Actions chạy lúc 03:00 sáng hàng ngày (`scripts/audit_dead_links.ts`) tự động gỡ bỏ link 404/deleted. Chốt an toàn (Circuit Breaker): Không xóa nếu tỷ lệ link lỗi >20%.
- **Chiến Lược Nhánh Git**: Nhánh làm việc và coding hàng ngày là **`develop`**. Nhánh **`main`** là production, tự động nhận merge định kỳ từ `develop` qua workflow `weekly_merge_develop_to_main.yml`.

---

## Quy Trình Thay Đổi Invariants
Khi người dùng yêu cầu thay đổi nền tảng:
1. Cập nhật trực tiếp vào tài liệu `INVARIANTS.md` này.
2. Đồng bộ tóm tắt vào `AGENTS.md`.
3. Thông báo rõ ràng cho người dùng về việc cập nhật Invariants thành công.
