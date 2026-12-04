# HANDOFF – BaSaSocial / video BASA3D (cập nhật 04/12/2026, sau khi gộp Mac + Windows)

File này giúp session mới nắm toàn bộ bối cảnh mà không cần đọc lại cuộc trò chuyện cũ. Đọc hết file trước khi làm gì.

## 1. Bối cảnh
- **Chủ project:** Sang, chủ shop đồ in 3D **BASA IN3D**, kênh **BASA3D** (TikTok/Facebook). Là senior mobile dev (Ionic/Angular/Capacitor/React Native). Luôn trả lời bằng **tiếng Việt**.
- **Máy:** MacBook (macOS, arm64). Project nằm ở `~/Documents/AI00/BaSaSocial`. Repo này được viết ban đầu cho Windows (`E:\AOO\...`, file `.cmd`, `schtasks`), nên khi chạy trên Mac phải đổi đường dẫn.
- **Mục tiêu:** làm video ngắn dọc 9:16, dài 20 giây, dạng **mẹo in 3D** cho kênh BASA3D. Kiến thức lấy từ **Bambu Lab Wiki** (wiki.bambulab.com).

## 2. Công cụ trong project
| Thành phần | Đường dẫn | Ghi chú |
|---|---|---|
| LumReels (tạo video từ mẫu, MIT) | `lumreels/` | Clone từ github.com/lumtekvn/lumreels v0.3.0. Bị gitignore. **Trên Mac CHƯA chạy `npm install`.** Cần Node ≥ 22, ffmpeg, Google Chrome |
| MCP LumReels | `.mcp.json` → `lumreels/mcp/server.mjs` (đường dẫn tương đối) | Tool: list_templates, rewrite_script, create_video, submit_scene, preview_job, render_job, get_job, set_audio… |
| MCP CapCut | `tools/capcut-mcp/` | Chưa `npm install`. Không bắt buộc |
| Skill làm video | `.claude/skills/basa3d-video/SKILL.md` | Đã sửa: mẫu mặc định là **011**, kèm mục "Bài học từ chủ shop" |
| Skill sinh ảnh | `.claude/skills/gpt-image-bridge/` | Gọi qua codex CLI |
| Thư mục xuất video | `lumreels/.env` có `OUTPUT_DIR=../videos` | MP4 tự chép vào `BaSaSocial/videos/` |
| Orchestrator Claude×agy | `server/`, `web/`, README.md | Phần cũ, không liên quan việc làm video |

## 3. Kết quả đến hiện tại: series "Mẹo in 3D", 3 clip, cùng phong cách giấy cắt dán (mẫu 011)
| # | File trong `videos/` | Job LumReels (`lumreels/jobs/`) | Trạng thái | Mẹo |
|---|---|---|---|---|
| 01 | BASA3D-01-dau-in-3D.mp4 | 261203101420-011-de75 | Bản 2, **chờ chủ shop duyệt** | Hình cắt đầu in (bánh kéo, tản nhiệt + quạt, khối nhiệt, đầu phun). Mẹo: máy kín thì mở nắp khi in PLA (PLA mềm từ ~45°C, dễ tắc) |
| 02 | BASA3D-02-chong-cong-venh.mp4 | 261203101421-011-a23c | Bản 2, **chờ chủ shop duyệt** | Bản in cong góc. Mẹo: lau bàn in; tắt quạt 3 lớp đầu; PEI nhám 55–65°C cho PLA; phòng lạnh thì bàn +10°C |
| 03 | BASA3D-03-nhua-am-keo-soi.mp4 | 261203094814-011-6afe | **ĐÃ DUYỆT** | Nhựa ẩm gây kéo sợi. Mẹo: sấy PLA 50–60°C 8 giờ; cất hộp kín + hút ẩm, giữ độ ẩm dưới 20% |

- Kịch bản, lời đọc có mốc thời gian, caption và hashtag của 3 clip: `content/basa3d-series-meo-in-3d.md`
- Nhật ký chủ đề đã làm (để không lặp): `content/video-da-lam.md`
- Cả 3 clip **chưa có lời đọc** (chỉ có nhạc nền và hiệu ứng âm thanh). Lời đọc đã ghi sẵn trong `scene/audio.json` của từng job. Lý do: chỗ render bị chặn mạng tới máy chủ giọng nói.

## 4. Bài học (bắt buộc làm theo)
1. **Phong cách được duyệt:** giấy cắt dán (mẫu 011). File tham khảo: `lumreels/jobs/261203094814-011-6afe/scene/index.html`.
2. **Bị loại:** mẫu 027 3D (hình đầu in không giống thật) và mẫu 010 game pixel (không thể hiện được mẹo). Mẫu 009 là bảng tài chính, không hợp.
3. Hình phải vẽ **đúng vật thật** của nghề in 3D: đầu in, bàn in PEI, bản in, cuộn nhựa, quạt, nhiệt kế… Không dùng ẩn dụ chung chung.
4. Mỗi clip có **thẻ MẸO** rõ ràng. Mọi con số phải có nguồn từ Bambu Lab Wiki hoặc bảng thông số Bambu, ghi trong `brief.json`. Không bịa số liệu.
5. Không lặp mẹo giữa các clip.
6. Chữ số đặt trong font Be Vietnam Pro, không dùng Patrick Hand cho số (fontcheck sẽ cảnh báo). Chữ trên con dấu không được tràn khung.
7. Thẻ kết: "theo dõi BASA3D nhé!" xuất hiện ở 1,5 giây cuối, kèm dải "Lưu lại để thử".

