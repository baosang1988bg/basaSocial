---
name: basa3d-real-video
description: Sản xuất trọn bộ video ngắn 9:16 dạng Video Thật Tự Quay (Faceless Real-Hands + Split-Screen Bambu Studio 2 tầng, dài 16–20 giây) cho kênh BASA3D — lập kịch bản quay gộp, hướng dẫn đạo cụ 2 màu, tự động ghép split-screen, 2 lớp chữ chuẩn Safe Zone, giữ tiếng ASMR thật và trộn giọng VieNeu/Edge-TTS hoặc giọng thu thật. Dùng khi người dùng nhờ "làm video thật tự quay", "dựng clip quay tay", "real video BASA3D", hoặc đưa thư mục clip quay thô để dựng.
---

# Video Thật Tự Quay BASA3D (`real-video`)

Định dạng song song với mẫu `011` (giấy cắt dán), tối ưu cho các mẹo in 3D có **bằng chứng xúc giác/thị giác thật (Tactile Proof & ASMR)** như ren ốc kẹt → xoay tít, support dính → tách rắc, bề mặt sọc → láng mịn Ironing, cong góc → phẳng lì, bẻ gãy 2 vỏ vs không gãy 4 vỏ.

## 1. Quy chuẩn bắt buộc (đã chốt từ nghiên cứu Facebook Reel 271K views)
1. **Thời lượng & nhịp cắt:** **16–20 giây** (7 nhịp, mỗi nhịp ~2,2–2,8s), khung dọc `1080×1920` (9:16), `30 fps`, H.264 + AAC `192k`, chuẩn âm lượng `-14 LUFS`.
2. **Bối cảnh quay Desk Rig (Faceless Real-Hands):**
   - Chỉ quay 2 bàn tay + sản phẩm trước **tường xám/trắng trơn + mặt bàn tối**, ánh sáng mềm đều, không đồ thừa.
   - **Mã màu đạo cụ bắt buộc (tắt tiếng vẫn hiểu):** màu nóng (**hồng/đỏ/cam**) = bản lỗi/trước khi sửa; màu mát (**xanh lá/xanh dương BASA**) = bản chuẩn/sau khi sửa (trùng màu bàn in Bambu Studio).
   - **Giữ tiếng thật ASMR:** giữ âm thanh thực tế lúc vặn kẹt, búng ốc xoay, bẻ support, cào móng tay; khuếch đại nhẹ ở beat kết quả (`asmrGain: 1.15`).
3. **Bố cục Split-Screen Bambu Studio 2 tầng:**
   - Tầng trên: Toàn cảnh giao diện Bambu Studio + bàn in PEI.
   - Tầng dưới: Phóng to cực nét panel thông số (`Process > Global > Quality/Strength/Support/Others`) với viền xanh Bambu `#00AE42` + khung highlight cam `#E86A17` (vẽ trước khi scale để bám chính xác cùng 1 dòng trên mọi Safe Zone).
4. **Hệ thống chữ 2 lớp chuẩn Safe Zone (`content/social-safe-zones.md`):**
   - **Lớp trên (Header vàng viền đen + SubHeader nền tối):** Bám sát từng bước để người xem đọc lướt/lưu lại. Không bao giờ để đè vào thanh tên kênh trên cùng.
   - **Lớp dưới (Phụ đề trắng viền đen đậm nhảy cụm 1–2 từ):** Nằm trọn trên vùng caption/giỏ hàng. Beat kết (so sánh 2 mẫu) tắt phụ đề nhảy chữ, chỉ hiện pill `LƯU NGAY · THEO DÕI BASA3D` gọn trong ~2 giây để tối đa tỷ lệ xem hết và lặp vòng.
5. **Trung thực số liệu:** Mọi thông số Bambu Studio bắt buộc có nguồn từ **Bambu Lab Wiki** (`wiki.bambulab.com`) ghi trong trường `sources` của `reel.json`. Không bịa số.

## 2. Tài nguyên & Công cụ chính trong dự án
- **Script dựng tự động:** `scripts/build-real-reel.mjs`
- **Mẫu cấu hình khởi tạo:** `templates/basa3d-real-reel/reel.sample.json` và `templates/basa3d-real-reel/README.md`
- **Playbook & 10 kịch bản quay gộp sẵn:** `content/basa3d-real-video-playbook.md`
- **Thư mục dự án từng tập:** `projects/basa3d-real/<slug>/` (gồm `reel.json` được git theo dõi + thư mục `raw/` bị gitignore chứa clip quay thô)
- **Thư mục xuất MP4:** `videos/real/<format>/<slug>-<format>.mp4`
- **Nhật ký chống lặp chủ đề:** `content/video-da-lam.md` (mục *Series Video Thật Tự Quay*)

## 3. Quy trình thực hiện (khi chủ shop yêu cầu làm 1 tập Video Thật Tự Quay)

### Trường hợp A — Chưa quay (chuẩn bị kịch bản & dự án quay)
1. Đọc `content/video-da-lam.md` và `content/basa3d-real-video-playbook.md` để chọn tập tiếp theo chưa quay (hoặc soạn tập mới dựa trên nguồn Bambu Lab Wiki).
2. Tạo thư mục `projects/basa3d-real/<slug>/` + `raw/`, tạo sẵn file `reel.json` đầy đủ 7 nhịp (lời thoại tiếng Việt ngắn gọn, header vàng, subHeader, nguồn Wiki).
3. Gửi chủ shop checklist quay gọn: **2 đạo cụ cần in (màu nóng/mát) + 3 clip tay (3–4s/clip) + 1 clip quay màn hình Bambu Studio (6–8s)**.

### Trường hợp B — Đã có clip quay thô trong `projects/basa3d-real/<slug>/raw/`
1. Kiểm tra file trong `raw/` bằng `ffprobe` (độ phân giải, thời lượng, có tiếng ASMR không).
2. Cập nhật `reel.json`: chọn mốc cắt `start`/`duration` đẹp nhất cho từng beat, chọn `voiceMode` (`"tts"` giọng Hải Đăng/Trúc Ly, `"file"` giọng chủ shop thu sẵn, hoặc `"original"`), và căn `zoomCrop` + `highlightBox` theo màn hình Bambu Studio thực tế.
3. Chạy kiểm thử kèm Safe Zone + ảnh lưới 8 khung hình:
   ```bash
   node scripts/build-real-reel.mjs projects/basa3d-real/<slug>/reel.json --format tiktok --safe-guide --preview
   ```
4. Xem trực tiếp ảnh `*-preview-grid.png`: kiểm tra **0 lỗi dấu tiếng Việt**, **khung cam bám đúng dòng thông số**, **0 chữ đè vùng đỏ/cam Safe Zone**. Sửa `zoomCrop` / `highlightBox` / `cropOffsetY` nếu cần.
5. Xuất bản phát hành (bỏ `--safe-guide`):
   ```bash
   # Bản ưu tiên TikTok VN
   node scripts/build-real-reel.mjs projects/basa3d-real/<slug>/reel.json --format tiktok --preview

   # Hoặc xuất đồng thời cả 4 kênh (tiktok, reels, shorts, universal)
   node scripts/build-real-reel.mjs projects/basa3d-real/<slug>/reel.json --all-formats --preview
   ```
6. Ghi nhận 1 dòng mới vào bảng **Series Video Thật Tự Quay** trong `content/video-da-lam.md` và báo cáo đường dẫn MP4 + caption + 4–5 hashtag sẵn đăng.
