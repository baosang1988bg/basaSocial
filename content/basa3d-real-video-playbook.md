# Playbook Sản Xuất Video Thật + Split-Screen Bambu Studio cho BASA3D

> **Nguồn nghiên cứu tham chiếu:** Facebook Reel `3Dprintingnovice` (*"3D-Printed Threads Too Tight? Try These Two Slicer Settings"*, ~271K lượt xem, 2K lượt thích, 142 chia sẻ, 7 bình luận, dài ~16–17 giây).  
> **Mục tiêu:** Nhân bản định dạng **Faceless Real-Hands + Split-Screen Bambu Studio** cho kênh **BASA3D** — giữ trọn độ tin cậy xúc giác (tactile proof) của video thật, đồng thời tự động hóa 90% khâu hậu kỳ qua [build-real-reel.mjs](../scripts/build-real-reel.mjs) và khắc phục triệt để lỗi bị che chữ Safe Zone ở video mẫu.

---

## Phần 1 · Công Thức Cốt Lõi & Quy Chuẩn Quay 1 Buổi Ra 10 Tập

### 1.1. Setup góc quay cố định (Desk Rig — 0 đồng studio)
- **Nền:** 1 bức tường xám nhạt / trắng mờ phía sau + mặt bàn đen (hoặc thảm cắt xanh đậm/xám) phía dưới. Tuyệt đối không để đồ lặt vặt trong khung hình.
- **Ánh sáng:** 1 đèn bàn/đèn mềm chiếu chếch 45° từ phía trên, tránh bóng gắt che chi tiết nhựa.
- **Điện thoại:** Gắn cố định trên chân kẹp, quay dọc **9:16 · 1080p · 30fps (hoặc 60fps)**, khóa lấy nét (AE/AF Lock) vào vùng 2 bàn tay ở giữa khung hình (`y = 35%–70%` chiều cao khung để chừa sẵn vùng chữ trên & phụ đề dưới).
- **Quy ước mã màu đạo cụ (xem tắt tiếng vẫn hiểu ngay):**
  - **Màu nóng (Hồng cánh sen / Đỏ / Cam)** = Bản lỗi / Trước khi sửa.
  - **Màu mát (Xanh lá / Xanh dương BASA)** = Bản chuẩn / Sau khi chỉnh thông số (khớp màu bàn in Bambu Studio).
- **Âm thanh thật (ASMR):** Tắt quạt phòng khi quay, đưa vật gần mic điện thoại để bắt trọn tiếng **vặn kẹt**, **búng ốc xoay tít**, **bẻ support tách rắc**, **cào móng tay**, **bẻ gãy bản in**. Pipeline [build-real-reel.mjs](../scripts/build-real-reel.mjs) sẽ tự động giữ và khuếch đại tiếng ASMR ở beat kết quả (`asmrGain: 1.15`).

### 1.2. Mỗi tập chỉ cần đúng 4 file thô
1. `01_fail.mp4` (`5–6s`): Tay thao tác mẫu màu nóng bị lỗi rõ rệt.
2. `02_slicer.mp4` (`6–8s`): Quay màn hình Bambu Studio `1920×1080` khi click đúng tab & gõ 1–2 thông số (dùng OBS hoặc QuickTime).
3. `03_pass.mp4` (`3–4s`): Tay thao tác mẫu màu mát mượt mà + khoảnh khắc ASMR thỏa mãn.
4. `04_compare.mp4` (`2–3s`, *tùy chọn*): 2 tay giơ song song bản lỗi (trái) và bản chuẩn (phải). Nếu không quay, pipeline tự dùng chế độ `compare-split` ghép đôi `01_fail` & `03_pass`.

### 1.3. Chuẩn dựng tự động (Fix lỗi Safe Zone của video mẫu)
- Video mẫu bị đè chữ vàng lên tên kênh và phụ đề trắng dính vào caption Facebook.
- Khi render qua `node scripts/build-real-reel.mjs <reel.json> --format tiktok|reels|shorts|universal --preview`, toàn bộ **Header vàng**, **thẻ Zoom Bambu Studio viền xanh `#00AE42`**, **khung highlight cam `#E86A17`** và **phụ đề trắng nhảy chữ** đều tự khóa trong vùng an toàn của [social-safe-zones.md](./social-safe-zones.md).
- Thời lượng chuẩn: **16–20 giây** (kết ngắn gọn 2 giây với nhãn `LƯU NGAY · THEO DÕI BASA3D` để tối đa tỷ lệ xem hết và lặp vòng).

---

## Phần 2 · Bộ 10 Kịch Bản Quay Thật Chuẩn Bambu Studio (16–20s/tập)

*(Mọi thông số đều đối chiếu từ Bambu Lab Wiki / bộ tài liệu đã kiểm chứng của BASA3D.)*

---

