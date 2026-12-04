---
name: basa3d-video
description: Làm trọn 1 video ngắn cho kênh BASA3D (shop đồ in 3D BASA IN3D) bằng LumReels qua MCP - chọn ý tưởng, viết kịch bản, chọn giọng, render MP4. Dùng khi được nhờ "làm video", "video mẹo in 3D", hoặc khi chạy tự động theo lịch.
---

# Video BASA3D bằng LumReels

Đầu vào (có thể thiếu, thiếu thì dùng mặc định):
- chủ đề / nhóm chủ đề - mặc định: "mẹo in 3D"
- mẫu - mặc định: **011 (Giấy cắt dán giải thích)** - phong cách chủ shop ĐÃ DUYỆT. Không dùng 027 (3D, chủ shop chê hình không giống thật) và 010 (game pixel, không thể hiện được mẹo). KHÔNG dùng 009 (bảng tài chính).
- thời lượng - mặc định: 20 giây

## Quy trình (làm hết, không hỏi lại khi chạy tự động)

1. **Ý tưởng**: đọc `content/video-da-lam.md`, chọn 1 chủ đề CỤ THỂ trong nhóm được giao mà CHƯA làm.
   Gợi ý nhóm "mẹo in 3D": chọn nhựa PLA/PETG/TPU, vì sao bản in bị cong vênh, chăm sóc đồ in 3D,
   đồ chơi in 3D có an toàn không, sơn màu đồ in, in 3D làm quà tặng, bao lâu in xong 1 món...
2. **Kịch bản**: viết tiếng Việt, giọng gần gũi, ngắn:
   - Giây 0-2: câu hook gây tò mò (câu hỏi hoặc sự thật bất ngờ).
   - Thân: 2-4 ý, mỗi ý 1 câu ngắn, có số liệu/ví dụ thật.
   - Kết: CTA "Theo dõi BASA3D để xem thêm đồ in 3D xinh xắn" (có thể đổi nhẹ).
   - Không bịa thông số kỹ thuật; không hứa giá/khuyến mãi nếu không được giao.
3. **Khớp mẫu**: gọi `rewrite_script` (templateId, nội dung, thời lượng) để xếp chữ vào đúng ô của mẫu. Giữ tên kênh BASA3D và CTA.
4. **Tạo video**: gọi `create_video` với
   `mode: "auto"`, `templateId`, `content` (bản đã khớp), `durationS`, `ratio: "9:16"`,
   `audio: { music: "auto", voice: "auto", sfx: true }` (nội dung tiếng Việt → giọng Việt).
5. **Chờ xong**: gọi `get_job` mỗi ~30-60 giây tới khi `status` là `done` hoặc `error` (tối đa ~15 phút).
   - `error`: đọc lỗi, sửa nếu là lỗi nội dung (quá dài, ký tự lạ) rồi thử lại 1 lần; vẫn lỗi thì dừng và báo.
6. **Ghi nhật ký**: thêm 1 dòng vào bảng trong `content/video-da-lam.md`: ngày, chủ đề, mẫu, thời lượng, đường dẫn mp4.
7. **Báo cáo** ngắn: chủ đề, kịch bản cuối, đường dẫn file MP4 (LumReels tự chép vào `videos/` của BaSaSocial nhờ `OUTPUT_DIR=../videos` trong `lumreels/.env`),
   kèm 1 caption đăng TikTok/Facebook + 3-5 hashtag (#in3d #basa3d ...).

## Bài học từ chủ shop (bắt buộc)
- Hình phải VẼ ĐÚNG VẬT THẬT của nghề in 3D: đầu in (bánh kéo, tản nhiệt + quạt, cổ họng, khối nhiệt, đầu phun), bàn in PEI, bản in, cuộn nhựa... Không dùng hình trừu tượng/ẩn dụ không liên quan.
- Mỗi clip phải có MẸO rõ ràng (thẻ "MẸO" có dấu tick), số liệu lấy từ Bambu Lab Wiki (wiki.bambulab.com), ghi nguồn vào brief.json.
- Không lặp mẹo giữa các clip (xem content/video-da-lam.md và content/basa3d-series-meo-in-3d.md).
- Mẫu tham khảo đã duyệt: lumreels/jobs/261203094814-011-6afe/scene/index.html (clip kéo sợi).
