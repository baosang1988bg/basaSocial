# BASA3D – Series Format Mới `011-story-v2` (48 giây · Issue & Blueprint)

Chuẩn format chi tiết: [format-011-story-v2.md](./format-011-story-v2.md)  
Cả 6 tập đều đã dựng hoàn chỉnh (`1080×1920`, `48 giây`, `Safe Zone 0,88×`, BASA Mascot lơ lửng 8 biểu cảm không bàn gỗ, `0` lỗi font, `0` cảnh báo chồng câu, `-14 LUFS`, không nhạc nền) và đồng bộ về `clips/`.

---

## 1. Clip 07-v2 (Golden Reference) – Tăng Infill hay Tăng Vỏ? (`261210080308-011-1913`)
- **File:** `videos/BASA3D-07-v2-tang-vo-hay-infill-48s.mp4` · **Giọng:** Hải Đăng
- **Caption:**
  > Đồ in 3D cứ gãy là bạn kéo Infill lên 100%? Khoan đã — tốn gần 3× nhựa mà chỗ chịu uốn vẫn dễ gãy 👇
  > 📌 Lưu ngay công thức chỉnh trong Bambu Studio:
  > • Chịu uốn / móc treo / giá đỡ → tăng **Wall loops lên 3–4 lớp**
  > • Chịu kẹp nén / bắt vít trực tiếp → **tăng % Infill + Gyroid** (bền đều mọi hướng, không va đầu phun)
  > • In đặc 100% → hiếm khi cần!
  > `#in3d #basa3d #meoin3d #bambustudio #3dprinting`

---

## 2. Clip 04-v2 – Lớp đầu không bám bàn in PEI (`261210101938-011-09d3`)
- **File:** `videos/BASA3D-04-v2-lop-dau-khong-bam-pei-48s.mp4` · **Giọng:** Hải Đăng
- **Caption:**
  > Lớp đầu cứ bung mì tôm khỏi bàn PEI? Đừng chỉ xịt cồn lau qua loa — cồn chỉ dàn mỏng dầu tay ra khắp rãnh nhám thôi 👇
  > 📌 Cách xử lý chuẩn Bambu Lab Wiki:
  > 1️⃣ Rửa tấm PEI bằng **nước ấm + nước rửa chén thường** (tránh loại có lotion dưỡng da)
  > 2️⃣ Test nước: nước trải màng đều là sạch, còn đọng giọt là còn dầu tay
  > 3️⃣ Chọn đúng **Textured PEI Plate** trong slicer (máy tự bù `-0,04 mm`) & **tuyệt đối cấm Acetone**!
  > `#in3d #basa3d #meoin3d #pei #bambulab`

---

## 3. Clip 02-v2 – Bản in cong góc Warping (`261210101938-011-4701`)
- **File:** `videos/BASA3D-02-v2-chong-cong-venh-warping-48s.mp4` · **Giọng:** Trúc Ly
- **Caption:**
  > Bản in 3D bị cong vểnh góc bật khỏi bàn? Đừng kéo nhiệt bàn PLA lên 80°C kẻo đáy chảy bè chân voi mà góc vẫn bung 👇
  > 📌 Lưu ngay 3 bước chống Warping trong Bambu Studio:
  > 1️⃣ **Tắt quạt làm mát 3 lớp đầu** (`No cooling: 3 layers`) để lớp trên không co rút quá gấp
  > 2️⃣ Giữ nhiệt bàn PEI nhám chuẩn **55–65°C** cho PLA
  > 3️⃣ Bật **Outer Brim** ôm chặt góc nhọn & nhớ **chắn gió lùa máy lạnh** (in ABS/ASA nhớ đóng kín cửa)!
  > `#in3d #basa3d #warping #meoin3d #bambustudio`

---