### Tập 01 · Ren ốc in 3D quá chật? Chỉnh đúng 2 thông số này!
- **Nguồn Wiki:** `https://wiki.bambulab.com/en/software/bambu-studio/xy-hole-contour-compensation`
- **Đạo cụ cần in sẵn (2 màu):** Bu-lông + đai ốc có khía (knurled bolt & nut):
  - **Hồng (lỗi):** Mặc định (`0` / `0`), vặn vào bị kẹt cứng giữa chừng.
  - **Xanh lá (chuẩn):** `X-Y hole = +0,1 mm`, `X-Y contour = -0,1 mm`, búng nhẹ xoay tít hết ren.
- **Đường dẫn Bambu Studio:** `Quality → Precision → X-Y hole compensation (+0.1 mm)` & `X-Y contour compensation (-0.1 mm)`.
- **Kịch bản 7 nhịp (~17,2s):**
  1. `0–2,4s` *(Tay – Hồng)* · Header: `REN ỐC IN 3D QUÁ CHẬT?` · Thoại: *"Ren ốc in 3D vặn mãi bị kẹt cứng?"*
  2. `2,4–4,8s` *(Tay – Hồng tháo ra)* · Header: `NHỰA NỞ LÀM HẸP KHE HỞ` · Thoại: *"Nhựa nóng chảy tràn làm khe ren bị bó sát."*
  3. `4,8–7,1s` *(Slicer Split)* · Header: `QUALITY > PRECISION` · Thoại: *"Vào Quality, mở mục Precision trong Bambu Studio."*
  4. `7,1–9,7s` *(Slicer Zoom + Box cam)* · Header: `01. X-Y HOLE: +0,1 MM` · Sub: `NỚI LỖ ĐAI ỐC BÊN TRONG` · Thoại: *"Một là tăng X-Y Hole lên 0,1 mi li mét."*
  5. `9,7–12,4s` *(Slicer Zoom + Box cam)* · Header: `02. X-Y CONTOUR: -0,1 MM` · Sub: `THU NHẸ VIỀN NGOÀI REN` · Thoại: *"Hai là giảm X-Y Contour về âm 0,1 mi li mét."*
  6. `12,4–15,0s` *(Tay – Xanh lá búng xoay + ASMR)* · Header: `BÚNG NHẸ XOAY TÍT HẾT REN` · Thoại: *"In lại là búng nhẹ một cái xoay tít xuống đáy!"*
  7. `15,0–17,2s` *(So sánh Hồng vs Xanh)* · Header: `LƯU LẠI CHO LẦN IN TỚI` · Badge: `LƯU NGAY · THEO DÕI BASA3D`
- **Caption gợi ý:** In bu-lông, ren vặn hay lỗ chốt cứ kẹt cứng? Đừng vội mài tay — chỉnh đúng `X-Y hole: +0,1 mm` và `X-Y contour: -0,1 mm` trong `Quality → Precision` rồi in thử theo máy & nhựa của bạn nhé! `#in3d #basa3d #bambulab #meoin3d #xycompensation`

---

### Tập 02 · Gỡ support toàn gãy mẫu? Chỉnh 2 chỗ này tách "rắc" sạch bóng!
- **Nguồn Wiki:** `https://wiki.bambulab.com/en/software/bambu-studio/support`
- **Đạo cụ cần in sẵn (2 màu):** Mô hình vòm cong / tay tượng có overhang ~60°:
  - **Đỏ/Hồng (lỗi):** Support `Normal (auto)`, `Top Z = 0,16 mm` — bẻ kìm dính bết, rỗ lởm chởm.
  - **Xanh lá (chuẩn):** `Tree (auto)`, `Top Z distance = 0,24 mm`, `Top interface layers = 2–3`, để nguội hẳn — dùng 2 ngón tay bẻ rơi sạch cả mảng!
- **Đường dẫn Bambu Studio:** `Support → Type: Tree (auto)` · `Top Z distance: 0.24 mm` · `Top interface layers: 2`.
- **Kịch bản 7 nhịp (~18,0s):**
  1. `0–2,5s` *(Tay bẻ support bản hồng dính chặt)* · Header: `GỠ SUPPORT TOÀN GÃY MẪU?` · Thoại: *"Gỡ support mà cứ dính chặt, bẻ là rỗ đáy?"*
  2. `2,5–5,0s` *(Cận cảnh đáy bản hồng rỗ)* · Header: `KHE Z QUÁ SÁT LÀM DÍNH CHẶT` · Thoại: *"Khe Z quá sát khiến support hàn dính vào mẫu."*
  3. `5,0–7,3s` *(Slicer Split)* · Header: `SUPPORT > TREE (AUTO)` · Thoại: *"Vào tab Support, đổi sang dạng cây Tree auto."*
  4. `7,3–10,0s` *(Slicer Zoom + Box cam)* · Header: `01. TOP Z DISTANCE: 0,24 MM` · Sub: `TẠO KHE HỞ TÁCH GỌN` · Thoại: *"Tăng Top Z lên 0,24 đến 0,25 mi li mét."*
  5. `10,0–12,5s` *(Slicer Zoom + Box cam)* · Header: `02. TOP INTERFACE: 2–3 LỚP` · Sub: `ĐỢI NGUỘI HẲN MỚI GỠ` · Thoại: *"Giữ 2 đến 3 lớp đệm, và nhớ đợi nguội hẳn."*
  6. `12,5–15,8s` *(Tay bẻ support xanh kêu "RẮC!" rơi trọn mảng + lật đáy mịn)* · Header: `BẺ 1 TAY TÁCH SẠCH BÓNG` · Thoại: *"Bẻ nhẹ một phát tách gọn sạch trơn!"*
  7. `15,8–18,0s` *(So sánh mặt đáy Hồng vs Xanh)* · Header: `LƯU LẠI ĐỠ TỐN CÔNG MÀI` · Badge: `LƯU NGAY · THEO DÕI BASA3D`
