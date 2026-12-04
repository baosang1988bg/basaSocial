---
name: basa3d-video
description: Làm trọn 1 video ngắn cho kênh BASA3D (shop đồ in 3D BASA IN3D) bằng LumReels qua MCP - chọn ý tưởng, viết kịch bản, vẽ cảnh giấy cắt dán (mẫu 011), render MP4. Dùng khi được nhờ "làm video", "video mẹo in 3D", hoặc khi chạy tự động theo lịch.
---

# Video BASA3D bằng LumReels

Đầu vào (có thể thiếu, thiếu thì dùng mặc định):
- chủ đề / nhóm chủ đề - mặc định: "mẹo in 3D"
- mẫu - mặc định: **011** (giấy cắt dán). Không dùng 009, 010, 027 trừ khi chủ shop yêu cầu rõ.
- thời lượng - mặc định: 25 giây (20 giây nội dung + 5 giây kết), khung 9:16

## Bài học từ chủ shop (bắt buộc)
1. Phong cách đã duyệt: **giấy cắt dán, mẫu 011**. Cảnh tham khảo: `lumreels/jobs/261203094814-011-6afe/scene/index.html`
   (clip 03 "nhựa ẩm kéo sợi"). Nếu chưa có thư mục đó trên máy thì đọc PROMPT.md của job và guidance mẫu 011.
2. Đã bị loại: mẫu 027 3D (đầu in không giống thật), 010 game pixel (không thể hiện được mẹo), 009 bảng tài chính.
3. Hình phải vẽ **đúng vật thật** của nghề in 3D: đầu in (bánh kéo, tản nhiệt, quạt, khối nhiệt, đầu phun), bàn in PEI,
   bản in, cuộn nhựa, hộp sấy, nhiệt kế… Không dùng ẩn dụ chung chung.
4. Mỗi clip có **thẻ MẸO** rõ ràng. Mọi con số phải có nguồn từ Bambu Lab Wiki (wiki.bambulab.com) hoặc bảng thông số
   Bambu, ghi URL trong `brief.json` (trường `sources`). Không tìm được nguồn thì bỏ con số, không bịa.
5. Không lặp mẹo đã làm (xem `content/video-da-lam.md` và `content/basa3d-series-meo-in-3d.md`).
6. Chữ số dùng font Be Vietnam Pro, không dùng Patrick Hand cho số. Chữ trên con dấu không được tràn khung.
7. Không được kết cụt. Clip dài 25 giây: thân bài 0–20 giây, sau đó dải "Lưu lại để thử" + "theo dõi BASA3D nhé!" (~18 giây);
   từ giây 20, dải đổi thành "Chúc bạn in thành công!" kèm câu đọc kết "Chúc các bạn in thành công! Xem thêm nhiều
   mẹo hay ở BASA3D nhé." (`say`: "…ở Ba Sa Ba Đê nhé.", dài ~3,4 giây). Mẫu: phần tử `wish` trong clip 01–03.
   Nhớ thêm id phần tử mới vào danh sách lấy phần tử (nếu cảnh dùng danh sách id cố định).

## Quy trình (làm hết, không hỏi lại khi chạy tự động)

1. **Ý tưởng**: đọc nhật ký ở trên, chọn 1 mẹo CỤ THỂ chưa làm. Gợi ý: chọn nhựa PLA/PETG/TPU, vì sao lớp đầu
   không bám, sơn đồ in, bao lâu in xong một món, in 3D làm quà tặng, đồ chơi in 3D có an toàn không.
   Đọc trang Bambu Lab Wiki liên quan để lấy số liệu (nếu có công cụ đọc web).
2. **Kịch bản** tiếng Việt, gần gũi, ngắn:
   - 0–2 giây: hook (câu hỏi hoặc sự thật bất ngờ) gắn với một lỗi in thật.
   - Thân: 2–3 ý, mỗi ý 1 câu, có số liệu kèm nguồn. Có thẻ MẸO.
   - Kết: "theo dõi BASA3D nhé!" + dải "Lưu lại để thử".
   - Không hứa giá/khuyến mãi nếu không được giao.
3. **Tạo job**: gọi `create_video` với `mode: "agent"`, `templateId: "011"`, `content` (kịch bản), `durationS: 25`,
   `ratio: "9:16"`, `audio: { music: "auto", voice: "none", sfx: true }`. Đọc PROMPT trả về.
4. **Vẽ cảnh**: viết `scene/index.html` theo PROMPT, dựa trên cảnh tham khảo của clip 03 (copy rồi sửa).
   Viết `brief.json` (chủ đề, mẹo, `sources`) và `scene/audio.json` (nhạc + sfx, CHƯA có lời đọc).
   Gọi `submit_scene` (jobId, html, audio, brief). Lỗi kiểm tĩnh → sửa rồi gửi lại.
5. **Kiểm hình**: gọi `preview_job`, xem lưới khung: đúng vật thật, thẻ MẸO đọc được, chữ không tràn, số đúng font.
   Sửa và gửi lại tới khi ổn.
6. **Render**: gọi `render_job`; lâu thì `get_job` mỗi ~30–60 giây (tối đa ~15 phút).
   `error` → sửa nếu là lỗi nội dung, thử lại 1 lần; vẫn lỗi thì dừng và báo.
7. **Lời đọc** (sau khi hình đã render): thêm lời đọc có mốc thời gian vào `scene/audio.json`, đổi `job.json`
   `audio.voice` thành `"auto"`, rồi trộn tiếng bằng `set_audio` hoặc `node cli.mjs audio <jobId> --export`.
   Giọng: nam "Hải Đăng" / nữ "Trúc Ly"; máy không có VieNeu thì tự chuyển sang edge-tts (cần mạng).
   **Cảnh báo:** chạy trộn tiếng khi job còn `voice: "none"` sẽ xoá lời đọc trong `audio.json`.
8. **Ghi nhật ký**: thêm 1 dòng vào bảng trong `content/video-da-lam.md` (ngày, chủ đề, mẹo, mẫu, job id, file mp4, trạng thái duyệt)
   và thêm kịch bản + caption vào `content/basa3d-series-meo-in-3d.md`.
   Rồi chạy `node scripts/sync-clips.mjs export <jobId>` để chép nguồn clip vào `clips/` (vào git, đồng bộ Mac ↔ Windows).
   Máy kia: `git pull` rồi `node scripts/sync-clips.mjs import`, sau đó `node cli.mjs render <jobId>` để dựng lại hình.
9. **Báo cáo** ngắn: chủ đề, mẹo, nguồn, đường dẫn MP4 (tự chép vào `videos/` qua `OUTPUT_DIR`),
   kèm 1 caption TikTok/Facebook + 3–5 hashtag (#in3d #basa3d ...). Video mới luôn ở trạng thái **chờ chủ shop duyệt**.

## Nguồn Bambu Lab Wiki đã dùng
- Cong vênh: https://wiki.bambulab.com/en/knowledge-sharing/printed-model-warping
- Sấy nhựa: https://wiki.bambulab.com/en/filament-acc/filament/dry-filament
- Kéo sợi: https://wiki.bambulab.com/en/filament-acc/filament/print-quality/stringing-oozing
- Thay đầu in: https://wiki.bambulab.com/en/x1/maintenance/replace-hotend
- Heat creep: https://wiki.bambulab.com/en/filament-acc/filament/heat-creep
- Nhiệt độ buồng in: https://wiki.bambulab.com/en/software/bambu-studio/chamber-temperature
