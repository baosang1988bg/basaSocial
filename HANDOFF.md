# HANDOFF – BaSaSocial / video BASA3D (cập nhật 04/12/2026, sau khi gộp Mac + Windows)

File này giúp session mới nắm toàn bộ bối cảnh mà không cần đọc lại cuộc trò chuyện cũ. Đọc hết file trước khi làm gì.

## 1. Bối cảnh
- **Chủ project:** Sang, chủ shop đồ in 3D **BASA IN3D**, kênh **BASA3D** (TikTok/Facebook). Là senior mobile dev (Ionic/Angular/Capacitor/React Native). Luôn trả lời bằng **tiếng Việt**.
- **Máy:** 2 máy, đồng bộ qua git (xem 6b).
  - **Windows** (`E:\AOO\BaSaSocial`): máy chính để render bản phát hành. Đã cài đủ LumReels, ffmpeg, VieNeu (giọng Hải Đăng/Trúc Ly), edge-tts.
  - **MacBook** (`~/Documents/AI00/BaSaSocial`): đã cài đủ LumReels (`npm install` + 25 họ font Việt), Node v22, ffmpeg, edge-tts, Chrome; đã đồng bộ `clips/` và dọn `_to_delete/`, `_claude_tmp/`. Bản MP4 cũ 20s trên Mac đã tách sang `videos/_old-20s-mac/`.
- **Mục tiêu:** làm video ngắn dọc 9:16, dài 25 giây (20 giây nội dung + 5 giây kết), dạng **mẹo in 3D** cho kênh BASA3D. Kiến thức lấy từ **Bambu Lab Wiki** (wiki.bambulab.com).

## 2. Công cụ trong project
| Thành phần | Đường dẫn | Ghi chú |
|---|---|---|
| LumReels (tạo video từ mẫu, MIT) | `lumreels/` | Clone từ github.com/lumtekvn/lumreels v0.3.0. Bị gitignore. **Đã cài đủ cả Windows và Mac.** Cần Node ≥ 22, ffmpeg, Google Chrome |
| MCP LumReels | `.mcp.json` → `lumreels/mcp/server.mjs` (đường dẫn tương đối) | Tool: list_templates, rewrite_script, create_video, submit_scene, preview_job, render_job, get_job, set_audio… |
| MCP CapCut | `tools/capcut-mcp/` | Chưa `npm install`. Không bắt buộc |
| Skill làm video | `.claude/skills/basa3d-video/SKILL.md` và `.agents/skills/basa3d-video/SKILL.md` | Đã sửa: mẫu mặc định là **011**, 25s, kèm mục "Bài học từ chủ shop" |
| Skill sinh ảnh | `.claude/skills/gpt-image-bridge/` | Gọi qua codex CLI |
| Thư mục xuất video | `lumreels/.env` có `OUTPUT_DIR=../videos` | MP4 tự chép vào `BaSaSocial/videos/` |
| Orchestrator Claude×agy | `server/`, `web/`, README.md | Phần cũ, không liên quan việc làm video |

## 3. Kết quả đến hiện tại: series "Mẹo in 3D", 3 clip, cùng phong cách giấy cắt dán (mẫu 011)
| # | File trong `videos/` | Job LumReels (`lumreels/jobs/`) | Trạng thái | Mẹo |
|---|---|---|---|---|
| 01 | BASA3D-01-dau-in-3D.mp4 | 261203101420-011-de75 | **ĐÃ DUYỆT** | Hình cắt đầu in (bánh kéo, tản nhiệt + quạt, khối nhiệt, đầu phun). Mẹo: máy kín thì mở nắp khi in PLA (PLA mềm từ ~45°C, dễ tắc) |
| 02 | BASA3D-02-chong-cong-venh.mp4 | 261203101421-011-a23c | **ĐÃ DUYỆT** | Bản in cong góc. Mẹo: lau bàn in; tắt quạt 3 lớp đầu; PEI nhám 55–65°C cho PLA; phòng lạnh thì bàn +10°C |
| 03 | BASA3D-03-nhua-am-keo-soi.mp4 | 261203094814-011-6afe | **ĐÃ DUYỆT** | Nhựa ẩm gây kéo sợi. Mẹo: sấy PLA 50–60°C 8 giờ; cất hộp kín + hút ẩm, giữ độ ẩm dưới 20% |