- **Caption gợi ý:** Gỡ support đau tay mà bề mặt vẫn rỗ? Chuyển sang `Tree (auto)` + `Top Z: 0,24 mm` + `2–3 lớp Top interface` và đợi nguội hẳn mới gỡ nhé! `#in3d #basa3d #support #bambulab #meoin3d`

---

### Tập 03 · Mặt trên bản in toàn sọc nhựa? Bật Ironing láng mịn như ép khuôn!
- **Nguồn Wiki:** `https://wiki.bambulab.com/en/software/bambu-studio/parameter/ironing`
- **Đạo cụ cần in sẵn (2 màu):** 2 tấm nắp hộp phẳng `50×50×3 mm`:
  - **Hồng (lỗi):** Tắt Ironing — nghiêng dưới đèn lộ sọc, cà móng tay kêu "rẹt rẹt".
  - **Xanh dương (chuẩn):** Bật Ironing (`Top surfaces`, `Speed: 30 mm/s`, `Flow: 15–20%`, `Spacing: 0,15 mm`) — nghiêng đèn láng mịn, cà móng tay êm ru.
- **Đường dẫn Bambu Studio:** `Quality → Ironing → Ironing type: Top surfaces` · `Ironing speed: 30 mm/s` · `Ironing flow: 15–20%` · `Line spacing: 0.15 mm`.
- **Kịch bản 7 nhịp (~18,0s):**
  1. `0–2,6s` *(Cà móng tay lên bản hồng kêu rẹt rẹt + nghiêng đèn)* · Header: `MẶT TRÊN TOÀN VẾT SỌC?` · Thoại: *"Mặt trên bản in cứ sần sùi, lộ rõ từng đường nhựa?"*
  2. `2,6–5,0s` *(Nghiêng bản hồng cận cảnh)* · Header: `ĐẦU PHUN CHƯA LÀ PHẲNG` · Thoại: *"Chỉ cần bật tính năng ủi phẳng Ironing là khác ngay."*
  3. `5,0–7,3s` *(Slicer Split)* · Header: `QUALITY > IRONING` · Thoại: *"Vào tab Quality, kéo xuống mục Ironing."*
  4. `7,3–10,1s` *(Slicer Zoom + Box cam)* · Header: `01. TYPE: TOP SURFACES` · Sub: `SPEED 30 MM/S · SPACING 0,15` · Thoại: *"Chọn Top surfaces, tốc độ 30, khoảng cách 0,15 mi li mét."*
  5. `10,1–12,6s` *(Slicer Zoom + Box cam)* · Header: `02. IRONING FLOW: 15–20%` · Sub: `TEST MẪU NHỎ TRƯỚC KHI IN LỚN` · Thoại: *"Tăng Ironing Flow lên khoảng 15 đến 20 phần trăm."*
  6. `12,6–15,8s` *(Nghiêng bản xanh dưới đèn bóng mịn + cà móng tay êm ru)* · Header: `LÁNG MỊN NHƯ NHỰA ÉP KHUÔN` · Thoại: *"Nhìn nè, phẳng mịn như nhựa đúc, cào tay im ru!"*
  7. `15,8–18,0s` *(Giơ 2 tấm nghiêng ánh đèn song song)* · Header: `LƯU LẠI LÀM BIỂN TÊN & NẮP HỘP` · Badge: `LƯU NGAY · THEO DÕI BASA3D`
- **Caption gợi ý:** Muốn nắp hộp, móc khóa hay bảng tên in 3D phẳng mịn không sọc? Bật `Ironing` trong `Quality` (Speed `30 mm/s`, Flow `15–20%`, Spacing `0,15 mm`) và test trên miếng nhỏ 5×5 cm trước nha! `#in3d #basa3d #ironing #bambulab #meoin3d`

---

