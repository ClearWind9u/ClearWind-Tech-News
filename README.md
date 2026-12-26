# ClearWind Tech News

Nền tảng tổng hợp và tóm tắt tin tức công nghệ song ngữ (Việt - Anh) vận hành tự động 24/7. Dự án kết hợp Next.js 15, Google Gemini Flash và cơ chế Git-as-Database để duy trì cập nhật liên tục với chi phí vận hành 0đ.

---

## Kiến trúc hệ thống

```mermaid
flowchart LR
    Cron["GitHub Actions Cron"] --> Crawler["Crawler Pipeline\n(RSS, Dev.to, Hacker News)"]
    Crawler --> AI["Gemini Flash\n& IT Translation Chain"]
    AI --> Store["data/news.json"]
    Store --> Web["Next.js 15 Frontend\n(Vercel ISR)"]
```

1. **Thu thập dữ liệu** (mỗi 6 giờ): nguồn Việt Nam (VnExpress Số Hóa, GenK, Zing News, Thanh Niên, Tuổi Trẻ, Viblo) và quốc tế (The Verge, TechCrunch, The Register, BleepingComputer, GitHub Blog, Cloudflare Blog, Hacker News, Dev.to). Mỗi nguồn được chọn sau khi đo lượng văn bản bài viết thật sự lấy được. Danh sách và tiêu chí chọn nguồn: `scripts/fetch_news.ts`, skill `rss-crawler-pipeline`.
2. **Xử lý nội dung**: tải toàn văn khi mô tả RSS quá ngắn (bài dưới 400 ký tự bị bỏ qua, không tốn quota), loại bài bán hàng/không phải tin công nghệ, Gemini tóm tắt 3 ý song ngữ theo schema cố định. Gemini lỗi thì bài được thử lại ở lần chạy sau, không xuất bản bản tóm tắt chất lượng thấp. Câu trả lời bị loại nếu có con số không có trong bài gốc hoặc câu mẫu sáo rỗng.
3. **Lưu trữ**: `data/news.json` giữ 1.000 bài mới nhất (khoảng 2 tuần); bài cũ hơn được loại khi có tin mới.
4. **Hiển thị**: Next.js ISR; tin đã lưu, lịch sử đọc, chủ đề theo dõi, nguồn đang ẩn và mốc đã xem lưu trong `localStorage` của trình duyệt.

---

## Tính năng chính

- **Tự động hóa 24/7**: Chạy hoàn toàn tự động qua GitHub Actions, tự commit dữ liệu mới mà không cần can thiệp thủ công.
- **Song ngữ hoàn chỉnh (VI / EN)**: Mọi bài viết đều có tiêu đề và 3 điểm tóm tắt kỹ thuật ở cả hai ngôn ngữ.
- **Tìm kiếm & lọc** (`Ctrl + K`): không cần gõ dấu, tự sửa lỗi gõ; lọc theo ngày, chuyên mục, nguồn, chủ đề, trạng thái đọc, độ dài; cú pháp `nguồn:`, `tag:`, `từ:`, `"cụm từ"`, `-loại trừ`, `OR`. Bộ lọc nằm trong URL nên chia sẻ được.
- **Bảng tin của bạn**: mục "Theo dõi" gom tin thuộc các chủ đề đã chọn (tối đa 20); nguồn đã ẩn không hiện ở trang chủ, chuyên mục và mục Theo dõi nhưng vẫn tìm thấy khi tìm kiếm; vạch "Đã xem tới đây" và số tin mới cho biết lần trước đọc đến đâu (rời trang quá 30 phút tính là lần mới).
- **Đọc nhanh**: giao diện sáng/tối theo hệ điều hành, mỗi tin có một trang riêng với 3 ý chính, liên kết bài gốc và giọng đọc tóm tắt. Phím tắt: `J`/`K` chọn tin, `Enter` mở, `B` lưu, `O` mở bài gốc.
- **Không cần tài khoản**: bài đã lưu (giữ cả khi bài rời kho tin), lịch sử đọc và lựa chọn theo dõi nằm trong trình duyệt.
- **Độ nổi bật có căn cứ**: xếp hạng dựa trên điểm/bình luận thật từ Hacker News, Dev.to và số nguồn cùng đưa tin, không dùng điểm ngẫu nhiên.

