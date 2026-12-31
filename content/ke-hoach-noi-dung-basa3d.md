# Kế hoạch nội dung kênh BASA3D (Shop BASA IN3D)

Cập nhật: 04/12/2026  
Nền tảng: TikTok / Facebook Reels (dọc 9:16, 1080×1920)  
Phong cách chuẩn: **LumReels mẫu 011 (giấy cắt dán)** · **25 giây** (20 giây nội dung + 5 giây kết)

---

## 1. Chiến lược 2 trụ cột nội dung

Để kênh vừa kéo lượt xem tự nhiên (tăng Follow / Save) vừa tạo đơn hàng cho shop **BASA IN3D**, nội dung chia làm 2 trụ cột đăng xen kẽ:

1. **Trụ cột A — Series "Mẹo in 3D & Sửa lỗi hay gặp" (Clip 01–08):**
   - Đối tượng: người mới chơi máy in 3D, chủ xưởng nhỏ, người dùng máy Bambu Lab / FDM.
   - Mục tiêu: tạo uy tín chuyên môn, kéo lượt **Lưu video** và **Theo dõi kênh**.
2. **Trụ cột B — Series "Hiểu đúng về đồ in 3D & Đặt in tại BASA IN3D" (Clip 09–12):**
   - Đối tượng: khách hàng mua lẻ, khách đặt in quà tặng / phụ kiện / chi tiết thay thế theo yêu cầu.
   - Mục tiêu: giải đáp câu hỏi khách hay hỏi nhất trước khi chốt đơn, giảm thời gian tư vấn lặp lại và kéo tin nhắn đặt in.

---

## 2. Quy chuẩn sản xuất bắt buộc (mẫu 011)

| Hạng mục | Quy chuẩn |
|---|---|
| Mẫu & tỉ lệ | LumReels mẫu **011** (giấy cắt dán), **9:16** (1080×1920). Không dùng mẫu 009, 010, 027. |
| Nhân vật chính | **BASA Mascot (cá Basa xanh–trắng)** phong cách giấy cắt dán (thay thế hoàn toàn nhân vật nam/nữ cũ; ảnh mẫu tại `content/assets/mascot/`). Có 2 biểu cảm: bối rối/suy nghĩ (`eyesT`) → vui vẻ rạng rỡ (`eyesH`). |
| Nhịp 25 giây | `0–2s`: Hook lỗi thật · `2–18s`: Nguyên nhân + 1–3 thẻ **MẸO** · `18–20s`: Dải *"Lưu lại để thử"* + *"theo dõi BASA3D nhé!"* · `20–25s`: Dải *"Chúc bạn in thành công!"* + lời đọc kết. |
| Hình vẽ | Bắt buộc vẽ **vật thật của nghề in 3D** (đầu in, bàn PEI, bản in, cuộn nhựa, kim thông, cây support, nhiệt kế…). Không dùng ẩn dụ chung chung. |
| Số liệu & nguồn | Mọi con số phải có nguồn từ **Bambu Lab Wiki** (`wiki.bambulab.com`) hoặc TDS chính hãng, ghi URL trong `brief.json` (`sources`). Không có nguồn thì bỏ số, không bịa. |
| Typography | Chữ số bắt buộc dùng **Be Vietnam Pro** (không dùng Patrick Hand cho số). Chữ trong con dấu không tràn khung. |
| Giọng đọc | Luân phiên nam **Hải Đăng** / nữ **Trúc Ly** (VieNeu trên Windows cho bản phát hành; `edge-tts` trên Mac để test nhanh). Câu kết luôn có `say`: `"Chúc các bạn in thành công! Xem thêm nhiều mẹo hay ở Ba Sa Ba Đê nhé."` |
| Tránh chồng thoại | Sau khi trộn tiếng kiểm `log.txt` không có cảnh báo `"lấn sang câu sau"`. |

---

## 3. Tổng quan lộ trình 12 clip