### Tập 04 · Mặt trụ in 3D nổi đường sẹo dọc? Giấu biến mất bằng Scarf Seam!
- **Nguồn Wiki:** `https://wiki.bambulab.com/en/software/bambu-studio/Seam`
- **Đạo cụ cần in sẵn (2 màu):** 2 ống trụ trơn / lọ bút tròn đường kính `35 mm`:
  - **Hồng (lỗi):** Seam mặc định (`Aligned` mặt trước, tắt Scarf) — nổi 1 vệt sẹo dọc từ đáy lên đỉnh.
  - **Xanh lá (chuẩn):** `Seam position: Back` + `Scarf joint seam: Contour` (`Start height: 10%`, giữ `Seam gap: 15%`) — xoay 360° mịn đều.
- **Đường dẫn Bambu Studio:** `Quality → Seam → Seam position: Back` · `Scarf joint seam: Contour`.
- **Kịch bản 7 nhịp (~18,0s):**
  1. `0–2,6s` *(Xoay ống hồng lộ rõ vệt sẹo dọc dưới đèn)* · Header: `MẶT TRỤ NỔI VỆT SẸO DỌC?` · Thoại: *"In bình hay ống trụ cứ nổi nguyên đường sẹo dọc?"*
  2. `2,6–5,0s` *(Ngón tay chỉ vào đường Seam)* · Header: `ĐÓ LÀ ĐƯỜNG NỐI Z-SEAM` · Thoại: *"Đó là điểm nối đầu cuối mỗi lớp, gọi là Seam."*
  3. `5,0–7,5s` *(Slicer Split)* · Header: `QUALITY > SEAM` · Thoại: *"Vào mục Seam, đừng chọn Random kẻo nổi mụn li ti."*
  4. `7,5–10,2s` *(Slicer Zoom + Box cam)* · Header: `01. SEAM POSITION: BACK` · Sub: `HOẶC VẼ BẰNG SEAM PAINTING` · Thoại: *"Đưa Seam về Back hoặc tự vẽ chỗ khuất bằng Seam Painting."*
  5. `10,2–13,0s` *(Slicer Zoom + Box cam)* · Header: `02. SCARF SEAM: CONTOUR` · Sub: `START HEIGHT 10% · GAP 15%` · Thoại: *"Rồi bật Scarf Seam dạng Contour để vát xéo nối mượt lớp."*
  6. `13,0–15,8s` *(Xoay 360° ống xanh + vuốt tay trơn láng)* · Header: `MẶT CONG MỊN ĐỀU 360 ĐỘ` · Thoại: *"Xoay cả vòng gần như không còn thấy vết sẹo nữa!"*
  7. `15,8–18,0s` *(Giơ 2 ống trụ cạnh nhau xoay nhẹ)* · Header: `LƯU LẠI KHI IN BÌNH & TƯỢNG` · Badge: `LƯU NGAY · THEO DÕI BASA3D`
- **Caption gợi ý:** Mặt trụ cứ có sọc sẹo dọc mất thẩm mỹ? Đổi `Seam Position` sang `Back` (hoặc vẽ `Seam Painting`) + bật `Scarf Joint Seam: Contour` (10%) trong Bambu Studio nhé! `#in3d #basa3d #scarfseam #bambulab #meoin3d`

---

### Tập 05 · Đáy bản in bị phình mép (Chân Voi) lắp không lọt rãnh? Chỉnh 1 dòng là khít!
- **Nguồn Wiki:** `https://wiki.bambulab.com/en/software/bambu-studio/parameter/elephant-foot-compensation`
- **Đạo cụ cần in sẵn (2 màu):** Bộ 2 mảnh khớp trượt (nắp trượt / dovetail joint):
  - **Hồng (lỗi):** `Elephant foot = 0 mm` — mép đáy bè ra, đẩy khớp vào bị cấn ngay đầu rãnh.
  - **Xanh lá (chuẩn):** `Elephant foot compensation = 0,15 mm` — đẩy 1 ngón tay trượt vào khớp kêu "tách" êm ru.
- **Đường dẫn Bambu Studio:** `Quality → Precision → Elephant foot compensation (0.15 mm)`.
- **Kịch bản 7 nhịp (~16,5s):**
  1. `0–2,5s` *(Tay đẩy mảnh hồng vào rãnh bị cấn cứng)* · Header: `KHỚP LẮP BỊ CẤN Ở MÉP ĐÁY?` · Thoại: *"Đồ in 3D lắp khớp trượt cứ bị cấn ngay mép đáy?"*
  2. `2,5–5,0s` *(Chỉ cận cảnh gờ bè dưới đáy bản hồng)* · Header: `LỖI CHÂN VOI (ELEPHANT FOOT)` · Thoại: *"Lớp đầu ép nhiệt bị phình mép ra gọi là chân voi."*
  3. `5,0–7,3s` *(Slicer Split)* · Header: `QUALITY > PRECISION` · Thoại: *"Vào Quality, kéo xuống mục Precision."*
  4. `7,3–10,5s` *(Slicer Zoom + Box cam)* · Header: `ELEPHANT FOOT: 0,15 MM` · Sub: `THU GỌN VIỀN LỚP ĐÁY` · Thoại: *"Chỉnh Elephant Foot Compensation lên 0,15 đến 0,2 mi li mét."*
  5. `10,5–14,2s` *(Tay đẩy mảnh xanh trượt êm vào khớp kêu "cạch!" + ASMR)* · Header: `TRƯỢT VÀO KHỚP ÊM RU` · Thoại: *"Mép đáy sắc nét, đẩy nhẹ một ngón tay là khít rịt!"*
  6. `14,2–16,5s` *(Giơ 2 khớp lắp cạnh nhau)* · Header: `LƯU LẠI CHO MẪU LẮP GHÉP` · Badge: `LƯU NGAY · THEO DÕI BASA3D`
