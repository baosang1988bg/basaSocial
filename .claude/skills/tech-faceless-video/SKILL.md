---
name: tech-faceless-video
description: Sản xuất trọn 1 video ngắn dọc 9:16 cho kênh IT faceless Tech Dễ Hiểu (tech-de-hieu / Global EN: Tech Made Simple) bằng LumReels — dark-mode 4 tầng không mặt, không lời thoại, giải thích kiến thức IT bằng ví dụ đời thường cho non-tech, kiểm font 0 lỗi, kiểm preview 16 khung, render MP4 trực tiếp trên Mac và đồng bộ clips/. Dùng khi người dùng nói "làm video IT", "video tech-de-hieu", "video Tech Made Simple", hoặc làm tập tiếp theo cho kênh IT faceless.
---

# Video IT Faceless — Tech Dễ Hiểu (`tech-de-hieu` / *Tech Made Simple*)

## Cấu hình mặc định (Đã duyệt từ EP 01)
- **Kênh:** `tech-de-hieu` (Global display name: **Tech Made Simple**)
- **Ngôn ngữ hiển thị:** **100% English (Global US/UK)** — thân thiện cho người non-tech, không dùng thuật ngữ khó nếu chưa gắn với ví dụ đời thường ngay cạnh.
- **Mặt & giọng đọc:** **Faceless · No Voice (`voice: "none"`)** — không cần VieNeu hay Kokoro, render bản phát hành trực tiếp trên Mac.
- **Mẫu LumReels:** `009` (tùy biến scene HTML/CSS/SVG dark-mode 4 tầng).
- **Thời lượng & khung hình:** `22` giây · `1080×1920` (9:16) · `30 fps`.
- **Âm thanh:** Nhạc nền `chill` (`gain: -11`) + 12–16 hiệu ứng UI SFX đồng bộ từng nhịp chuyển động (`click`, `pop`, `whoosh`, `swoosh`, `tick`, `typing`, `notification`, `ding`, `error`, `success`, `chime`, `sparkle`).
- **Cảnh mẫu chuẩn đã duyệt (Golden Master):**
  - HTML: `clips/261210090122-009-282a/scene/index.html`
  - Audio: `clips/261210090122-009-282a/scene/audio.json`
  - Brief: `clips/261210090122-009-282a/brief.json`

---

## Hệ thống thiết kế 4 tầng + Safe Zone Đa Nền Tảng (Locked Blueprint)

1. **Nền & thanh tiến độ (full-bleed 1080×1920 ngoài `#safeStage`):**
   - Nền tối `#090C14` + lưới mảnh `40px × 40px` (`rgba(148,163,184,0.055)`) + 3 đốm sáng `radial-gradient` dịu (amber / cyan / emerald — **không dùng `filter: blur()`**).
   - Thanh progress mảnh `8px` chạy dọc mép trên (`top: 0`, gradient `#F5B942 → #38BDF8 → #34D399`).
2. **Bắt buộc bọc Safe Zone (`#safeStage` + `SAFE_PRESETS`, chuẩn `content/social-safe-zones.md`):**
   - Toàn bộ 4 tầng nội dung + CTA nằm trong `<div id="safeStage">` (`transform-origin: 0 0`), căn giữa đối xứng tại `cx = 540` theo thuộc tính `data-safe-zone="universal"` trên `#root` (và hỗ trợ ghi đè qua `?safe=tiktok|reels|shorts|universal|full`):
     - `universal` *(mặc định đăng chéo cả 4 nền tảng)*: `translate(135px, 178px) scale(0.75)` → chừa thoáng Top `≥ 257px`, Right `≥ 171px` (chữ `≥ 195px`), Bottom `≥ 485px`.
     - `shorts`: `translate(140px, 196px) scale(0.74)` · `reels`: `translate(130px, 176px) scale(0.76)` · `tiktok`: `translate(119px, 136px) scale(0.78)` · `full`: `translate(0, 0) scale(1)`.
3. **Tầng 1 — Header (`y: 106..308px` trong `#safeStage`):**
   - Eyebrow pill: `TECH MADE SIMPLE` (`38px`, chấm vàng `#F5B942`).
   - Tiêu đề lớn `92px` (`Space Grotesk` 700): Từ khóa IT màu **vàng amber `#F5B942`** + phần mở rộng trắng `#F8FAFC`.
   - Dòng phụ `38px` (`#94A3B8`): nêu ngay ẩn dụ đời thường (`COFFEE SHOP ANALOGY`).
4. **Tầng 2 — Visual Stage Card (`y: 330..988px`, `984×658px` trong `#safeStage`):**
   - Thanh topbar có chấm xanh nhấp nháy + tên file minh họa (`coffee_shop.flow`, `38px`) bên trái và badge trạng thái (`STEP 1 / 4` ... `COMPLETE`, `38px`) bên phải.
   - Sơ đồ động dễ hiểu ngay cả khi tắt tiếng: 2–3 thẻ/trạm (`296px` nếu 3 cột), icon vẽ bằng **inline SVG sắc nét**, đường nối đứt nét có đường sáng chạy theo tiến trình, gói dữ liệu bay mượt giữa các trạm, và dải chốt cuối trên **nền tối đặc (`#221B11`)** để che sạch đường nét phía sau.
5. **Tầng 3 — Dòng dẫn giải 1 câu (`y: 1004..1128px` trong `#safeStage`):**
   - Thay thế hoàn toàn lời thoại: huy hiệu số tròn màu (`1` cyan `#38BDF8`, `2` amber `#F5B942`, `3` purple `#A78BFA`, `4` emerald `#34D399`) + 1 câu ngắn `46px` (6–9 từ) + 1 dòng phụ `38px` (`#94A3B8`).