| # | Trụ cột | Chủ đề | Giọng | Trạng thái |
|---|---|---|---|---|
| 01 | A — Mẹo in 3D | Đầu in 3D làm chảy nhựa thế nào + mở nắp khi in PLA | Hải Đăng | **Đã duyệt** (`261203101420-011-de75`) |
| 02 | A — Mẹo in 3D | Bản in bị cong góc (lau bàn, tắt quạt 3 lớp, PEI 55–65°C) | Hải Đăng | **Đã duyệt** (`261203101421-011-a23c`) |
| 03 | A — Mẹo in 3D | Vì sao nhựa bị kéo sợi (nhựa ẩm, sấy PLA 50–60°C 8h) | Trúc Ly | **Đã duyệt** (`261203094814-011-6afe`) |
| **04** | A — Mẹo in 3D | **Vì sao lớp đầu không bám bàn in?** | Hải Đăng | Đã dựng nguồn & kiểm hình (`261204071355-011-bca3`) |
| **05** | A — Mẹo in 3D | **Chọn nhựa PLA, PETG hay TPU?** | Trúc Ly | Đã dựng nguồn & kiểm hình (`261204072130-011-bcdc`) |
| **06** | A — Mẹo in 3D | **Tắc đầu phun: xử lý sao cho đúng?** | Hải Đăng | Đã dựng nguồn & kiểm hình (`261204072130-011-8363`) |
| **07** | A — Mẹo in 3D | **Muốn bản in cứng hơn: tăng Infill hay tăng Vỏ?** | Trúc Ly | Đã dựng nguồn & kiểm hình (`261204072131-011-a798`) |
| **08** | A — Mẹo in 3D | **Gỡ support sạch đẹp, không rỗ mặt đáy?** | Hải Đăng | Đã dựng nguồn & kiểm hình (`261204072131-011-105e`) |
| **09** | B — Hiểu về in 3D | **Vì sao 1 món đồ in 3D mất tới vài tiếng?** | Trúc Ly | Đã dựng nguồn & kiểm hình (`261204072131-011-bcb9`) |
| **10** | B — Hiểu về in 3D | **Đừng để đồ in 3D PLA trong ô tô trời nắng!** | Hải Đăng | Đã dựng nguồn & kiểm hình (`261204072131-011-b971`) |
| **11** | B — Hiểu về in 3D | **Cách xử lý & sơn đồ in 3D hết vân lớp** | Trúc Ly | Đã dựng nguồn & kiểm hình (`261204072132-011-8f83`) |
| **12** | B — Đặt in BASA | **Muốn đặt in 3D làm quà tặng cần gửi gì cho shop?** | Hải Đăng | Đã dựng nguồn & kiểm hình (`261204072133-011-dc40`) |
| **13** | A — Kỹ thuật (Wiki) | **Lỗ vít in 3D lắp bị chật? Chỉnh XY Hole & Contour Compensation** | Trúc Ly | Đã dựng nguồn & kiểm hình (`261208085305-011-e46b`, 0 lỗi font) |
| **14** | A — Kỹ thuật (Wiki) | **In nhiều màu AMS tốn nhựa thừa? 3 mẹo giảm rác nhựa (Poop)** | Hải Đăng | Đã dựng nguồn & kiểm hình (`261208085305-011-3765`, 0 lỗi font) |
| **15** | A — Kỹ thuật (Wiki) | **Mặt trụ in 3D có vệt sẹo dọc? Giấu Seam & bật Scarf Seam** | Trúc Ly | Đã dựng nguồn & kiểm hình (`261208085305-011-a34e`, 0 lỗi font) |
| **16** | A — Kỹ thuật (Wiki) | **Chọn đầu phun 0,2 · 0,4 hay 0,6 mm & Nhựa Carbon bắt buộc Thép tôi** | Hải Đăng | Đã dựng nguồn & kiểm hình (`261208085305-011-668c`, 0 lỗi font) |

---

## 4. Kịch bản khung chi tiết (Clip 04 → Clip 12)

### Clip 04 — Vì sao lớp đầu không bám bàn in?
- **Nhóm:** Trụ cột A · **Giọng:** Hải Đăng · **Không trùng Clip 02** (Clip 02 nói về *cong góc do co nhiệt*; Clip 04 tập trung *bong ngay lớp 1 do dầu tay, cách rửa PEI đúng và chọn sai loại bàn trong slicer*).
- **Hook (0–2s):** *"Vừa in lớp đầu đã bung thành 'mì Ý'?"*
- **Nguyên nhân (2–6s):** Dầu vân tay bám vào rãnh nhám tấm PEI; lau cồn IPA đôi khi chỉ dàn đều lớp dầu chứ không cuốn trôi hẳn.
- **Thẻ MẸO:**
  - **MẸO 1:** Rửa tấm PEI nhám bằng **nước ấm + nước rửa chén** (loại không chất dưỡng ẩm), chà nhẹ bằng miếng rửa mềm rồi lau khô.
  - **MẸO 2:** **Thử nước:** nước đọng giọt rời = còn dầu; nước trải màng đều = đã sạch.
  - **MẸO 3:** Chọn đúng **Textured PEI** trong slicer (máy tự bù độ cao đầu phun **0,04 mm**). *Cảnh báo:* **Cấm dùng Acetone** (hỏng lớp phủ PEI).