## 4. Clip 03-v2 – Bản in kéo sợi tơ nhện Stringing (`261210101938-011-fdaa`)
- **File:** `videos/BASA3D-03-v2-nhua-am-keo-soi-stringing-48s.mp4` · **Giọng:** Hải Đăng
- **Caption:**
  > Bản in 3D xong phủ đầy mạng nhện tơ nhựa? Khoan hãy kéo Retraction quá dài kẻo hút khí gây tắc đầu phun 👇
  > 📌 Thủ phạm số 1 là **nhựa bị ẩm** (hạt nước sôi ở 210°C đẩy nhựa rỉ ra thành tơ):
  > 1️⃣ Sấy khô nhựa trước khi in (**PLA: 50–55°C trong 8 giờ**, PETG: 65°C / 8 giờ)
  > 2️⃣ Bảo quản cuộn đã mở trong hộp kín hút ẩm **dưới 20%**
  > 3️⃣ Khô rồi vẫn còn ít tơ nhẹ → hạ nhiệt đầu phun **5–10°C** & bật **Wipe while retracting**!
  > `#in3d #basa3d #stringing #saynhua #meoin3d`

---

## 5. Clip 13-v2 – Lỗ vít in 3D lắp bị chật (`261210101938-011-6340`)
- **File:** `videos/BASA3D-13-v2-lo-vit-chat-xy-hole-48s.mp4` · **Giọng:** Trúc Ly
- **Caption:**
  > In lỗ ốc vít 3D ra mà dí mãi không lọt? Đừng vội lấy giũa mài tay hay mở file CAD sửa từng lỗ 👇
  > 📌 Lưu ngay quy tắc bù kích thước trong Bambu Studio (`Quality → Precision`):
  > 1️⃣ Lỗ ốc/chốt lắp bị chật → chỉnh **X-Y hole compensation** (chỉ nới riêng lỗ bên trong)
  > 2️⃣ Viền ngoài/nắp hộp bị chật → chỉnh **X-Y contour compensation**
  > 3️⃣ Đo thước kẹp rồi **nhập đúng 1/2 độ lệch** (vì nới mỗi mép `X` thì đường kính tăng gấp đôi `2X`) & lưu Preset dùng lại!
  > `#in3d #basa3d #xyhole #meoin3d #bambustudio`

---

## 6. Clip 15-v2 – Mặt trụ nổi vệt sẹo dọc Z-Seam (`261210101938-011-978a`)
- **File:** `videos/BASA3D-15-v2-giau-seo-scarf-seam-48s.mp4` · **Giọng:** Hải Đăng
- **Caption:**
  > Bình trụ in 3D nổi nguyên một đường sẹo dọc mặt trước? Đừng vội bấm `Seam position: Random` kẻo nổi mụn rỗ khắp thân 👇
  > 📌 Chỉnh 3 chỗ này trong Bambu Studio (`Quality → Seam`) là bề mặt mịn ngay:
  > 1️⃣ Mẫu trụ tròn / bình hoa → bật **Scarf joint seam: Contour** (`Start height: 10%`) để vát xéo mối nối phẳng lì
  > 2️⃣ Mẫu hộp có góc sắc → đổi **Seam position: Back** hoặc tô **Seam Painting** giấu vào góc khuất
  > 3️⃣ Bỏ `Random` và giữ **Seam gap mặc định 15%** để mép nối không đùn cộm!
  > `#in3d #basa3d #scarfseam #zseam #meoin3d`

---

## 7. Clip 17-v2 (MỚI) – Hướng đặt mẫu in 3D / Layer Orientation (`261210120625-011-c062`)
- **File:** `videos/BASA3D-17-v2-huong-dat-mau-layer-48s.mp4` · **Giọng:** Hải Đăng
- **Caption:**
  > Chốt gài hay móc treo in 3D vừa bấm nhẹ đã gãy tách đôi? Đừng vội tăng Infill — kiểm tra lại **hướng đặt mẫu** ngay 👇
  > 📌 Đồ in 3D giống hệt thớ gỗ: sợi nhựa chạy dọc (XY) cực khỏe, còn mối dán giữa các lớp (Z) là điểm yếu nhất!
  > 1️⃣ Bấm phím **F (Lay on Face)** đặt mẫu nằm ngang theo chiều chịu uốn — bền hơn hẳn mà **không tốn thêm gam nhựa nào**
  > 2️⃣ Nếu đặt ngang tốn quá nhiều support → xoay nghiêng **45°** để cân bằng giữa độ bền và mặt đẹp!
  > `#in3d #basa3d #meoin3d #bambustudio #3dprinting`

---