6. **Tầng 4 — Mini Trace Card kiểu macOS (`y: 1144..1574px`, `984×430px`) + CTA Pill (`y: 1598..1674px`):**
   - Titlebar 3 nút đèn giao thông + tên file ngắn + nhãn `UNDER THE HOOD`, 4 dòng log `38px` (`JetBrains Mono`), dòng đang chạy sáng nền + thanh viền trái theo màu bước, dòng xong hiện dấu tick xanh SVG `✓`.
   - Pill kết `SAVE THIS · FOLLOW FOR MORE` (`38px`) hiện từ ~`18.4s`.

---

## Luật chống lỗi kỹ thuật bắt buộc (Bài học đã kiểm chứng)
1. **Khung `t = 0s` phải hiện rõ 100% (`opacity: 1`):** Tuyệt đối không fade-in từ màn hình đen ở `0s` để khung đầu tiên làm thumbnail dừng cuộn ngay lập tức.
2. **Cỡ chữ gốc trong `#safeStage` bắt buộc `≥ 38px`:** Vì `#safeStage` thu phóng `0.74–0.75×` cho Safe Zone (`38 × 0.75 = 28.5px ≥ 28px`), đặt mọi chữ bên trong `≥ 38px` bảo đảm đạt **`FONT OK` (0 cảnh báo)** và cực rõ trên điện thoại.
3. **Font & Glyph:** Chỉ dùng `'Space Grotesk'` và `'JetBrains Mono'`. **Không** đặt ký tự mũi tên (`→`, `←`) trong phần tử dùng `'Space Grotesk'` (thiếu glyph → vẽ mũi tên bằng SVG hoặc đặt trong `'JetBrains Mono'`). **Không** dùng Unicode emoji thô trong HTML — vẽ toàn bộ icon bằng inline `<svg>`.
4. **Metadata LumReels & Safe Zone bắt buộc:**
   - Bắt buộc có `<script src="./lib/vendor/gsap.min.js"></script>` và `<script src="./lib/runtime/scene.js"></script>`.
   - `#root` bắt buộc có `data-composition-id="main" data-start="0" data-duration="22" data-fps="30" data-width="1080" data-height="1920" data-safe-zone="universal"`.
5. **Tránh đè lớp thị giác:**
   - Ẩn nhãn nền làn đường (`REQUEST` / `RESPONSE`) khi gói dữ liệu đang bay ngang qua.
   - Mọi pill cảnh báo hoặc dải chốt kết đè lên đường nối phải dùng màu nền đặc (`#2A121C`, `#221B11`...) thay vì `rgba` quá trong suốt.

---

## Quy trình sản xuất 1 tập mới (6 bước)

1. **Chọn tập chưa làm:**
   - Đọc `channels/tech-de-hieu/README.md` và `channels/tech-de-hieu/video-da-lam.md` để chọn tập tiếp theo không trùng (hoặc nhận chủ đề cụ thể từ người dùng).
   - Chốt 1 ví dụ đời thường thật dễ hình dung cho non-tech + 4 bước trực quan + 1 câu chốt "Aha!".
2. **Tạo job LumReels (chế độ manual, không thoại):**
   ```bash
   cd lumreels
   node cli.mjs make --template 009 --content <file.txt> --duration 22 --mode manual --music chill --voice none --json
   ```
3. **Viết 3 file nguồn (dựa trên Golden Master `clips/261210090122-009-282a/`):**
   - `scene/index.html`: giữ nguyên khung 4 tầng, palette màu, cỡ chữ `≥ 28px`, thay hình minh họa SVG + chuyển động gói dữ liệu + 4 dòng trace phù hợp chủ đề mới.
   - `brief.json`: bắt buộc có `"channel": "tech-de-hieu"`, `"episode"`, `"templateId": "009"`, `"durationS": 22`, `"topic"`, `"sources"`.
   - `scene/audio.json`: giữ `"music": { "style": "chill", "gain": -11, "seed": <số khác nhau theo tập> }`, `"voice": null`, và 12–16 mốc `sfx` khớp từng nhịp chuyển cảnh.
4. **Kiểm chứng bắt buộc:**
   ```bash
   cd lumreels
   node engine/fontcheck.mjs jobs/<jobId>/scene
   node engine/preview.mjs jobs/<jobId>/scene -o jobs/<jobId>/preview.jpg
   ```
   - Phải đạt **`FONT OK` (0 cảnh báo)** và mở xem trực tiếp `preview.jpg` kiểm cả 16 khung (không đen khung 0s, không tràn chữ, không đè nét đứt).
5. **Render MP4 phát hành trực tiếp trên Mac:**
   ```bash
   cd lumreels
   node cli.mjs render <jobId> --quality delivery
   ```
   - Chép `lumreels/jobs/<jobId>/out.mp4` sang `videos/tech-de-hieu/TECH-NN-<slug>-22s.mp4` và xoá file tự động trùng tên (nếu có) ở gốc `videos/`.
6. **Đồng bộ `clips/` & ghi nhật ký:**
   ```bash
   node scripts/sync-clips.mjs export <jobId>
   node scripts/sync-clips.mjs status --channel tech-de-hieu
   ```
   - Thêm 1 dòng vào `channels/tech-de-hieu/video-da-lam.md`.
   - Trả về đường dẫn MP4, `preview.jpg` và 1 caption tiếng Anh + hashtag gợi ý để đăng Shorts / Reels / TikTok.