---

## Công nghệ sử dụng

- **Frontend**: Next.js 15 (App Router, React 18), TypeScript, Tailwind CSS, Lucide Icons.
- **Chất lượng**: Vitest, ESLint, GitHub Actions CI (typecheck, lint, test, build).
- **AI & Dịch thuật**: Google Gemini API (gọi thẳng REST, chuỗi model dự phòng trong `scripts/gemini_models.ts`), đa kênh dịch dự phòng Google Translate + MyMemory.
- **Xử lý dữ liệu**: `rss-parser`, Zod Schema Validation, SHA-256 URL Deduplication.
- **Lưu trữ & CI/CD**: Git-as-Database, GitHub Actions Workflow, Vercel Platform.

---

## Cài đặt và chạy cục bộ

### 1. Clone mã nguồn và cài đặt dependencies

```bash
git clone https://github.com/ClearWind9u/ClearWind-Tech-News.git
cd ClearWind-Tech-News
npm install
```

### 2. Cấu hình biến môi trường (Tùy chọn)

Tạo file `.env.local` ở thư mục gốc nếu muốn sử dụng Gemini API trực tiếp:

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

*Lưu ý: Nếu không có API Key, hệ thống sẽ tự động sử dụng Fallback Translation Engine tích hợp sẵn để phục vụ phát triển giao diện.*

### 3. Các lệnh thường dùng

```bash
# Khởi chạy giao diện ở môi trường local
npm run dev

# Chạy crawler cào và tóm tắt tin mới
npm run fetch-news

# Chạy thử, in kết quả, không ghi dữ liệu
npm run fetch-news -- --dry-run --limit=5 --source=verge

# Tìm ảnh cho các bài đã lưu chưa có ảnh, không gọi Gemini
npm run fetch-news -- --backfill-images [--dry-run] [--source=verge]

# Đo lượng văn bản bài viết lấy được của từng nguồn (dùng khi thêm/bớt nguồn)
npm run probe-sources

# Xem API key gọi được những model Gemini nào
npm run fetch-news -- --list-models

# Rà soát link chết
npm run audit-links

# Kiểm tra chất lượng
npm run typecheck && npm run lint && npm test

# Kiểm tra kiểu dữ liệu và build ứng dụng
npm run build
```

Mở trình duyệt tại `http://localhost:3000` để xem kết quả.

---

## Cấu trúc thư mục

```text
├── .agents/          # Quy chuẩn kiến trúc, skills và prompt templates
├── app/              # Next.js App Router (trang chủ, API routes, RSS feed)
├── components/       # Các UI components (brand, home, search, reader)
├── data/
│   └── news.json     # 1.000 bài mới nhất (Git-as-Database)
├── lib/              # Logic truy xuất database và lưu trữ phân vùng
├── scripts/          # Pipeline cào tin, bộ dịch IT và công cụ kiểm định
└── types/            # Định nghĩa kiểu dữ liệu TypeScript và Zod schema
```

---

## Triển khai

1. **Frontend (Vercel)**: Kết nối repository với Vercel, framework Next.js sẽ được nhận diện và triển khai tự động.
2. **Tự động hóa (GitHub Actions)**:
   - Thêm secret `GEMINI_API_KEY` vào **Settings** -> **Secrets and variables** -> **Actions** (nếu có).
   - Trong **Settings** -> **Actions** -> **General** -> **Workflow permissions**, chọn **Read and write permissions** để cronjob có quyền commit dữ liệu mới.
