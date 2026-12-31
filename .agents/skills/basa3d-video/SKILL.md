---
name: basa3d-video
description: Làm trọn 1 video ngắn cho kênh BASA3D (shop đồ in 3D BASA IN3D) bằng LumReels qua MCP - chọn ý tưởng, viết kịch bản, vẽ cảnh giấy cắt dán (mẫu 011), render MP4. Dùng khi được nhờ "làm video", "video mẹo in 3D", hoặc khi chạy tự động theo lịch.
---

# Video BASA3D bằng LumReels

Đầu vào (có thể thiếu, thiếu thì dùng mặc định):
- chủ đề / nhóm chủ đề - mặc định: "mẹo in 3D"
- format / mẫu - mặc định mới: **`011-story-v2`** (**BASA3D Storytelling 48s — Issue & Blueprint**, xem spec đầy đủ tại `content/format-011-story-v2.md`, cảnh chuẩn: `clips/261210080308-011-1913/scene/index.html`). Chỉ dùng bản ngắn **`011` (25s checklist)** khi chủ shop yêu cầu rõ clip ngắn 25 giây. Không dùng 009, 010, 027 trừ khi chủ shop yêu cầu rõ.
- thời lượng - mặc định: **48 giây** cho format `011-story-v2` (44,7s nội dung 7 hồi + 3,3s outro Sunburst), hoặc 25 giây nếu dùng format ngắn cũ, khung 9:16.

## Format chuẩn mới `011-story-v2` (Ưu tiên mặc định)
- Đọc chi tiết đầy đủ tại `content/format-011-story-v2.md` và copy cấu trúc từ cảnh mẫu chuẩn `clips/261210080308-011-1913/scene/index.html`.
- **Mạch 8 hồi bắt buộc:** `Hook Issue gãy/lỗi ngay 00:01 (banner hiện sẵn từ t=0s)` → `Phản xạ sai & Cái giá` → `Cơ chế "TẠI SAO?" trên nền Blueprint xanh tràn màn hình` → `Ẩn dụ đời thực` → `Giải pháp + Bambu Studio UI click live` → `Ngoại lệ "Nhưng khoan!" + Ảnh thật Polaroid` → `Bảng tổng kết 3 dòng + ghim Bookmark góc phải` → `Outro 3,3s gọn + vòng tia nắng Sunburst`.
- **Thẩm mỹ bắt buộc (đã rút kinh nghiệm duyệt thực tế):**
  - **KHÔNG dùng que chỉ / sợi dây dài** vắt ngang khung hình.
  - **KHÔNG dùng bàn gỗ thừa (`mDesk`)** — thay bằng bóng đổ bầu dục động (`mShadow`) để BASA Mascot lơ lửng, nhún nhảy đàn hồi (`Squash & Stretch`) tự do ngay dưới thanh phụ đề `subBar`.
  - **Safe Zone TikTok 4 cạnh chuẩn:** `translate(68, 118) scale(0.81)` kèm BASA Mascot `0,94×` tại `mY = +295` (Top trống `193 px`, Right trống `176–183 px` né cột icon, Bottom trống `415 px` vừa khít caption không bị trống đáy).
  - **BASA Mascot 8 biểu cảm:** `mSurprised` (`!!` + mồ hôi), `mThinking` (`?`), `mDizzy` (`> <` ngao ngán), `mGenius` (kính tròn vàng + bóng đèn khi giảng Blueprint), `mWorking` (quyết tâm), `mHappy` (`^ ^`), `mExcited` (mắt ngôi sao vàng ở bảng tổng kết), `mWink` + `mSign` + `mSunburst` (outro).

## Bài học từ chủ shop (bắt buộc)
1. Phong cách đã duyệt: **giấy cắt dán, mẫu 011**. Cảnh tham khảo chuẩn mới (có BASA Mascot): `clips/261208085305-011-e46b/scene/index.html`
   (clip 13 "lỗ vít in 3D lắp bị chật"). Nếu chưa có thư mục đó trên máy thì đọc PROMPT.md của job và guidance mẫu 011.