- **Caption gợi ý:** Mép đáy bị phình làm khớp trượt lắp không vừa? Đừng ngồi gọt dao rọc giấy — chỉnh `Elephant foot compensation` (`0,15–0,2 mm`) trong `Quality → Precision` là gọn! `#in3d #basa3d #elephantfoot #bambulab #meoin3d`

---

### Tập 06 · Muốn bản in CỨNG GẤP ĐÔI mà không tốn nhựa? Đừng kéo Infill lên 80%!
- **Nguồn Wiki:** `https://wiki.bambulab.com/en/software/bambu-studio/strength` *(Wall loops & Sparse infill pattern)*
- **Đạo cụ cần in sẵn (2 màu — CÙNG trọng lượng ~12g):** 2 thanh móc chữ C thử lực bẻ:
  - **Hồng (lỗi):** `2 Wall loops` + `50% Grid infill` → 2 tay bẻ gãy "RẮC!".
  - **Xanh lá (chuẩn):** `4 Wall loops` + `15% Gyroid infill` → 2 tay gồng hết sức chỉ hơi đàn hồi, KHÔNG gãy!
- **Đường dẫn Bambu Studio:** `Strength → Walls → Wall loops: 4` · `Sparse infill → Pattern: Gyroid (15%)`.
- **Kịch bản 7 nhịp (~18,0s):**
  1. `0–2,4s` *(2 tay bẻ thanh hồng gãy "RẮC!" + ASMR)* · Header: `INFILL 50% VẪN GÃY ĐÔI?` · Thoại: *"Kéo Infill tới 50 phần trăm mà bẻ vẫn gãy?"*
  2. `2,4–4,8s` *(Giơ vết gãy lộ lớp vỏ mỏng dính)* · Header: `ĐỘ CỨNG NẰM Ở LỚP VỎ` · Thoại: *"Vỏ quá mỏng thì nhồi ruột đặc cũng tốn nhựa vô ích."*
  3. `4,8–7,2s` *(Slicer Split)* · Header: `STRENGTH > WALLS & INFILL` · Thoại: *"Vào tab Strength trong Bambu Studio chỉnh 2 chỗ."*
  4. `7,2–10,0s` *(Slicer Zoom + Box cam)* · Header: `01. WALL LOOPS: 4 LỚP` · Sub: `TĂNG VỎ BỀN HƠN NHỒI RUỘT` · Thoại: *"Tăng Wall loops từ 2 lên 3 hoặc 4 lớp vỏ."*
  5. `10,0–12,7s` *(Slicer Zoom + Box cam)* · Header: `02. INFILL: GYROID 15%` · Sub: `KHÔNG CẮT NHAU · BỀN ĐỀU MỌI HƯỚNG` · Thoại: *"Đổi Grid sang Gyroid 15 phần trăm, in êm mà cứng đều."*
  6. `12,7–15,8s` *(2 tay gồng bẻ thanh xanh — KHÔNG gãy!)* · Header: `CÙNG LƯỢNG NHỰA · BẺ KHÔNG GÃY` · Thoại: *"Cùng lượng nhựa mà bẻ cỡ nào cũng không gãy nổi!"*
  7. `15,8–18,0s` *(Giơ thanh hồng gãy đôi vs thanh xanh nguyên vẹn)* · Header: `LƯU LẠI ĐỠ PHÍ NHỰA` · Badge: `LƯU NGAY · THEO DÕI BASA3D`
- **Caption gợi ý:** Muốn đồ in 3D chịu lực mà vẫn tiết kiệm nhựa & thời gian? Tăng `Wall loops` lên `3–4 lớp` và đổi Infill sang `Gyroid 15%` thay vì kéo Grid lên 50–80% nhé! `#in3d #basa3d #gyroid #infill #meoin3d`

---

### Tập 07 · Giấu sạch 100% vân lớp, cầm nhám như đồ công nghiệp? Bật Fuzzy Skin!
- **Nguồn Wiki:** `https://wiki.bambulab.com/en/software/bambu-studio/fuzzy-skin`
- **Đạo cụ cần in sẵn (2 màu):** 2 vỏ tay cầm / cốc mini:
  - **Hồng (mặc định):** Lộ rõ vân lớp và vết Seam bóng dưới đèn.
  - **Xanh lá (hoặc Xám nhám):** Bật `Fuzzy Skin: Contour` — bề mặt sần nhám mịn như vỏ máy ảnh / tay cầm dụng cụ điện, không còn thấy vân lớp!
