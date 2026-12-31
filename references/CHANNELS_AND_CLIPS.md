# Danh sách Kênh & Clip Tham khảo (BaSaSocial)

> Cập nhật lần cuối: `2026-12-10`  
> Tổng hợp toàn bộ các kênh và video mẫu người dùng đã gửi tham khảo để xây dựng phong cách, format và quy trình sản xuất nội dung cho **BASA3D** và hệ thống kênh **BaSaSocial**.

---

## Bảng tổng hợp nhanh (6 kênh · 6 clip)

| # | Ngày gửi | Kênh / Nguồn | Link clip (gốc & canonical) | Chủ đề clip mẫu | Format / Phong cách cốt lõi | Hiệu quả ghi nhận | Ứng dụng trong BaSaSocial |
|---|---|---|---|---|---|---|---|
| **1** | 2026-12-10 | **Creative3DP** | [Share](https://www.facebook.com/share/r/1CURpj7WHX/?mibextid=wwXIfr) · [Reel](https://www.facebook.com/reel/2567437873739313) | *More infill ≠ stronger part* (lớp vỏ / ống rỗng mới chịu lực chính) | Hoạt hình 2D giải thích kỹ thuật, dẫn dắt theo lỗi thực tế → giải thích trực quan bằng nhân vật robot cầm que chỉ (`IS HOLLOW TUBES`), nhịp chậm rãi dễ hiểu | Clip mẫu chuẩn cho mạch kể chuyện (đã tải về `references/creative3dp_2567437873739313.mp4`) | Chuẩn hóa thành **Format `011` Story v2** (`48s`, đưa lỗi thực tế lên trước, nâng cấp biểu cảm BASA Mascot + Safe Zone 4 cạnh) tại `content/format-011-story-v2.md` & `content/basa3d-series-v2-story.md` |
| **2** | 2026-12-10 | **3DMartos - 3D Prints** | [Share](https://www.facebook.com/share/r/1GWF4qTWgd/?mibextid=wwXIfr) · [Reel](https://www.facebook.com/reel/3107486812948650) | Lỗ ốc in 3D bị nhỏ — sửa bằng `X-Y Hole Compensation` | Đồ họa kỹ thuật dạng bản vẽ **Blueprint** + mô phỏng kích thước lỗ giãn nở & thông số slicer rõ nét | Format kỹ thuật sắc nét, dễ đọc trên di động | Dựng demo **Blueprint v2** có TikTok Safe Zone: `videos/tiktok/BASA3D-demo-blueprint-v2-lo-oc-xy-hole-tiktok.mp4` |
| **3** | 2026-12-10 | **3Dprintingnovice** | [Share](https://www.facebook.com/share/r/1FY9Y3XPwW/) · [Reel](https://www.facebook.com/reel/2143314136277076) | *3D-Printed Threads Too Tight?* — chỉnh 2 thông số `X-Y Hole` & `X-Y Contour` | **Video thật tự quay (Faceless Real-Hands)** + đạo cụ 2 màu tương phản (lỗi vs chuẩn) + **Split-Screen Bambu Studio 2 tầng** + ASMR vặn ren, cực gọn `16–17s` | ~`271K` views · `2K` likes · `142` shares · `7` comments | Đóng gói thành quy trình **`basa3d-real-video`** + pipeline `scripts/build-real-reel.mjs` + Playbook 10 tập `content/basa3d-real-video-playbook.md` + Workspace `🎥 Video Thật` trên Book Studio Web |
| **4** | 2026-12-10 | **Đồng Tếu Biên Hòa** *(Saigon Tếu — Stephen Vũ)* | [Reel](https://www.facebook.com/reel/1408444311446022) | Hài độc thoại chơi chữ tiếng Việt (*"Lờ tích cực vs Lờ tiêu cực"*) | Hài độc thoại `15–17s`, thử nghiệm chuyển thể sang **hoạt họa 9:16** (không dùng audio gốc, thay bằng kịch bản gốc + hiệu ứng `*BÍP!*`) | Format ngắn, đánh mạnh punchline ngữ pháp Việt | Đã render 4 bản nháp thử nghiệm 4 phong cách (`077` bút bi, `052` rubber-hose, `045` manga, `011` giấy cắt dán) tại `videos/draft-hai-hoat-hoa/` *(đang chờ chốt style để mở kênh)* |
| **5** | 2026-12-10 | **thachdv.it** | [Reel](https://www.facebook.com/reel/1542378184380192) | *SQL Execution Order* (`SELECT` viết đầu nhưng chạy thứ 5) | **100% Faceless Dark-Mode Motion Graphics** cho dân IT, bố cục 4 tầng (Header → Stage dữ liệu chuyển động → Dòng dẫn 1 câu → Code/CTA), không cần mặt hay giọng đọc | ~`75K` views · `867` likes · `115` shares (tỷ lệ share/like ~`13%`) | Mở kênh mới **Tech Dễ Hiểu / Tech Made Simple** (`channels/tech-de-hieu/`), tạo skill `tech-faceless-video` và dựng EP 01 `videos/tech-de-hieu/TECH-01-what-is-an-api-coffee-shop-22s.mp4` |
| **6** | 2026-12-10 | **Gunapathi S (gp) / Sirpi 3D** (`guna.gunapathi` · `@_sirpi_3d_` · `sirpi3d.in`) | [Share](https://www.facebook.com/share/r/1JUtnECATR/?mibextid=wwXIfr) · [Reel](https://www.facebook.com/reel/1686670462872374) | *Stop drilling out saggy 3D-printed holes* — đổi nóc lỗ tròn ngang thành **45° Teardrop** | **Faceless Dark-Mode 2D CAD/Slicer HUD**: lưới tối + cyan/cam/đỏ/xanh ngọc, góc trên trái hiển thị telemetry giả lập slicer (`Z`, `Layer`, `215°C`, `mm/s`), góc trên phải hiện badge giai đoạn (`LAYER SLICE` → `ANGLE CHECK` → `CALIPER SCAN` → `CAD SKETCH`), không phụ đề thoại dài — đọc qua thông số & nhãn chẩn đoán | `130K` views (grid Reels) · `873` reactions · `47` comments · `26` shares *(các tập cùng format trên kênh đạt `6.2K`–`94K` views)* | **Mới bổ sung** — cực hợp làm nhánh **Dark HUD CAD/Slicer** cho **BASA3D** (đặc biệt vì kênh này chạy đúng mô hình **shop bán đồ in 3D** dùng clip kỹ thuật kéo traffic tự nhiên rồi bán hàng decor/quà tặng) |

---

## Chi tiết kênh mới thêm (#6): Gunapathi S / Sirpi 3D

- **Kênh Facebook:** [Gunapathi S (gp)](https://www.facebook.com/guna.gunapathi) (`1.8K followers` · Reels tab: `https://www.facebook.com/guna.gunapathi/reels/`)
- **Thương hiệu gắn kèm:** **Sirpi 3D** (`sirpi3d.in`, Instagram `@_sirpi_3d_`, `@gunapathi_s`)
- **Clip tham khảo:** [https://www.facebook.com/reel/1686670462872374](https://www.facebook.com/reel/1686670462872374) — *"Stop drilling out saggy 3D-printed holes 🛠️"*
- **Mô hình 2 trụ cột của kênh (rất đáng học cho BASA3D):**
  1. **Trụ cột kéo view (`6.2K` → `130K` views dù kênh chỉ có `1.8K` followers):** Video giáo dục kỹ thuật in 3D & thiết kế CAD dạng **faceless dark-mode 2D HUD / cross-section** (không mặt, không cần quay tay), kết thúc bằng câu hỏi kích bình luận (*"A or B? Comment before the snap"*, *"What clearance do you use?"*) và CTA lưu bài (*"Save this for your next CAD design"*).
  2. **Trụ cột bán hàng (`250`–`562` views):** Clip cầm sản phẩm thật (tượng, đồ decor, quà tặng Noel) kèm CTA đặt hàng (`Order now @ sirpi3d.in` / `DM to order`).
- **Các tập tiêu biểu khác trên cùng kênh:**
  - *Hear tiny pops while printing? Wet filament boiling inside nozzle* (`https://www.facebook.com/reel/3589742431199128/`) — Mặt cắt 2D tối 6 bước + nhấn máy Bambu Lab A1.
  - *A or B? More walls beat more infill* (`https://www.facebook.com/reel/1182439317632305/` — `94K` views) — Hook đố chọn `A or B` trước khi bẻ gãy.
  - *Swap bottom fillets for a 45° chamfer* (`https://www.facebook.com/reel/990728823769133/` — `6.2K` views) — Cùng khung HUD `CAD FILLET R4.0`.
  - *Ever wondered where the filament goes inside a 3D printer?* (`https://www.facebook.com/reel/1171474822120351/` — `75K` views) — Mặt cắt 7 bước từ bánh răng đùn đến đầu phun.
- **Điểm mạnh có thể nhập ngay vào BASA3D:**
  1. **Tận dụng trực tiếp engine HTML/CSS/JS của `tech-de-hieu`:** Phong cách Dark-Mode Grid + Telemetry HUD (`Z: 1.87mm / L:009 · 215°C · 120mm/s`) + Badge bước (`LAYER SLICE` → `ANGLE CHECK` → `CALIPER SCAN` → `CAD SKETCH`) cực kỳ dễ dựng tự động bằng LumReels (HTML/SVG) mà không cần quay phim hay hậu kỳ nặng.
  2. **Tối ưu lượt xem không cần bật tiếng (silent-first):** Người xem lướt mute vẫn hiểu 100% nhờ con số chạy thời gian thực (`5.52 mm`, `SAG: -0.48mm`, `OVERHANG 47°`, `+1.24 mm`).
  3. **Khai thác chủ đề "Mẹo thiết kế CAD cho in 3D" (Design for 3D Printing):** BASA3D hiện chủ yếu làm mẹo slicer/máy in; mở thêm tuyến **CAD cho in 3D** (*lỗ giọt nước 45°*, *vát cạnh 45° Chamfer thay bo tròn Fillet đáy*, *khe hở lắp ghép*) sẽ rất ăn lượt Lưu (Saves).
  4. **Hook tương tác kiểu đố `A hay B?`:** Kiểu *"A hay B? Bình luận trước khi gãy!"* (tập tường vs infill của kênh này đạt `94K` views) kéo comment rất tốt cho thuật toán TikTok/Reels.

---

## Tệp tham khảo lưu cục bộ
- `references/creative3dp_2567437873739313.mp4` — Bản tải về của clip #1 (`Creative3DP`).