- **Vật thật vẽ trên cảnh 011:** Tấm bàn in PEI nhám vàng, dấu vân tay bám dầu, chai nước rửa chén + bọt xà phòng + vòi nước, 2 ô thử giọt nước (đọng giọt vs màng phẳng), bình Acetone gạch chéo đỏ, ô chọn Textured PEI (`-0,04 mm`).
- **Nguồn đối chiếu:** Bambu Lab Wiki — Textured PEI Plate Cleaning Guide & First Layer Not Sticking (`wiki.bambulab.com`).
- **Gợi ý Caption:**
  > In lớp đầu cứ tuột khỏi bàn? Đừng chỉ xịt cồn lên tấm PEI nhám 👇
  > 1️⃣ Rửa bằng nước ấm + nước rửa chén thường (không lotion)
  > 2️⃣ Test nước: trải màng đều là sạch, còn đọng giọt là còn dầu tay
  > 3️⃣ Chọn đúng Textured PEI trong slicer (máy tự bù 0,04 mm) & tuyệt đối không dùng Acetone!
  > #in3d #basa3d #3dprinting #meoin3d #bambulab

---

### Clip 05 — Chọn nhựa PLA, PETG hay TPU?
- **Nhóm:** Trụ cột A · **Giọng:** Trúc Ly
- **Hook (0–2s):** *"Chọn sai loại nhựa, in đẹp mấy cũng sớm hỏng!"*
- **Nội dung & Thẻ MẸO:**
  - **PLA:** dễ in, màu đẹp, nhưng mềm ở **54–57°C** (HDT/Vicat) → hợp mô hình, tượng trưng bày, đồ trong nhà.
  - **PETG:** dai hơn, chịu nhiệt tốt hơn (**~68–71°C**), nên sấy **65–70°C / 8 giờ** → hợp móc treo, giá đỡ, đồ dùng hằng ngày.
  - **TPU:** mềm dẻo đàn hồi, hút ẩm cực nhanh → **bắt buộc sấy 70°C / 8 giờ**, hợp ốp bảo vệ, gioăng, chi tiết chống sốc.
  - *Cảnh báo sấy chung:* Không sấy chung PLA với PETG/TPU ở mức 65–70°C (PLA sẽ mềm dính bết cuộn).
- **Vật thật vẽ trên cảnh 011:** 3 cuộn nhựa dán nhãn PLA / PETG / TPU + 3 món đồ thật tương ứng (tượng nhỏ, giá đỡ/móc, miếng đệm dẻo uốn cong) + biểu tượng nhiệt kế.
- **Nguồn đối chiếu:** Bambu Lab Filament Guide & Filament Drying Recommendations (`wiki.bambulab.com/en/filament-acc/filament/dry-filament`) + TDS Bambu PLA Basic / PETG / TPU.
- **Gợi ý Caption:**
  > Mới chơi in 3D hay muốn đặt in mà phân vân PLA, PETG, TPU? Lưu ngay bảng chọn nhanh 👇
  > • PLA: đẹp, dễ in → đồ trưng bày trong nhà
  > • PETG: dai, chịu nhiệt ~68–71°C → đồ dùng hằng ngày
  > • TPU: mềm dẻo chống sốc (nhớ sấy 70°C / 8 giờ trước khi in!)
  > #in3d #basa3d #pla #petg #tpu #meoin3d

---

### Clip 06 — Tắc đầu phun: xử lý sao cho đúng?
- **Nhóm:** Trụ cột A · **Giọng:** Hải Đăng
- **Hook (0–2s):** *"Máy vẫn chạy đều mà đầu phun không ra sợi nhựa?"*
- **Nội dung & Thẻ MẸO:**
  - **MẸO 1 (Tắc nhẹ):** Nung đầu phun tới nhiệt in (PLA ~**220°C**), dùng **kim thông đầu phun** đẩy lên xuống vài lần rồi thử đùn nhựa.
  - **MẸO 2 (Tắc cặn sâu):** Làm **Cold Pull** (kéo lạnh ở **70–100°C** với PLA hoặc dùng mục *Nozzle Cold Pull Maintenance* trên máy) để lôi sạch cặn cháy.
  - **MẸO 3 (An toàn):** Nếu phải tháo cụm đùn bằng lục giác **H2.0 / H1.5**, luôn **tắt nguồn và rút điện** trước.