- **Đường dẫn Bambu Studio:** `Others → Special mode → Fuzzy skin: Contour` (hoặc dùng `Fuzzy Skin Painting` chỉ phủ vùng tay cầm).
- **Kịch bản 7 nhịp (~17,0s):**
  1. `0–2,5s` *(Xoay tay cầm hồng lộ vân lớp bóng)* · Header: `CHÁN VÂN LỚP IN 3D RỒI?` · Thoại: *"Nhìn đồ in 3D cứ lộ sọc lớp kém sang?"*
  2. `2,5–4,8s` *(Cận cảnh vân lớp)* · Header: `1 NÚT BẤM BIẾN THÀNH NHÁM MỜ` · Thoại: *"Bật đúng một tính năng là giấu sạch vân lớp ngay."*
  3. `4,8–7,3s` *(Slicer Split)* · Header: `OTHERS > SPECIAL MODE` · Thoại: *"Vào tab Others, kéo xuống mục Special Mode."*
  4. `7,3–10,6s` *(Slicer Zoom + Box cam)* · Header: `FUZZY SKIN: CONTOUR` · Sub: `HOẶC TÔ VÙNG CẦM BẰNG FUZZY PAINT` · Thoại: *"Chọn Fuzzy Skin dạng Contour cho viền ngoài, hoặc tô đúng chỗ cầm."*
  5. `10,6–14,5s` *(Xoay bản nhám dưới đèn + chà ngón tay nghe tiếng nhám ASMR)* · Header: `SẦN NHÁM SANG NHƯ ĐỒ HÃNG` · Thoại: *"Cầm bám tay, giấu luôn cả đường nối Seam, nhìn như hàng đúc!"*
  6. `14,5–17,0s` *(Giơ 2 tay cầm song song dưới ánh đèn)* · Header: `LƯU LẠI LÀM TAY CẦM & VỎ HỘP` · Badge: `LƯU NGAY · THEO DÕI BASA3D`
- **Caption gợi ý:** Mẹo biến đồ in 3D trông sang như nhựa đúc công nghiệp: bật `Fuzzy Skin → Contour` trong `Others → Special mode` (hoặc vẽ chọn vùng bằng `Fuzzy Skin Painting`)! `#in3d #basa3d #fuzzyskin #bambulab #meoin3d`

---

### Tập 08 · Bản in kéo tơ mạng nhện? Đừng vội phá thông số, sấy nhựa trước!
- **Nguồn Wiki:** `https://wiki.bambulab.com/en/filament-acc/filament/dry-filament` & `stringing-oozing`
- **Đạo cụ cần in sẵn (2 màu — CÙNG 1 FILE G-CODE):** 2 tháp test 2 trụ (Stringing tower):
  - **Hồng/Trắng (nhựa ẩm):** Kéo tơ giăng kín giữa 2 cột (nhìn cực rõ trước nền tối!).
  - **Xanh lá (đã sấy):** Sạch bong không 1 sợi tơ!
- **Thông số chuẩn Bambu Lab Wiki:** Sấy PLA `50–55°C / 8h` · PETG `65°C / 8h` · Cất hộp kín độ ẩm `< 20%`.
- **Kịch bản 7 nhịp (~17,5s):**
  1. `0–2,5s` *(Đưa tháp hồng đầy tơ trước nền đen)* · Header: `BẢN IN KÉO TƠ MẠNG NHỆN?` · Thoại: *"In ra mà tơ nhựa giăng kín như mạng nhện?"*
  2. `2,5–5,0s` *(Bẻ thử sợi nhựa ẩm nghe tách / chỉ cuộn nhựa để ngoài)* · Header: `90% DO NHỰA HÚT ẨM` · Thoại: *"Đừng vội chỉnh lung tung, thủ phạm thường là nhựa ẩm."*
  3. `5,0–7,8s` *(Cảnh thật bỏ cuộn nhựa vào máy sấy / hiện thẻ thông số)* · Header: `01. SẤY NHỰA ĐÚNG NHIỆT` · Sub: `PLA 50–55°C · PETG 65°C (8 GIỜ)` · Thoại: *"Sấy PLA 50 đến 55 độ, PETG 65 độ trong 8 tiếng."*
  4. `7,8–10,6s` *(Cảnh thật bỏ gói hút ẩm + đồng hồ ẩm <20% vào hộp kín)* · Header: `02. CẤT HỘP KÍN < 20% ẨM` · Sub: `TRÁNH ĐỂ TRẦN NGOÀI TRỜI NỒM` · Thoại: *"In xong cất ngay hộp kín có hạt hút ẩm dưới 20 phần trăm."*
  5. `10,6–14,8s` *(Cầm tháp xanh xoay trước nền đen — sạch bong!)* · Header: `CÙNG 1 FILE · SẠCH KHÔNG 1 SỢI TƠ` · Thoại: *"In lại đúng file cũ, sạch tinh tươm không một sợi tơ!"*
  6. `14,8–17,5s` *(Giơ 2 tháp song song trước nền tối)* · Header: `LƯU BẢNG NHIỆT SẤY LẠI NHÉ` · Badge: `LƯU NGAY · THEO DÕI BASA3D`