## 8. Clip 18-v2 (MỚI) – Góc nhô Overhang & Cầu ngang bị chảy xệ (`261210120626-011-d9c2`)
- **File:** `videos/BASA3D-18-v2-goc-nho-overhang-bridge-48s.mp4` · **Giọng:** Trúc Ly
- **Caption:**
  > In gầm cầu ngang hay góc nhô bị võng xệ lởm chởm? Đừng tăng tốc độ qua cho nhanh kẻo càng rũ hơn 👇
  > 📌 Lưu ngay 3 chỉnh chuẩn Bambu Lab Wiki:
  > 1️⃣ Giữ **Wall order: Inner/Outer** (tường trong in trước làm điểm tựa cho tường ngoài bám vào)
  > 2️⃣ Bật **Slow down for overhangs** + giữ quạt làm mát **100%** để sợi nhựa đông cứng tức thì
  > 3️⃣ Góc nhô gắt trên **50°** → hạ chiều cao lớp **0,16 mm** hoặc bật **Tree Support** đỡ gầm!
  > `#in3d #basa3d #overhang #meoin3d #bambustudio`

---

## 9. Clip 19-v2 (MỚI) – Mặt trên bị rỗ lỗ lộ lưới Infill / Pillowing (`261210120626-011-273a`)
- **File:** `videos/BASA3D-19-v2-mat-tren-ro-lo-pillowing-48s.mp4` · **Giọng:** Hải Đăng
- **Caption:**
  > Mặt trên bản in 3D bị thủng lỗ rỗ (Pillowing) lộ cả ô lưới bên dưới? Đừng kéo Infill lên 60% vừa tốn nhựa vừa in siêu lâu 👇
  > 📌 Sửa gọn trong Bambu Studio (`Strength`):
  > 1️⃣ Tăng **Top shell layers lên 4–5 lớp** (độ dày đỉnh tối thiểu `0,8–1,0 mm`)
  > 2️⃣ Giữ Infill nhẹ **15–20% kiểu Gyroid** để đỡ đều mặt trên
  > 3️⃣ Muốn láng mịn như nhựa ép khuôn → bật thêm **Ironing (Top surfaces)** sau khi đã đủ lớp đỉnh!
  > `#in3d #basa3d #pillowing #ironing #meoin3d`

---

## 10. Clip 20-v2 (MỚI) – Mặt ngoài gợn sóng mờ / Ghosting & Ringing (`261210120626-011-5f73`)
- **File:** `videos/BASA3D-20-v2-gon-song-ghosting-ringing-48s.mp4` · **Giọng:** Trúc Ly
- **Caption:**
  > Cạnh chữ nổi hay góc vuông bản in hiện hàng loạt vân gợn sóng mờ (Ringing/Ghosting)? Đừng đổ lỗi nhựa hay hạ lớp 0,08 mm cho lâu 👇
  > 📌 Triệt sạch sóng rung theo chuẩn Bambu Lab Wiki:
  > 1️⃣ Đặt máy trên **bàn thật vững** + kiểm tra **căng dây đai XY**
  > 2️⃣ Chạy lại **Vibration Calibration** (Input Shaper) sau mỗi lần di chuyển máy
  > 3️⃣ Chỉ hạ riêng **Outer wall speed** (`60–100 mm/s`), giữ lõi Infill tốc độ cao để mặt bóng đẹp mà không tăng nhiều giờ in!
  > `#in3d #basa3d #ringing #ghosting #bambulab`

---

## 11. Clip 21-v2 (MỚI) – Bản in cao mảnh bị đầu phun quẹt đổ (`261210120626-011-7ce5`)
- **File:** `videos/BASA3D-21-v2-mau-cao-bi-quet-do-zhop-48s.mp4` · **Giọng:** Hải Đăng
- **Caption:**
  > In mẫu cao mảnh tới 80% thì bị đầu phun quẹt đổ mất sạch 3 tiếng in? Bôi thêm keo dán bàn vẫn đổ nếu không chặn va từ trên đỉnh 👇
  > 📌 Lưu ngay combo chống đổ cho mẫu cao mảnh:
  > 1️⃣ Đổi Infill từ Grid sang **Gyroid** (hết gờ chồng cạ đầu phun) + bật **Z-hop 0,4 mm** nhấc mũi né đỉnh
  > 2️⃣ Thêm **Outer Brim 5–8 mm** bám chắc lên tấm PEI sạch
  > 3️⃣ Dùng máy bàn trượt (**Bambu A1 / A1 mini**) nhớ xoay chiều dài đế **song song trục Y** để chống rung lật!
  > `#in3d #basa3d #zhop #bambulab #meoin3d`