- **Vật thật vẽ trên cảnh 011:** Đầu phun cắt lớp bị chấm cặn đen bít đầu, cây kim thông đầu phun mảnh, sợi nhựa kéo ngược ra có đầu cặn đen dính theo, khóa lục giác H2.0 + công tắc nguồn OFF.
- **Nguồn đối chiếu:** Bambu Lab Wiki — Nozzle Clog & Cold Pull Maintenance (`wiki.bambulab.com`).
- **Gợi ý Caption:**
  > Đầu phun tắc đột ngột đừng vội tháo tung máy! Thử theo 2 bước chuẩn hãng trước 👇
  > 1️⃣ Tắc nhẹ: nung ~220°C (PLA) rồi dùng kim thông đầu phun
  > 2️⃣ Tắc sâu / cặn cháy: làm Cold Pull (kéo lạnh ~70–100°C) để kéo sạch cặn ra ngoài
  > ⚠️ Nhớ tắt nguồn rút điện trước khi tháo dây hay cụm đùn!
  > #in3d #basa3d #meoin3d #tacdauphun #bambulab

---

### Clip 07 — Muốn bản in cứng hơn: tăng Infill hay tăng Vỏ?
- **Nhóm:** Trụ cột A · **Giọng:** Trúc Ly
- **Hook (0–2s):** *"Tăng infill lên 80% cho cứng? Vừa tốn nhựa vừa in siêu lâu!"*
- **Nội dung & Thẻ MẸO:**
  - **MẸO 1:** Tăng số lớp vỏ (**Wall loops** từ **2 → 3–4 lớp**) tăng độ chịu lực hiệu quả hơn nhiều so với đẩy % infill lên cao.
  - **MẸO 2:** Đổi kiểu điền từ **Grid** sang **Gyroid**. Đường Grid tự cắt chồng trên cùng 1 lớp → tạo gờ nhựa khiến đầu phun dễ va kêu *cạch cạch* khi in tốc độ cao. Đường **Gyroid** lượn sóng không cắt nhau → êm hơn, bền đều mọi hướng.
- **Vật thật vẽ trên cảnh 011:** Mặt cắt 2 khối hộp in 3D đặt cạnh nhau: khối **Grid** có dấu X chồng nhau + đầu phun va tóe tia cảnh báo; khối **Gyroid** lượn sóng đều mượt + mũi tên chỉ 4 đường vỏ dày xung quanh.
- **Nguồn đối chiếu:** Bambu Lab Wiki — Sparse Infill Patterns (`wiki.bambulab.com`).
- **Gợi ý Caption:**
  > Muốn đồ in 3D cứng cáp mà vẫn tiết kiệm nhựa & thời gian? Đừng chỉ kéo % Infill!
  > ✅ Tăng vỏ (Wall loops) từ 2 lên 3–4 lớp sẽ chịu lực tốt hơn hẳn
  > ✅ Đổi Infill từ Grid sang Gyroid để đầu phun không bị va gờ chồng nhau ở tốc độ cao
  > #in3d #basa3d #infill #gyroid #meoin3d

---

### Clip 08 — Gỡ support sạch đẹp, không rỗ mặt đáy?
- **Nhóm:** Trụ cột A · **Giọng:** Hải Đăng
- **Hook (0–2s):** *"Bẻ support xong gãy luôn cả chi tiết bản in?"*
- **Nội dung & Thẻ MẸO:**
  - **MẸO 1:** Chọn **Tree (auto)** cho mô hình nhiều góc treo phức tạp (ít chạm bề mặt, dễ bẻ).
  - **MẸO 2:** Tăng nhẹ **Top Z distance** từ mặc định **0,20 mm** lên khoảng **0,24–0,25 mm** + đặt **Top interface 2–3 lớp** để đỡ dính chảy vào thân mẫu.
  - **MẸO 3:** Chờ bản in **nguội hẳn** về nhiệt độ phòng rồi mới gỡ — nhựa nguội giòn hơn, tách sạch gọn ở khe hở.