2. **Nhân vật chính bắt buộc: BASA Mascot (cá Basa xanh–trắng)** — thay thế hoàn toàn nhân vật người nam/nữ cũ.
   - Ảnh tham khảo gốc lưu tại: `content/assets/mascot/basa-mascot-sheet-1.jpg`, `basa-mascot-sheet-2.jpg` và `basa-mascot-holding-sign.jpg`.
   - Đặc điểm nhận diện: thân tròn xanh dương (`#1374F6`) + chỏm sáng xanh da trời (`#38B6FF`), mặt & bụng trắng (`#FFFFFF`), vây lưng (`mDorsal`), đuôi chẻ vẫy (`mTail`), 2 vây ngực vỗ (`mFinL`, `mFinR`), đốm xanh má & vây bụng đặc trưng.
   - **Bộ 5 biểu cảm & animation bắt buộc theo nhịp 25 giây:**
     - `0–2,9s` (`mSurprised`): Ngạc nhiên — mắt tròn to, miệng `O`, dấu `!` xanh.
     - `2,9–6,8s` (`mThinking`): Suy nghĩ/bối rối — mắt nhìn lên, dấu `?` xanh lắc lư.
     - `6,8s → lúc thành công` (`mWorking`): Tập trung quyết tâm — nhíu mày dễ thương, tia cam tập trung.
     - `lúc thành công → 20s` (`mHappy`): Vui vẻ rạng rỡ — mắt cười `^ ^`, miệng cười mở, tia xanh, nhảy nảy & vẫy đuôi nhanh.
     - `20–25s` (`mWink` + `mSign`): **Chào kết Holding Sign** — nháy mắt phải `<`, 3 tia cam vàng bên trái, **2 vây ôm bảng logo cá `BASA — 3D —`** bật lên trước bàn!
