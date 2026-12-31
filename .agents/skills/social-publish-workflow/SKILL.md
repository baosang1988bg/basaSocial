---
name: social-publish-workflow
description: Quy trình cầu nối cho BaSaSocial từ video/nội dung đã tạo sang bài đăng hoàn chỉnh trên đa nền tảng (TikTok, Facebook Reels, YouTube Shorts, Instagram Reels) thông qua bộ marketing skills và Postiz MCP. Dùng khi người dùng muốn chuẩn bị caption, lập lịch đăng hoặc đẩy bài nháp lên Postiz từ kênh trong channels/registry.json.
---

# Social Publish Workflow (BaSaSocial → Marketing Skills → Postiz MCP)

Quy trình chuẩn hóa để kết nối các video/nội dung đã sản xuất trong `BaSaSocial` với bộ kỹ năng marketing (`social`, `copy-editing`) và công cụ đăng bài đa kênh **Postiz MCP**.

## Nguyên tắc bắt buộc
1. Tuân thủ `.agents/rules/marketing-safety.md`: **mặc định tạo bài nháp (`draft`)** và xin duyệt trước khi publish hoặc chốt lịch đăng công khai.
2. Luôn đọc `.agents/product-marketing.md` để giữ đúng giọng văn, định vị và hashtag chuẩn của từng kênh.
3. Không lặp chủ đề đã đăng (đối chiếu nhật ký như `content/video-da-lam.md` hoặc thư mục của kênh tương ứng).

## Các bước thực hiện

### Bước 1: Xác định kênh & tài nguyên đầu vào
1. Đọc `channels/registry.json` để lấy thông tin kênh: `lang`, `platforms`, `contentDir`, `status`.
2. Kiểm tra file video/media hoặc kịch bản mới nhất trong `videos/`, `clips/`, hoặc `contentDir` của kênh.
3. Nếu thiếu file video đã render hoặc chưa có trạng thái "Đã duyệt", báo rõ cho người dùng trước khi tạo bài đăng.

### Bước 2: Viết & biên tập Caption theo từng nền tảng
1. Đọc hướng dẫn của skill `social` (`.agents/skills/social/SKILL.md`) để tối ưu cấu trúc bài theo từng nền tảng:
   - **TikTok / Facebook Reels:** Hook 1–2 dòng đầu mạnh, ngắn gọn, có CTA lưu bài/bình luận + 3–5 hashtag chuẩn.
   - **YouTube Shorts:** Tiêu đề < 60 ký tự chứa từ khóa chính + mô tả ngắn gọn có `#Shorts`.
   - **Instagram Reels:** Caption dễ đọc, xuống dòng thoáng, CTA tương tác.
2. Áp dụng checklist của skill `copy-editing` (`.agents/skills/copy-editing/SKILL.md`) để loại bỏ câu chữ sáo rỗng kiểu AI và đảm bảo đúng giọng văn trong `.agents/product-marketing.md`.

### Bước 3: Kiểm tra kênh kết nối trên Postiz MCP
1. Gọi tool liệt kê kênh (integrations/channels) từ **Postiz MCP** để lấy đúng `integrationId` khớp với `platforms` trong `channels/registry.json`.
2. Nếu chưa thấy kết nối Postiz MCP hoặc chưa đăng nhập OAuth, hướng dẫn người dùng kết nối lại trong **Additional Options (...) > MCP Servers**.

### Bước 4: Tạo bản nháp (Draft) & trình duyệt
1. Đẩy bài lên Postiz ở trạng thái **Draft** (hoặc trình bày bảng lịch dự kiến nếu chưa upload media).
2. Báo cáo gọn cho người dùng theo mẫu:
   - **Kênh & nền tảng:** (ví dụ: BASA3D — TikTok VN, Facebook Reels)
   - **Media:** Đường dẫn file video/ảnh
   - **Caption & Hashtag:** Nội dung đầy đủ
   - **Trạng thái trên Postiz:** Draft / Chờ duyệt lịch đăng (đề xuất khung giờ đăng phù hợp múi giờ kênh)
3. Chỉ gọi lệnh `schedule` / `publish` sau khi người dùng xác nhận đồng ý.