- **Vật thật vẽ trên cảnh 011:** Bản in có nhánh cây Tree support đỡ phần nhô ra, kính lúp phóng to khe hở dọc `0,24 mm` giữa đỉnh support và đáy mẫu, biểu tượng nhiệt kế nguội + kìm cắt bẻ tách gọn.
- **Nguồn đối chiếu:** Bambu Lab Wiki — Support Settings / Top Z Distance (`wiki.bambulab.com`).
- **Gợi ý Caption:**
  > Gỡ support cứ dính chặt, để lại sẹo lởm chởm? Chỉnh nhẹ 3 chỗ này là tách cực đã 👇
  > 1️⃣ Dùng Tree (auto) cho mẫu nhiều góc nhô
  > 2️⃣ Tăng Top Z distance từ 0,20 mm lên ~0,24–0,25 mm + 2–3 lớp Top interface
  > 3️⃣ Đợi nguội hẳn mới bẻ support!
  > #in3d #basa3d #support #meoin3d #3dprinting

---

### Clip 09 — Vì sao 1 món đồ in 3D mất tới vài tiếng?
- **Nhóm:** Trụ cột B · **Giọng:** Trúc Ly
- **Hook (0–2s):** *"Sao 1 món đồ nhỏ xíu mà in 3D mất tới mấy tiếng đồng hồ?"*
- **Nội dung & Thẻ MẸO:**
  - Máy in 3D đắp từng lớp nhựa siêu mỏng từ dưới lên. Với đầu phun chuẩn **0,4 mm**:
    - **0,08 mm:** siêu mịn (tượng nhỏ chi tiết) — **rất lâu**.
    - **0,16 mm:** đẹp, mịn cho đồ trưng bày.
    - **0,20 mm:** chuẩn cân bằng tốc độ & độ mịn.
    - **0,28 mm:** nhanh cho đồ kỹ thuật, ít cần thẩm mỹ.
  - **MẸO:** Dùng **Variable Layer Height** (độ dày lớp biến thiên) — đoạn thẳng in dày cho nhanh, đoạn cong in mỏng cho mịn.
- **Vật thật vẽ trên cảnh 011:** 4 khối bậc thang mặt cắt thể hiện độ dày lớp (`0,08` · `0,16` · `0,20` · `0,28 mm`), đồng hồ bấm giờ tăng dần, kính lúp soi bề mặt mịn.
- **Nguồn đối chiếu:** Bambu Lab Wiki — Layer Height & Variable Layer Height (`wiki.bambulab.com`).
- **Gợi ý Caption:**
  > Nhiều bạn đặt in hay bất ngờ: sao 1 bức tượng bé xíu mà in mất 4–5 tiếng? ⏳
  > Vì máy đắp từng lớp siêu mỏng từ 0,08 mm đến 0,28 mm (với đầu phun 0,4 mm) — lớp càng mỏng càng mịn nhưng số lớp tăng gấp đôi, gấp ba!
  > #in3d #basa3d #basain3d #3dprinting #kienThucIn3D

---

### Clip 10 — Đừng để đồ in 3D PLA trong ô tô trời nắng!
- **Nhóm:** Trụ cột B · **Giọng:** Hải Đăng
- **Hook (0–2s):** *"Để giá đỡ điện thoại in 3D trên taplo ô tô trưa nắng và cái kết..."*
- **Nội dung & Thẻ MẸO:**
  - **Sự thật:** Nhựa **PLA** phổ biến nhất có nhiệt độ biến dạng nhiệt (HDT) chỉ khoảng **54°C**, bắt đầu mềm từ **57–60°C**. Cabin ô tô đỗ ngoài nắng rất dễ vượt **60°C** → món đồ oằn xuống, biến dạng.
  - **MẸO:**
    - Đồ trưng bày trong phòng mát → dùng **PLA** (đẹp, nhiều màu).
    - Đồ để trên **ô tô / ngoài nắng** → chọn **PETG** (HDT **~68–71°C**) hoặc **ABS / ASA** chịu nhiệt cao.