- Kịch bản, lời đọc có mốc thời gian, caption và hashtag Clip 01–03: `content/basa3d-series-meo-in-3d.md`
- Kịch bản, lời đọc, caption và hashtag Clip 04–12: `content/basa3d-series-clip-04-12.md`
- Kế hoạch nội dung toàn bộ (Clip 04–12, lịch đăng, checklist QA): `content/ke-hoach-noi-dung-basa3d.md`
- Nhật ký chủ đề đã làm (để không lặp): `content/video-da-lam.md`
- 04/12/2026 (chiều): đã dựng xong trọn bộ nguồn **Clip 04 → Clip 12** (9 clip mới, mẫu 011, 25s, 0 lỗi font, đã kiểm ảnh 16 khung hình và tối ưu nhịp thoại không chồng câu) và đồng bộ đầy đủ vào `clips/`. Xem danh sách mã job trong `content/video-da-lam.md`.
- Script render trọn bộ 9 clip trên Windows (có giọng VieNeu Hải Đăng / Trúc Ly): `scripts/auto/render-clip-04-12.cmd`.
- 04/12/2026: cả 3 clip **đã duyệt**, dài 25 giây, có lời đọc VieNeu (01, 02: Hải Đăng; 03: Trúc Ly) và đoạn kết "Chúc bạn in thành công!". Render trên máy Windows. Sẵn sàng đăng.

## 4. Bài học (bắt buộc làm theo)
1. **Phong cách được duyệt:** giấy cắt dán (mẫu 011). File tham khảo: `lumreels/jobs/261203094814-011-6afe/scene/index.html`.
2. **Bị loại:** mẫu 027 3D (hình đầu in không giống thật) và mẫu 010 game pixel (không thể hiện được mẹo). Mẫu 009 là bảng tài chính, không hợp.
3. Hình phải vẽ **đúng vật thật** của nghề in 3D: đầu in, bàn in PEI, bản in, cuộn nhựa, quạt, nhiệt kế… Không dùng ẩn dụ chung chung.
4. Mỗi clip có **thẻ MẸO** rõ ràng. Mọi con số phải có nguồn từ Bambu Lab Wiki hoặc bảng thông số Bambu, ghi trong `brief.json`. Không bịa số liệu.
5. Không lặp mẹo giữa các clip.
6. Chữ số đặt trong font Be Vietnam Pro, không dùng Patrick Hand cho số (fontcheck sẽ cảnh báo). Chữ trên con dấu không được tràn khung.
7. **Không kết cụt.** Giây ~18: dải "Lưu lại để thử" + "theo dõi BASA3D nhé!". Giây 20–25: dải đổi thành "Chúc bạn in thành công!" + câu đọc "Chúc các bạn in thành công! Xem thêm nhiều mẹo hay ở BASA3D nhé." (đọc "Ba Sa Ba Đê", chủ shop đã duyệt).
8. Lời đọc không được chồng câu: xem cảnh báo "lấn sang câu sau" trong `log.txt`, dời mốc `t` trong `audio.json` rồi `node cli.mjs audio <id> --export`.