- **Caption gợi ý:** Trước khi ngồi chỉnh Retraction cả buổi, hãy thử sấy lại cuộn nhựa trước! Chuẩn Bambu Lab Wiki: PLA `50–55°C / 8h`, PETG `65°C / 8h`, bảo quản hộp kín `< 20%` ẩm. `#in3d #basa3d #saynhua #stringing #meoin3d`

---

### Tập 09 · Bản in cong góc bật khỏi bàn? 2 chỉnh nhỏ giữ phẳng lì như thước!
- **Nguồn Wiki:** `https://wiki.bambulab.com/en/knowledge-sharing/printed-model-warping`
- **Đạo cụ cần in sẵn (2 màu):** 2 hộp chữ nhật đáy phẳng góc vuông 90°:
  - **Hồng (lỗi):** Góc cong vểnh lên — đặt lên bàn ấn xuống kêu "cộp cộp cộp" bập bênh!
  - **Xanh lá (chuẩn):** Tắt quạt 3 lớp đầu + bật `Outer brim` + bàn PEI sạch 55–65°C — đặt xuống bàn phẳng lì, ấn không nhúc nhích!
- **Đường dẫn Bambu Studio:** `Filament → Cooling → No cooling for the first: 3 layers` · `Others → Bed adhesion → Brim type: Outer brim only`.
- **Kịch bản 7 nhịp (~18,0s):**
  1. `0–2,5s` *(Ấn góc hộp hồng trên mặt bàn kêu "cộp cộp" bập bênh + ASMR)* · Header: `BẢN IN CONG GÓC BẬP BÊNH?` · Thoại: *"In hộp vuông cứ bị vênh góc, đặt xuống là bập bênh?"*
  2. `2,5–5,0s` *(Nghiêng đáy hộp thấy khe hở ánh sáng)* · Header: `NHỰA NGUỘI QUÁ NHANH KÉO CO` · Thoại: *"Quạt thổi sớm làm lớp dưới nguội nhanh và kéo co góc."*
  3. `5,0–7,4s` *(Slicer Split)* · Header: `FILAMENT > COOLING` · Thoại: *"Chỉnh đúng hai chỗ này trong Bambu Studio."*
  4. `7,4–10,2s` *(Slicer Zoom + Box cam)* · Header: `01. TẮT QUẠT 3 LỚP ĐẦU` · Sub: `NO COOLING FOR FIRST: 3 LAYERS` · Thoại: *"Một là tắt quạt làm mát trong 3 lớp đầu tiên."*
  5. `10,2–12,8s` *(Slicer Zoom + Box cam)* · Header: `02. BẬT OUTER BRIM` · Sub: `KÈM RỬA SẠCH TẤM PEI BẰNG NƯỚC RỬA CHÉN` · Thoại: *"Hai là thêm viền Brim ngoài để ghìm chặt bốn góc."*
  6. `12,8–15,8s` *(Đặt hộp xanh xuống bàn, ấn mạnh từng góc — im phắc phẳng lì!)* · Header: `PHẲNG LÌ KHÔNG MỘT KHE HỞ` · Thoại: *"In xong đặt xuống bàn phẳng lì như thước!"*
  7. `15,8–18,0s` *(Đặt 2 hộp cạnh nhau trên mặt bàn tối)* · Header: `LƯU LẠI KHI IN HỘP GÓC VUÔNG` · Badge: `LƯU NGAY · THEO DÕI BASA3D`
- **Caption gợi ý:** In hộp chữ nhật hay bị cong vênh góc? Tắt quạt 3 lớp đầu (`No cooling for first 3 layers`), bật `Outer brim` và rửa sạch dầu tay trên tấm PEI bằng nước ấm + nước rửa chén nhé! `#in3d #basa3d #warping #bambulab #meoin3d`

---

### Tập 10 · In nhiều màu AMS rác nhựa nặng hơn mẫu? Chỉnh 2 chỗ giảm ngay đống Poop!
- **Nguồn Wiki:** `https://wiki.bambulab.com/en/software/bambu-studio/reduce-wasting-during-filament-change`
- **Đạo cụ quay thật (độ tương phản thị giác cực mạnh):** 1 mô hình 2 màu + 2 đống nhựa xả (poop) thật đặt trên 2 đĩa / bàn tay:
  - **Bên trái (Mặc định):** Đống poop cao ngất (hệ số xả `1,0`, đặt mẫu đứng nhiều lớp đổi màu).
  - **Bên phải (Đã tối ưu):** Đống poop bé hơn rõ rệt (hạ `Multiplier: 0,8`, bật `Flush into objects' infill`, xoay vùng đổi màu xuống thấp giúp giảm tới ~40% nhựa tháp mồi).