- **Vật thật vẽ trên cảnh 011:** Kính lái ô tô + mặt trời gắt + nhiệt kế vượt 60°C, giá đỡ PLA bị cong oằn, chuyển sang bảng so sánh PLA (`54°C`) vs PETG (`68–71°C`) + giá đỡ cứng cáp.
- **Nguồn đối chiếu:** TDS Bambu PLA Basic (HDT 54°C, Vicat 57°C) & Bambu PETG Basic (HDT 68–71°C) + Bambu Lab Filament Guide.
- **Gợi ý Caption:**
  > Đừng để đồ in 3D bằng nhựa PLA trong ô tô đỗ trời nắng nhé! ☀️
  > PLA bắt đầu biến dạng từ ~54°C và mềm ở 57–60°C. Nếu làm phụ kiện xe hơi hoặc để ngoài trời, hãy chọn PETG hoặc ABS/ASA cho bền!
  > Nhắn BASA3D nếu cần tư vấn chọn đúng nhựa cho món đồ của bạn nhé 👇
  > #in3d #basa3d #basain3d #pla #petg #oto

---

### Clip 11 — Cách xử lý & sơn đồ in 3D hết vân lớp
- **Nhóm:** Trụ cột B · **Giọng:** Trúc Ly
- **Hook (0–2s):** *"Làm sao để món đồ in 3D láng mịn như đồ đúc nhựa?"*
- **Nội dung & Thẻ MẸO (quy trình 3 bước, không bịa thông số):**
  - **Bước 1:** **Chà nhám ướt** từ giấy nhám thô tới nhám mịn (nhúng nước giúp mát bề mặt, tránh ma sát làm nóng chảy nhựa PLA).
  - **Bước 2:** Xịt lớp **sơn lót lấp khe** (Filler Primer) rồi chà nhẹ lại cho phẳng các rãnh lớp nhỏ.
  - **Bước 3:** Tô màu bằng **sơn Acrylic** và xịt thêm lớp **phủ bảo vệ** (mờ hoặc bóng tùy phong cách).
- **Vật thật vẽ trên cảnh 011:** Bề mặt mô hình hiện vân lớp → tờ giấy nhám + khay nước nhỏ → bình xịt sơn lót xám → cây cọ tô màu Acrylic + thành phẩm bóng mịn.
- **Gợi ý Caption:**
  > Muốn mô hình in 3D hết vân lớp, sơn lên mượt như hàng sưu tầm? Nhớ đúng 3 bước:
  > 1️⃣ Chà nhám ướt (từ thô tới mịn, có nước để nhựa không bị nóng chảy)
  > 2️⃣ Xịt sơn lót lấp khe (Filler Primer)
  > 3️⃣ Sơn màu Acrylic + xịt lớp phủ bảo vệ
  > #in3d #basa3d #basain3d #sondoin3d #diy

---

### Clip 12 — Muốn đặt in 3D làm quà tặng cần gửi gì cho shop?
- **Nhóm:** Trụ cột B · **Giọng:** Hải Đăng
- **Hook (0–2s):** *"Không có máy in 3D vẫn tự làm được món quà độc nhất vô nhị!"*
- **Nội dung & Thẻ MẸO (3 thứ cần gửi để báo giá nhanh):**
  - **1) Mẫu / File:** Gửi file **STL / 3MF** hoặc link mẫu miễn phí (MakerWorld, Printables) — chưa có file thì gửi ảnh ý tưởng.
  - **2) Kích thước & Công năng:** Dài–rộng–cao dự kiến và dùng để đâu (trưng bày bàn làm việc, chịu lực hay để ngoài nắng) để shop chọn đúng nhựa.
  - **3) Màu sắc & Thời gian cần nhận:** Chọn màu theo sở thích và báo trước vài ngày vì in đẹp cần thời gian chạy máy.
- **Vật thật vẽ trên cảnh 011:** Thẻ file `.3MF / .STL`, thước dây đo kích thước món đồ, 3 cuộn nhựa nhiều màu, hộp quà mở ra có mô hình in 3D hoàn thiện.
- **Gợi ý Caption:**
  > Muốn đặt in 3D làm quà tặng hay phụ kiện theo ý riêng mà chưa biết bắt đầu từ đâu? Chỉ cần gửi cho BASA IN3D 3 thông tin:
  > 1️⃣ File STL/3MF (hoặc link/ảnh mẫu bạn thích)
  > 2️⃣ Kích thước & mục đích sử dụng
  > 3️⃣ Màu sắc & ngày cần nhận
  > Nhắn tin cho BASA3D để được tư vấn chọn nhựa phù hợp nhé! 🎁
  > #in3d #basa3d #basain3d #quatangin3d #datin3d

