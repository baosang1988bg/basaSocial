---
name: book-hybrid-visuals
description: Dựng hình ảnh Hybrid Editorial Paper-Stage khớp 100% lời thoại cho bất kỳ tập video sách nào trong Book Studio (150 Sách Hay) với 0 API key — chia beat trọn ý, vẽ bộ tranh minh họa đồng nhất bằng công cụ tạo ảnh tích hợp, gắn 5 khuôn Motion Infographic giấy cắt dán, kiểm fontcheck 0 lỗi, xuất preview 16 khung và render MP4 giọng VieNeu.
---

# Quy trình Dựng Hình Ảnh Hybrid Editorial (0 API Key)

Dùng skill này khi người dùng yêu cầu: *"làm hình hybrid cho sách X tập Y"*, *"vẽ bộ tranh đồng nhất cho tập X"*, hoặc dán lệnh copy từ nút **📋 Lệnh vẽ tranh** trên Book Studio Web UI.

## Nguyên tắc cốt lõi (bắt buộc)
1. **Không bao giờ dùng auto-fill Wikimedia mù hay icon SVG 10 nét làm hình chính.**
2. **Chia beat trọn ý** bằng trường `episode.storyboard` (5–7 beat/tập, không cắt ngang dấu phẩy ở 95 ký tự).
3. **Chọn đúng khuôn hình theo chức năng câu thoại:**
   - **Hook & Cảnh bối cảnh/nhân vật cụ thể** → `story-illustration` (tranh vẽ đồng nhất + `paperFilter: true` + `callout` + `focusEnd` 2-point camera pan).
   - **Câu đối lập / so sánh 2 mặt** (*khen vs chê, giữ vs bỏ, nói nhiều vs nói ít, xưa vs nay*) → `split-compare` (thẻ Xanh vs Đỏ + nét gạch chéo & con dấu bật đúng `revealAt`).
   - **Câu liệt kê 3–4 sự vật/ví dụ** → `collage-reveal` (3–4 thẻ Polaroid dán băng keo bật lần lượt theo `at`).
   - **Câu có mốc năm / thời gian / quy trình 2 đầu** (*1915 → Hôm nay, 3 giây, 4.000 năm*) → `timeline-bridge`.
   - **Quote Card** → `book-highlight` (trang sách thật + bút dạ quang vàng tô chạy theo cụm `highlights`).
   - **CTA cuối** → `book-anchor-cta` (mockup bìa sách 3D kèm `coverImage` từ ảnh Hook + bong bóng câu hỏi bình luận).
4. **Master Visual Style Bible theo 5 trụ cột sách:**
   - `van-hoa` (Văn hoá / Phong tục / Ẩm thực): *Vietnamese editorial ink-and-watercolor on warm vintage cream do paper (`#F6EEDD`), dark indigo ink (`#22283A`), cinnabar red (`#C94435`), ochre gold (`#E3B94A`), jade green (`#2E7D6B`).*
   - `su-viet` (Sử Việt / Dã sử, mẫu `006`): *Antique Vietnamese historical scroll ink-and-watercolor on warm parchment paper (`#EFE4CC`), deep sepia brown ink (`#3B2314`), imperial vermilion (`#A8261B`), antique gold (`#C8922A`), indigo.*
   - `xu-the` (Xử thế / Binh pháp / Triết lý): *Clean New Yorker editorial ink-and-watercolor on warm cream paper (`#F6EEDD`), crisp navy ink (`#22283A`), warm amber gold (`#E3B94A`), terracotta red (`#C94435`), slate blue.*
   - `dan-gian` (Cổ tích / Thần thoại, mẫu `110`): *Vibrant Vietnamese folk woodblock & watercolor editorial illustration on warm do paper (`#FDF3E3`), bold black ink, vermilion red, turmeric gold, teal.*
   - `kinh-dien` (Kinh điển / Tiểu thuyết, mẫu `004`): *Moody atmospheric ink-and-gouache book illustration, deep charcoal indigo shadows, warm amber lantern light, dramatic focal composition.*
   - **Luật cấm tuyệt đối trong mọi prompt vẽ tranh:** `ABSOLUTELY NO TEXT, NO LETTERS, NO NUMBERS, NO CHARACTERS, NO SIGNATURES, NO WATERMARKS`.

## Quy trình 6 bước chuẩn

1. **Đọc thông tin sách & tập:**
   - Đọc `books/tracker.json` và `books/dossiers/<bookId>.md` (nếu có) để nắm `bookId`, `epId`, `pillarId`, `template`, `hook`, `script`, `quoteCard`, `cta`.
2. **Thiết kế Storyboard 6–7 Beat trọn ý:**
   - Xác định đúng **2–4 bức tranh** thật sự cần vẽ cho tập (ưu tiên Hook + 1–2 cảnh bối cảnh/nhân vật, hoặc 3–4 lát cắt cho `collage-reveal`). Các cảnh phân tích/so sánh/timeline/quote/CTA dùng 5 khuôn Motion Infographic.
3. **Vẽ bộ tranh đồng nhất (0 API key):**
   - Gọi subagent `image-generator` **tuần tự trong 1 lượt** (tránh gọi song song nhiều subagent dễ gặp 503) với cùng **Master Visual Style Bible** của trụ cột sách.
   - Mở xem nhanh các ảnh tạo ra bằng `read_file` để đảm bảo không có chữ rác, đúng văn hoá Việt Nam và đồng nhất nét vẽ.
   - Chép toàn bộ ảnh vào `books/renders/<bookId>/<epId>/scene/media/hybrid-*.jpg`.
4. **Cập nhật `tracker.json` & sinh scene:**
   - Dùng `updateEpisode(bookId, epId, { visualCombo: 'editorial-hybrid', visualStyle, layoutMode: 'visual-focus', storyboard, visuals, timelineOverrides: null })` từ `books/store.mjs`.
   - Gọi `generateEpisodeSceneFiles` từ `book-studio/video-gen.mjs`.
5. **Kiểm chứng bắt buộc (0 lỗi font + kiểm mắt 16 khung):**
   - Chạy `node lumreels/engine/fontcheck.mjs books/renders/<bookId>/<epId>/scene` → phải đạt **`FONT OK`** (0 cảnh báo).
   - Chạy `node lumreels/engine/preview.mjs books/renders/<bookId>/<epId>/scene -o books/renders/<bookId>/<epId>/preview.jpg` → mở xem trực quan bằng `read_file`, chỉnh lại `at` / `revealAt` / `callout` nếu thấy khung nào chưa đẹp.
6. **Trộn giọng VieNeu, tự giãn chống chồng câu & render MP4 (khi được yêu cầu):**
   - Gọi `generateAudioPreview` → nếu có cảnh báo chồng câu thì chạy `autoFitTimelineToVoice` rồi lưu lại `durationS` & `timelineOverrides`.
   - Gọi `renderWithLumReels({ baseDir, book, episode, quality: 'looks' })` (hoặc `'delivery'` cho bản đăng).
   - Cập nhật `status: 'rendered'` và `lumreelsJobId`.