3. Đã bị loại: mẫu 027 3D (đầu in không giống thật), 010 game pixel (không thể hiện được mẹo), 009 bảng tài chính, và nhân vật người cũ.
4. Hình phải vẽ **đúng vật thật** của nghề in 3D: đầu in (bánh kéo, tản nhiệt, quạt, khối nhiệt, đầu phun), bàn in PEI,
   bản in, cuộn nhựa, hộp sấy, nhiệt kế… Không dùng ẩn dụ chung chung.
   - **Chuẩn tỷ lệ Content-First Hero (bắt buộc):**
     - **Nội dung là nhân vật chính (`0–19,9s`):** Phóng lớn khung ảnh thật (`bsShot` / `realShot`, `~1,48×`) và khung thông số Bambu Studio (`bsUi`, `~1,36×`) hoặc bong bóng cận cảnh lỗi (`bubble`, `~1,46×`) chiếm trọn vùng trung tâm (`y ≈ 920–1390`) để người xem nhìn rõ lỗi thật & thông số ngay trên điện thoại.
     - **Bàn & BASA Mascot thu gọn (`0–19,9s`):** Thu nhóm `el.char` về `0,62×` (dịch xuống `dy = +195`, giữ gọn phần đáy khung) để làm người dẫn chuyện tinh tế, không lấn sân phần minh họa kỹ thuật.
     - **Bật to chào kết (`19,9–25s`):** Ẩn sạch thẻ ảnh thật, UI thông số và đạo cụ trên bàn (như `deskNoz`) trước `20,0s`, đồng thời phóng mượt `el.char` từ `0,62× → 0,94×` (`dy: +195 → 0`) ra trung tâm để BASA Mascot nháy mắt ôm bảng `BASA 3D`.
     - **Thư viện ảnh thật in 3D:** Ưu tiên dùng ảnh thật từ `content/assets/3d-photos/` (đã lưu sẵn 31 ảnh từ Bambu Lab Wiki & Wikimedia CC, xem mục lục `content/assets/3d-photos/README.md`) rồi copy vào `scene/media/`.
     - **Đổi hình & hiện thẻ chỉnh nhanh theo từng Mẹo (bắt buộc):** Không để nguyên ảnh lỗi cũ xuyên suốt các bước mẹo. Khi lời thoại chuyển sang Mẹo 1/2/3, ảnh trái (`realShot`) phải đổi khớp theo bước đó, đồng thời khung phải (`bsQuick` / `bsUi`) phải hiện ngay đúng đường dẫn menu Bambu Studio (đối chiếu Bambu Lab Wiki, có con trỏ click + highlight cam `#E86A17`, như `Filament → Cooling → No cooling: 3 layers`) hoặc thẻ thao tác nhanh. Mọi mũi tên `ar1`/`ar2` phải trỏ đúng mép trên đối tượng mục tiêu (`y ≈ 955–970`), không trỏ vào tọa độ cũ của bàn.
   - **Định dạng Hybrid Bambu Studio UI (ưu tiên cho mọi clip kỹ thuật có chỉnh slicer):**
     - **Bên trái (`bsShot` / `realShot`):** Ảnh chụp/screenshot thật (lưu cục bộ tại `scene/media/*.png|jpg`, tự đồng bộ qua `syncClip` / `sync-clips.mjs`) dán kiểu Polaroid nghiêng nhẹ có băng keo washi, đổi live `Trước → Sau`.
     - **Bên phải (`bsUi`):** Thẻ **Zoom Bambu Studio UI 1:1** nền trắng, nút `Global` & gạch chân tab xanh lá Bambu (`#00AE42`), con trỏ chuột click + vòng sóng, dòng thông số vừa sửa chuyển màu cam Bambu (`#E86A17`) và nhảy giá trị (cỡ chữ `>= 28px`, `Be Vietnam Pro`, vẽ vector cho `✓`/`✕`/`→` thay vì ký tự thiếu glyph).
     - Đặt 2 thẻ từ `y ≈ 920` trở xuống (và dời trang trí mép `dc2`/`dc3`/`dc5` ra khỏi khoảng `y = 900..1420`) để không chạm dòng `"theo dõi BASA3D nhé!"` (`y = 890`) hay viền khung ảnh.
   - **Bắt buộc bọc Safe Zone theo nền tảng (ưu tiên TikTok, xem `content/social-safe-zones.md`):**
     - Mọi nội dung trong `<svg id="sv">` được bọc trong `<g id="safeStage">` (giữ nền giấy vở kẻ ô `#root` + lỗ gáy `#holes` tràn viền 1080×1920) với bảng `SAFE_PRESETS` **căn giữa tuyệt đối tại `cx = 540`** (mặc định **`tiktok`: `translate(119 136) scale(0.78)`** → Tiêu đề, Thẻ MẸO, BASA Mascot & bàn gỗ đứng chính giữa `540 px`, mép trên `y = 223 px` dưới thanh `< Xem trước`, mép phải trống `≥ 167 px` né cột nút Tim/Bình luận/Lưu, mép dưới trống `≥ 462 px` né vùng caption/nhạc).
     - Hỗ trợ chuyển nhanh format qua `?safe=tiktok|reels|shorts|universal|full` hoặc cấu hình `data-safe-zone` trên `#root`.
5. Mỗi clip có **thẻ MẸO** rõ ràng. Mọi con số phải có nguồn từ Bambu Lab Wiki (wiki.bambulab.com) hoặc bảng thông số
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
   `ratio: "9:16"`, `audio: { music: "none", voice: "none", sfx: true }`. Đọc PROMPT trả về. (Mặc định BASA3D **không dùng nhạc nền**, chỉ giọng đọc + SFX.)
4. **Vẽ cảnh**: viết `scene/index.html` theo PROMPT, dựa trên cảnh tham khảo có BASA Mascot của clip 13 (`clips/261208085305-011-e46b/scene/index.html`, copy rồi sửa).
   Viết `brief.json` (chủ đề, mẹo, `sources`) và `scene/audio.json` (KHÔNG có `music`, chỉ `sfx`, CHƯA có lời đọc).
   **Cảnh kết (`20–25s`):** Trượt/ẩn gọn các thẻ phụ (`bsShot`, `bsUi`, bong bóng suy nghĩ) từ `19,95s` và cho `cd3` ra trước `20,0s` để lúc BASA Mascot nháy mắt ôm bảng `BASA 3D` không bị thông số/animation cũ đè phía sau.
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