---

## 5. Lịch đăng gợi ý (4 tuần — 3 clip/tuần)

Khung giờ đề xuất: **Thứ 2 – Thứ 4 – Thứ 6, lúc 19:00–20:30** (đan xen Trụ cột A kéo view và Trụ cột B chuyển đổi khách shop).

| Tuần | Thứ 2 | Thứ 4 | Thứ 6 |
|---|---|---|---|
| **Tuần 1** *(sẵn sàng)* | Clip 01 — Đầu in 3D & mở nắp PLA | Clip 02 — Chống cong góc bản in | Clip 03 — Nhựa ẩm & kéo sợi |
| **Tuần 2** | Clip 04 — Lớp đầu không bám bàn | Clip 05 — Chọn PLA / PETG / TPU | Clip 09 — Vì sao in 3D mất vài tiếng |
| **Tuần 3** | Clip 06 — Xử lý tắc đầu phun | Clip 10 — Đừng để PLA trong ô tô | Clip 07 — Tăng Vỏ hay tăng Infill |
| **Tuần 4** | Clip 08 — Gỡ support không sẹo | Clip 11 — Sơn đồ in 3D hết vân | Clip 12 — Đặt in 3D làm quà tặng |
| **Tuần 5** *(mới)* | Clip 13 — Bù kích thước XY (lỗ vít chật) | Clip 14 — Giảm rác nhựa nhiều màu AMS | Clip 15 — Giấu vệt sẹo dọc & Scarf Seam |
| **Tuần 6** *(mới)* | Clip 16 — Chọn đầu phun 0,2/0,4/0,6 & Thép tôi | *(Dự kiến Clip 17 — Bảo dưỡng trục Carbon & vít me Z)* | *(Dự kiến Clip 18 — Hiệu chuẩn Flow Dynamics / Flow Rate)* |

---

## 6. Quy trình sản xuất song song Mac ↔ Windows & Checklist QA

### Quy trình chuẩn cho mỗi clip mới
1. **Tạo job & vẽ cảnh (Mac hoặc Windows):**
   ```bash
   cd lumreels
   node cli.mjs make --template 011 --content <file.txt> --duration 25 --mode manual --music auto --voice none --json
   ```
2. Viết `scene/index.html` (copy từ Clip 03 rồi sửa), `brief.json` (có trường `sources`), `scene/audio.json` (nhạc + SFX trước).
3. **Kiểm hình bằng preview 16 khung:**
   ```bash
   node engine/preview.mjs jobs/<jobId>/scene -o jobs/<jobId>/preview.jpg
   ```
4. **Thêm lời đọc vào `scene/audio.json`** + đổi `job.json` → `audio.voice = "auto"` (chỉ đổi sau khi vẽ hình xong; nếu chạy `cli audio` lúc còn `"none"` sẽ bị xoá lời đọc).
5. **Đồng bộ qua Git:**
   ```bash
   node scripts/sync-clips.mjs export <jobId>
   node scripts/sync-clips.mjs status
   git add clips content && git commit -m "Them clip NN ..." && git push origin dev
   ```
6. **Render bản phát hành giọng VieNeu trên Windows:**
   ```bash
   git pull --no-rebase origin dev
   node scripts/sync-clips.mjs import
   cd lumreels && node cli.mjs render <jobId> --quality delivery
   ```

### Checklist QA 8 điểm trước khi duyệt đăng
- [ ] Đúng mẫu **011** (giấy cắt dán), tỉ lệ **9:16**, thời lượng **25 giây**.
- [ ] Hình vẽ là **vật thật ngành in 3D**, không dùng ẩn dụ chung chung.
- [ ] Có **thẻ MẸO** rõ ràng, đọc tốt trên màn hình điện thoại.
- [ ] Mọi con số đều có nguồn **Bambu Lab Wiki / TDS** ghi trong `brief.json` (`sources`).
- [ ] Tất cả chữ số dùng font **Be Vietnam Pro** (không dùng Patrick Hand cho số).
- [ ] Chữ trong con dấu / nhãn không tràn khung, không bị cắt lề.
- [ ] Đoạn kết **20–25s** đổi dải *"Chúc bạn in thành công!"* + câu thoại kết `"…ở Ba Sa Ba Đê nhé."`.
- [ ] Kiểm tra `log.txt` sau khi trộn tiếng: **không có cảnh báo `"lấn sang câu sau"`**.