---

## 12. Clip 22-v2 (MỚI · Bambu Lab) – Đáy bản in phình bè chân voi / Elephant's Foot (`261231130235-011-9712`)
- **File:** `videos/BASA3D-22-v2-chan-voi-elephant-foot-48s.mp4` · **Giọng:** Trúc Ly
- **Caption:**
  > Lắp nắp hộp in 3D vừa khít phần trên mà mép đáy cứ cấn phình không lọt? Đừng ngồi lấy dao rọc giấy gọt từng món vừa xấu mép vừa dễ đứt tay 👇
  > 📌 Sửa gọn lỗi Chân voi (Elephant's Foot) chuẩn Bambu Lab Wiki:
  > 1️⃣ Vào **Quality → Precision → Elephant foot compensation** (mặc định Bambu Studio là `0,15 mm`, có thể đo thước kẹp rồi chỉnh `0,15–0,25 mm`)
  > 2️⃣ Giữ nhiệt bàn PLA chuẩn **55–65°C** trên tấm Textured PEI — đừng kéo quá nóng làm mềm đáy
  > 3️⃣ Mẫu chân mảnh chỉ nên tăng nhẹ từng `0,05 mm` để không giảm diện tích bám bàn!
  > `#in3d #basa3d #elephantfoot #bambustudio #meoin3d`

---

## 13. Clip 23-v2 (MỚI · Bambu Lab) – Góc bản in phình cục & hở nét / Flow Dynamics K-Factor (`261231130236-011-0d35`)
- **File:** `videos/BASA3D-23-v2-goc-phinh-flow-dynamics-k-factor-48s.mp4` · **Giọng:** Hải Đăng
- **Caption:**
  > Góc vuông bản in 3D bị phình cục tròn vo còn đầu nét lại hở lỗ? Hạ tốc độ in chậm gấp đôi vẫn bị nếu chưa cân **Flow Dynamics (Pressure Advance)** 👇
  > 📌 Cách cân hệ số K chuẩn Bambu Lab Wiki:
  > 1️⃣ Mở tab **Calibration → Flow Dynamics** trong Bambu Studio để máy tự bù độ trễ áp suất trong vòi phun
  > 2️⃣ Dòng **X1 / A1** có cảm biến tự đo · còn **P1P / P1S**, nhựa trong suốt hoặc đầu phun `0,2 mm` hãy chạy **Manual Calibration** chọn vạch nét nhất
  > 3️⃣ Lưu **K-Factor vào Filament Preset** để dùng mãi cho các mẻ in sau!
  > `#in3d #basa3d #pressureadvance #bambulab #meoin3d`

---

## 14. Clip 24-v2 (MỚI · Snapmaker) – In 2 đầu phun Snapmaker lệch lớp & lem màu (`261231130236-011-d65b`)
- **File:** `videos/BASA3D-24-v2-snapmaker-2-dau-phun-xy-standby-48s.mp4` · **Giọng:** Trúc Ly
- **Caption:**
  > In 2 màu hay support hòa tan trên máy 2 đầu phun **Snapmaker (J1s / Artisan / 2.0 Dual)** mà bị lệch khớp lớp, dính cục lem màu? Đừng tắt chế độ hạ nhiệt đầu chờ kẻo càng rỉ nhựa & tắc heat creep 👇
  > 📌 Combo 3 bước chuẩn Snapmaker Wiki & Luban:
  > 1️⃣ Chạy **Calibration → XY Offset Calibration** trên màn hình cảm ứng (bắt buộc mỗi khi mới lắp hoặc thay hotend)
  > 2️⃣ Luôn giữ **Standby Temperature** trong Snapmaker Luban để hạ nhiệt đầu đang nghỉ
  > 3️⃣ Bật **Prime Tower** trong `Dual Extrusion Helper` để xả sạch nhựa cũ & ổn định áp suất mỗi lần chuyển lượt!
  > `#in3d #basa3d #snapmaker #dualextrusion #meoin3d`
