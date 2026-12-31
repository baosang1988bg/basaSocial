---
name: faceless-channel
description: Sản xuất trọn 1 video ngắn dọc 9:16 cho bất kỳ kênh Faceless nào trong channels/registry.json (Sử Việt 30s, What If? Lab, Con Số Biết Nói, Tin Nhắn Đêm) bằng LumReels — đọc config kênh & guidance mẫu gốc, viết scene HTML, kiểm font 0 lỗi, kiểm hình 16 khung, kiểm nhịp thoại và đồng bộ clips/.
---

# Xưởng Video Đa Kênh Faceless (`channels/`)

## Quy trình bắt buộc
1. **Chọn kênh & tập chưa làm:**
   - Đọc `channels/registry.json` để lấy `lang`, `templates`, `durationS`, `voices`, `music`, `contentDir`.
   - Đọc `channels/<slug>/README.md` và `channels/<slug>/video-da-lam.md` để chọn tập tiếp theo không trùng.
2. **Đọc đúng guidance của mẫu LumReels:**
   - Nếu `lang === "vi"`: đọc `lumreels/templates/guidance/<templateId>.md`.
   - Nếu `lang === "en"`: đọc `lumreels/templates/guidance-en/<templateId>.md`.
   - Làm đúng phong cách hình ảnh, bảng màu, nhịp chuyển động và mục §10 (khi dài hơn 8 giây) của mẫu đó.
3. **Tạo job LumReels (chế độ manual):**
   ```bash
   cd lumreels
   node cli.mjs make --template <templateId> --content <file.txt> --duration <durationS> --mode manual --music auto --voice none --json
   ```
4. **Viết 3 file nguồn:**
   - `scene/index.html`: dựng cảnh sạch, mọi chữ số dùng font có đủ glyph (`Be Vietnam Pro` / `Montserrat` / `JetBrains Mono`), cỡ chữ tối thiểu ≥ 28px dễ đọc trên điện thoại, Hook rõ ngay khung 0–1,5s và câu hỏi kích bình luận ở đoạn kết.
   - `brief.json`: BẮT BUỘC có `"channel": "<slug>"`, `"templateId"`, `"durationS"`, `"episode"`, `"topic"`, `"sources"` (nếu có số liệu/sự kiện).
   - `scene/audio.json`:
     - Kênh có thoại (`vi`): dùng giọng VieNeu trong `channels/registry.json` (`Thiện Minh`, `Minh Đức`...), viết sẵn trường `say` cho chữ viết tắt/con số, đảm bảo tốc độ nói ≤ 4,2 từ/giây để không chồng câu.
     - Kênh tiếng Anh (`en`): dùng giọng Kokoro-82M (`am_michael`, `bm_george`, `af_heart`), tốc độ nói ≤ 3,2 từ tiếng Anh/giây.
     - Kênh không thoại (`tin-nhan-dem`, `tech-de-hieu`): chỉ viết `music` + `sfx`, giữ `job.json` → `audio.voice: "none"`. Riêng `tech-de-hieu` ưu tiên làm đúng quy chuẩn trong skill `tech-faceless-video` (cảnh mẫu `clips/261210090122-009-282a/scene/index.html`).
   - Với kênh có thoại, sau khi viết xong `scene/audio.json`, đổi `job.json` → `audio.voice: "auto"`.
5. **Kiểm chứng bắt buộc trên máy:**
   - `node engine/fontcheck.mjs jobs/<jobId>/scene` → phải đạt **FONT OK (0 cảnh báo)**.
   - `node engine/preview.mjs jobs/<jobId>/scene -o jobs/<jobId>/preview.jpg` → mở ảnh kiểm tra trực quan từng khung (không tràn chữ, bố cục cân đối, rõ Hook & câu kết).
6. **Đồng bộ & ghi nhật ký:**
   - Chạy `node scripts/sync-clips.mjs export <jobId>` và kiểm `node scripts/sync-clips.mjs status --channel <slug>`.
   - Cập nhật 1 dòng mới vào `channels/<slug>/video-da-lam.md` ở trạng thái **Chờ duyệt · sẵn sàng render Windows**.
7. **Render bản phát hành trên Windows:**
   - `scripts\auto\render-channel.cmd <slug>` (VieNeu cho tiếng Việt; Kokoro `pip install kokoro soundfile` cho tiếng Anh).