## 5. Việc còn dở (làm theo thứ tự)
1. Hỏi chủ shop đã duyệt bản 2 của clip 01 và 02 chưa. Nếu chưa ưng, hỏi cụ thể chỗ nào để sửa.
2. Cài LumReels trên Mac (chủ shop tự chạy trong Terminal):
   ```bash
   node -v   # cần ≥ 22
   brew install ffmpeg
   cd ~/Documents/AI00/BaSaSocial/lumreels && npm install
   pip3 install edge-tts
   ```
3. Ghép lời đọc (chỉ trộn tiếng, không render lại hình, mỗi clip khoảng 1 phút):
   ```bash
   cd ~/Documents/AI00/BaSaSocial/lumreels
   node cli.mjs audio 261203101420-011-de75 --export
   node cli.mjs audio 261203101421-011-a23c --export
   node cli.mjs audio 261203094814-011-6afe --export
   ```
   Clip 01 và 02 dùng giọng nam "Hải Đăng", clip 03 dùng giọng nữ "Trúc Ly". Không có VieNeu thì tự chuyển sang edge-tts. Trong `job.json`, `audio.voice` đã đặt là `"auto"`, nên lệnh sẽ dùng lời trong `scene/audio.json`.
4. Lên chủ đề cho series tiếp theo, theo phong cách 011. Ví dụ: chọn nhựa PLA, PETG hay TPU; vì sao lớp đầu không bám; sơn đồ in; bao lâu in xong một món; in 3D làm quà tặng.
5. Không bắt buộc: lịch tự động trên Mac. `scripts/auto/*.cmd` chỉ chạy trên Windows, nên trên Mac dùng scheduled task hoặc launchd.
6. Dọn dẹp: chủ shop tự xoá thư mục `_to_delete/` (bản clone lỗi, các file .tgz tạm, job cũ của mẫu 027 và 010).

## 6. Cách làm một clip mới bằng LumReels (đã kiểm chứng)
- Tạo job ở chế độ thủ công:
  `node cli.mjs make --template 011 --content <file.txt> --duration 20 --mode manual --music auto --voice none --json`
- Viết `jobs/<id>/scene/index.html` theo `jobs/<id>/PROMPT.md` (nên copy clip 03 rồi sửa), viết thêm `scene/audio.json` và `brief.json`.
- Xem trước bằng `node engine/preview.mjs jobs/<id>/scene -o preview.jpg` (lưới 16 khung). Xem một khung cụ thể thì thêm `--frame <giây>`.
- Render: `node cli.mjs render <id> --quality delivery`
- **Lưu ý:** render với `--voice none` trước. Sau đó mới thêm lời đọc vào `audio.json` và đổi `job.json` `audio.voice` thành `"auto"`. Nếu chạy `cli audio` khi job còn để voice "none", lệnh sẽ xoá lời đọc trong `audio.json`.
- Tạo cảnh (scene) cần Claude Code đã đăng nhập (`claude auth login`) hoặc Anthropic key. Không có thì dùng chế độ manual: agent tự viết HTML.

## 6b. Đồng bộ clip qua clips/ + scripts/sync-clips.mjs (Mac ↔ Windows)
- `lumreels/` bị gitignore (là repo git riêng). Vì vậy nguồn clip được chép sang `clips/<jobId>/`, thư mục này có trong git. Chỉ gồm file nhẹ: `job.json`, `brief.json`, `PROMPT.md`, `scene/index.html`, `scene/audio.json`. MP4 không vào git.
- Máy vừa làm hoặc sửa clip:
  ```bash
  node scripts/sync-clips.mjs export <jobId…>   # bỏ trống jobId = mọi job mẫu 011
  git add clips content && git commit -m "..." && git push origin dev
  ```
- Máy kia:
  ```bash
  git pull --no-rebase origin dev
  node scripts/sync-clips.mjs import            # job đã có mà khác nội dung thì bản cũ giữ thành <file>.bak
  cd lumreels && node cli.mjs render <jobId> --quality delivery   # dựng lại MP4
  ```
- Xem job nào có ở đâu: `node scripts/sync-clips.mjs status`.
- Script không bao giờ xoá file.
- **Mac:** remote `origin` là SSH (`git@github.com`). Nếu máy chưa có SSH key cho GitHub thì pull bằng `git pull --no-rebase https://github.com/baosang1988bg/basaSocial.git dev`, còn push cần SSH key hoặc `gh auth login`.

## 7. Nguồn Bambu Lab Wiki đã dùng
- Printed model warping: https://wiki.bambulab.com/en/knowledge-sharing/printed-model-warping
- Filament drying: https://wiki.bambulab.com/en/filament-acc/filament/dry-filament
- Stringing/oozing: https://wiki.bambulab.com/en/filament-acc/filament/print-quality/stringing-oozing
- Replace hotend: https://wiki.bambulab.com/en/x1/maintenance/replace-hotend
- Heat creep: https://wiki.bambulab.com/en/filament-acc/filament/heat-creep
- Chamber temperature: https://wiki.bambulab.com/en/software/bambu-studio/chamber-temperature
