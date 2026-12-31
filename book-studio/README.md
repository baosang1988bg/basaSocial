# Book Studio — Trình Biên Tập Video 9:16 Trực Quan Đa Kênh (150 Sách + Kênh & BASA3D)

Web UI + API cục bộ (Node ≥ 20, **0 dependency ngoài**) tích hợp **LumReels**, **VieNeu-TTS v3 Turbo (Local)**, **Timeline kéo-thả 2 track**, **Sửa trực tiếp trên khung 9:16**, **Quản lý đa kênh (`channels/` & `BASA3D`)** và **Xuất Draft sang CapCut Desktop (`tools/capcut-mcp`)**.

## Khởi chạy nhanh

```bash
npm run books:studio
```
Mở **`http://127.0.0.1:7799`**:

1. **Cột trái — Chuyển nguồn (`📚 150 Sách` ↔ `🎬 Kênh & BASA3D`):**
   - **150 Sách Hay**: chọn 1 trong 150 cuốn (mặc định mở Pha 1 gồm 10 cuốn ưu tiên) hoặc bấm **`+ Tập mới`**.
   - **Kênh & BASA3D**: lọc theo `channels/registry.json` (`BASA3D`, `Sử Việt 30s`, `What If? Lab`, ...), xem trạng thái đồng bộ `clips/` ↔ `lumreels/jobs/`, sửa `audio.json` (lời đọc, phát âm `say`, nhạc nền), sửa chữ an toàn trên SVG viết tay (tự tạo `.bak` & có nút khôi phục), đồng bộ `clips/` và render MP4 1 chạm.
2. **Cột giữa — Biên tập kịch bản & Minh hoạ Storyboard:**
   - **3 Option Select** (*Combo minh hoạ*, *Bố cục 9:16*, *Phong cách nét vẽ*) + nút **`✨ Tự ghép minh hoạ cả tập`** và Modal 4 tab **`🎨 Đổi hình`** (*Phác thảo Việt hoá + 3.386 SVG CocoMaterial* · *Tranh cổ Wikimedia* · *AI Pollinations/Gemini* · *Tải ảnh từ máy*).
   - Nút **`✂️ CapCut`**: xuất sang **CapCut Desktop Draft** (*Đa lớp ảnh + giọng tách câu + nhạc + text*, *Video MP4 + audio tách lớp*, hoặc *Gói thư mục Bundle kèm `subtitles.srt`*).
3. **Cột phải — Preview 9:16 có tiếng & Sửa trực tiếp:**
   - **`✏️ Sửa trực tiếp`**: kéo trực tiếp trên ảnh để chọn **điểm lấy nét (Pan/Focal point)**, cuộn chuột/thanh trượt để **Zoom** và đổi kiểu chuyển động (*Ken Burns / Zoom Out / Đứng yên*), bấm trực tiếp vào phụ đề để **sửa text inline** và tinh chỉnh vị trí/cỡ chữ (đồng bộ 100% WYSIWYG khi render MP4).
   - **`⚡ Xem trước (có tiếng)`**: phát Live Preview 9:16 đồng bộ tiếng **VieNeu-TTS v3 Turbo** (13 giọng Bắc/Trung/Nam offline) + nhạc nền + SFX.
   - **`🎬 Gen Video MP4`**: render MP4 thật bằng LumReels (CSP offline, 0 lỗi font) kèm lưới 16 khung QA.
4. **Thanh Timeline Dock ngang (bên dưới 3 cột, có nút thu gọn):**
   - **Track 1 (Cảnh hình)**: kéo tay nắm ranh giới giữa 2 cảnh để chỉnh thời lượng từng cảnh theo bước `0.1s`.
   - **Track 2 (Lời đọc)**: kéo ngang từng câu để dời mốc `t`, tự động tô đỏ cảnh báo chồng câu + nút **`⚡ Tự giãn chống chồng câu`** căn nhịp tự động theo độ dài giọng TTS thực tế.

## Quy trình chuẩn sản xuất Full Video MP4 Hybrid (0 API Key)

Khuyên làm theo nhịp **Duyệt trước → Vẽ tranh → Chỉnh nhẹ trên Web → Xuất MP4 bản đăng (`delivery`)**:

1. **Mở Studio & duyệt kịch bản:**
   - Chạy `npm run books:studio` → mở `http://127.0.0.1:7799`.
   - Chọn sách & tập → đọc và sửa Hook, Nội dung, Quote Card, CTA, Giọng đọc VieNeu (`Trúc Ly`, `Hải Đăng`, `Thiện Minh`...) → bấm **`💾 Lưu kịch bản`**.
   - Bấm **`⚡ Xem trước (có tiếng)`** để nghe thử giọng đọc + nhịp câu; nếu có cảnh báo chồng câu thì bấm **`⚡ Tự giãn chống chồng câu`** trên thanh Timeline.
2. **Dựng hình Hybrid (2 chế độ, đều 0 API key):**
   - **Cách A — Siêu nhanh ngay trên Web (< 5 giây):** Bấm **`🧩 Tự dựng Hybrid`** → hệ thống tự phân loại câu sang 5 khuôn Infographic động (`So sánh 2 vế`, `Polaroid`, `Cầu nối thời gian`, `Trang sách dạ quang`, `Bìa 3D`).
   - **Cách B — Đẹp chuẩn như 3 tập mẫu (có bộ tranh vẽ đồng nhất):** Bấm nút **`📋 Lệnh vẽ tranh`** ngay trên thanh Storyboard rồi dán vào chat Antigravity → agent tự chạy skill `book-hybrid-visuals` (vẽ 3–7 tranh đồng nhất 0 key, ghép đủ khuôn Hybrid, kiểm `FONT OK`, xuất `preview.jpg`).
3. **Duyệt & tinh chỉnh trực tiếp trên Web UI:**
   - Bấm từng thẻ Storyboard hoặc mở tab **`🖼️ 16 Khung`** để kiểm hình khớp thoại.
   - Cần sửa chữ trên bảng so sánh / mốc năm / cụm tô dạ quang / ảnh bìa 3D → bấm **`🎨 Đổi hình`** → sửa ngay trong tab **`🧩 Khuôn Hybrid`** → bấm **`✅ Áp dụng Khuôn Hybrid`** (xem đổi ngay lập tức).
   - Muốn chỉnh góc zoom ảnh hoặc vị trí phụ đề → bật **`✏️ Sửa trực tiếp`** trên khung 9:16.
4. **Xuất Full Video MP4 bản đăng:**
   - Ở thanh Render (cột giữa), chọn chất lượng **`Bản đăng (delivery)`** (hoặc `looks` để duyệt nhanh) → bấm **`🎬 Gen Video MP4`**.
   - Xong chuyển sang tab **`🎬 Video MP4`** để xem phát trực tiếp và bấm **`⬇ Tải file Video MP4`** (file cũng lưu sẵn tại `books/renders/<bookId>/<epId>/out.mp4`).
   - Đổi trạng thái tập sang **`Đã đăng`** khi upload xong lên TikTok / Reels / Shorts.

## Lệnh kiểm thử & đồng bộ

```bash
npm run books:sync       # Đồng bộ danh mục 150 sách (giữ nguyên toàn bộ tiến độ & kịch bản)
npm run test:books       # Unit + API integration tests
npm run test:books:web   # E2E trên Chrome thật qua CDP
npm run test:all         # Bộ test hệ thống Orchestrator
```