## 5. Việc còn dở (làm theo thứ tự)
1. Đăng 3 clip đã duyệt (`01`–`03`, bản 25s giọng VieNeu trên máy Windows; caption + hashtag trong `content/basa3d-series-meo-in-3d.md`).
2. Push nhánh `dev` từ Mac lên GitHub, sau đó sang máy Windows chạy `scripts\auto\render-clip-04-12.cmd` để dựng 9 file MP4 bản phát hành giọng **VieNeu (Hải Đăng / Trúc Ly)** cho **Clip 04 → Clip 12**, xem duyệt và đăng theo lịch 4 tuần trong `content/ke-hoach-noi-dung-basa3d.md`.
3. Không bắt buộc: lịch tự động trên Mac. `scripts/auto/*.cmd` chỉ chạy trên Windows (đã cập nhật 25s), trên Mac dùng scheduled task hoặc launchd.
4. Lưu ý dọn file xuất tự động: mỗi lần render, LumReels tự chép thêm file tên `YYYY-MM-DD-011-…mp4` vào `videos/`; đổi tên thành `BASA3D-NN-…mp4` rồi bỏ bản tên tự động.

## 6. Cách làm một clip mới bằng LumReels (đã kiểm chứng)
- Tạo job ở chế độ thủ công:
  `node cli.mjs make --template 011 --content <file.txt> --duration 25 --mode manual --music auto --voice none --json`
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

## 7. Xưởng Đa Kênh Faceless (`channels/`)
- Cấu hình chung: `channels/registry.json` (gồm `basa3d` + 4 kênh Faceless mới tách biệt hoàn toàn: `su-viet-30s`, `what-if-30s`, `con-so-biet-noi`, `tin-nhan-dem`).
- Hồ sơ & kế hoạch 10 tập đầu cho từng kênh: `channels/<slug>/README.md` và `channels/<slug>/video-da-lam.md`.
- Skill đa kênh: `.claude/skills/faceless-channel/SKILL.md` và `.agents/skills/faceless-channel/SKILL.md`.
- Đồng bộ đa kênh: `node scripts/sync-clips.mjs status --channel <slug>` / `export --channel <slug>` / `import --channel <slug>`.
- Render trên Windows theo từng kênh: `scripts\auto\render-channel.cmd <slug>` (với kênh tiếng Anh `what-if-30s`, cài giọng offline 1 lần: `pip install kokoro soundfile`).

## 8. Định dạng Video Thật Tự Quay BASA3D (`real-video` · cập nhật 10/12/2026)
- **Định dạng song song với mẫu `011`:** Quay tay thật (`Faceless Real-Hands`, đạo cụ 2 màu nóng=lỗi / mát=chuẩn, giữ âm thanh ASMR thật) + **Split-Screen Bambu Studio 2 tầng** + 2 lớp chữ chuẩn Safe Zone, thời lượng gọn **16–20 giây**.
- **Skill chính thức:** `.agents/skills/basa3d-real-video/SKILL.md` và `.claude/skills/basa3d-real-video/SKILL.md`.
- **Pipeline dựng tự động:** `scripts/build-real-reel.mjs` (đã test render thực tế trên Mac, hỗ trợ `--format tiktok|reels|shorts|universal`, `--all-formats`, `--safe-guide`, `--preview`, giữ ASMR + trộn VieNeu/Edge-TTS/giọng thu thật + `-14 LUFS`).
- **Playbook & 10 kịch bản quay gộp sẵn:** `content/basa3d-real-video-playbook.md` · Mẫu cấu hình: `templates/basa3d-real-reel/`.
- **Thư mục dự án quay thật:** `projects/basa3d-real/<slug>/` (theo dõi `reel.json` qua git; `raw/` và `.build/` bị gitignore). Tập đầu tiên đã tạo sẵn tại `projects/basa3d-real/real-01-ren-oc-chat/reel.json`.

## 9. Nguồn Bambu Lab Wiki đã dùng
- Printed model warping: https://wiki.bambulab.com/en/knowledge-sharing/printed-model-warping
- Filament drying: https://wiki.bambulab.com/en/filament-acc/filament/dry-filament
- Stringing/oozing: https://wiki.bambulab.com/en/filament-acc/filament/print-quality/stringing-oozing
- Replace hotend: https://wiki.bambulab.com/en/x1/maintenance/replace-hotend
- Heat creep: https://wiki.bambulab.com/en/filament-acc/filament/heat-creep
- Chamber temperature: https://wiki.bambulab.com/en/software/bambu-studio/chamber-temperature