- **Đường dẫn Bambu Studio:** `Flushing volumes → Multiplier: 0.8` · `Others → Flush options → Flush into objects' infill`.
- **Kịch bản 7 nhịp (~18,5s):**
  1. `0–2,6s` *(Đổ đống poop khổng lồ xuống bàn cạnh mẫu in bé xíu + ASMR rào rào)* · Header: `RÁC NHỰA AMS NẶNG HƠN MẪU?` · Thoại: *"In nhiều màu AMS mà đống nhựa xả còn to hơn cả mẫu?"*
  2. `2,6–5,0s` *(Nhấc 1 cục poop lên cận cảnh)* · Header: `ĐỪNG ĐỂ MẶC ĐỊNH 1,0` · Thoại: *"Đừng để mặc định nữa, chỉnh nhanh hai chỗ này."*
  3. `5,0–7,6s` *(Slicer Split)* · Header: `FLUSHING VOLUMES` · Thoại: *"Mở bảng Flushing Volumes trên thanh công cụ."*
  4. `7,6–10,4s` *(Slicer Zoom + Box cam)* · Header: `01. MULTIPLIER: 0,8 – 0,9` · Sub: `GIẢM NGAY 10–20% NHỰA XẢ` · Thoại: *"Hạ hệ số xả Multiplier từ 1 xuống 0,8 hoặc 0,9."*
  5. `10,4–13,3s` *(Slicer Zoom + Box cam)* · Header: `02. FLUSH INTO INFILL` · Sub: `XOAY VÙNG ĐỔI MÀU THẤP (-40% THÁP MỒI)` · Thoại: *"Bật xả vào lõi Infill, và xoay vùng đổi màu xuống thấp."*
  6. `13,3–16,2s` *(Đặt 2 đống nhựa xả 2 bên trước & sau — chênh lệch rõ mồn một!)* · Header: `TIẾT KIỆM NHỰA THẤY RÕ` · Thoại: *"Cùng một mẫu mà lượng rác nhựa giảm đi cả khúc!"*
  7. `16,2–18,5s` *(Cận cảnh 2 đống rác + mẫu in ở giữa)* · Header: `LƯU LẠI TRƯỚC KHI IN AMS` · Badge: `LƯU NGAY · THEO DÕI BASA3D`
- **Caption gợi ý:** Xót ruột vì đống rác nhựa (poop) mỗi lần in AMS? Nhớ hạ `Flushing Volumes Multiplier` xuống `0,8–0,9`, bật `Flush into objects' infill` (tránh mẫu vỏ mỏng màu sáng) và xoay vùng đổi màu xuống thấp (giảm tới ~40% tháp mồi)! `#in3d #basa3d #ams #bambulab #meoin3d`

---

## Phần 3 · Lịch Quay Gộp 1 Buổi (Batch Schedule) cho Chủ Shop

| Lô sản xuất | Tập gồm | Thời gian in đạo cụ 2 màu | Thời gian quay thực tế | Lệnh xuất MP4 |
|---|---|---|---|---|
| **Lô A (Ưu tiên test thị trường trước)** | Tập 01 (Ren ốc), Tập 02 (Support), Tập 06 (Bẻ gãy vỏ vs Infill) | ~2,5 giờ (in gộp 1 bàn hồng + 1 bàn xanh) | ~25 phút quay tay + 10 phút quay Bambu Studio | `node scripts/build-real-reel.mjs <dir>/reel.json --format tiktok --preview` |
| **Lô B (Bề mặt & Lắp ghép)** | Tập 03 (Ironing), Tập 04 (Scarf Seam), Tập 05 (Chân voi), Tập 07 (Fuzzy Skin) | ~3 giờ | ~30 phút | `--all-formats` xuất 1 lượt 4 kênh |
| **Lô C (Chống lỗi & AMS)** | Tập 08 (Sấy nhựa), Tập 09 (Chống cong), Tập 10 (Rác AMS) | Tận dụng mẫu lỗi thật sẵn có ở xưởng! | ~25 phút | `--format universal --preview` |

> **Mẹo A/B Test ngay tuần đầu:** Bạn đã có sẵn **Clip 13 dạng hoạt hình giấy cắt dán (`BASA3D-13-bu-kich-thuoc-xy.mp4`)**. Hãy quay **Tập 01 dạng Video Thật** đúng cùng chủ đề rồi đăng cách nhau 5–7 ngày để đo trực tiếp tỷ lệ xem trọn (Completion Rate), lượt Lưu (Saves) và Chia sẻ (Shares) giữa 2 định dạng trên kênh BASA3D!
