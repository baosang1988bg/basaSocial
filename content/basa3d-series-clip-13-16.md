# BASA3D – Kịch bản, Lời đọc & Caption Clip 13 → Clip 16 (Series Kỹ thuật · nguồn Bambu Lab Wiki)

4 clip kỹ thuật chuyên sâu mới (mẫu `011`, giấy cắt dán, 9:16, 25 giây) được trích xuất trực tiếp từ tài liệu chính thức của **Bambu Lab Wiki** (`wiki.bambulab.com`), đã kiểm `fontcheck.mjs` đạt **0 lỗi font**, kiểm hình 16 khung và đồng bộ vào `clips/`.

Để render trọn bộ 4 file MP4 giọng **VieNeu (Trúc Ly / Hải Đăng)** trên Windows, chạy:
```cmd
scripts\auto\render-clip-13-16.cmd
```

---

## Clip 13 – Lỗ vít in 3D lắp bị chật? (`261208085305-011-e46b`)
- **File đích:** `videos/BASA3D-13-bu-kich-thuoc-xy.mp4` · **Giọng:** Trúc Ly
- **Nguồn Bambu Lab Wiki:** https://wiki.bambulab.com/en/software/bambu-studio/xy-hole-contour-compensation
- **Lời đọc:** 0,3s "Lỗ vít in 3D lắp mãi không vừa?" · 3,1s "Nhựa nguội co lại khiến lỗ in nhỏ hơn thiết kế." · 6,9s "Mẹo một: chỉnh XY Hole để nới riêng lỗ bên trong." · 10,7s "Mẹo hai: chỉnh XY Contour nếu cần sửa viền ngoài." · 14,3s "Mẹo ba: đo thước kẹp, nhập đúng một nửa độ lệch." · 17,7s "Đường kính sẽ tăng gấp đôi!" · 20,0s "Chúc các bạn in thành công! Xem thêm nhiều mẹo hay ở BASA3D nhé."
- **Caption:**
  > In lỗ bắt ốc M3/M6 hay chốt lắp ghép cứ bị chật? Đừng vội mài tay hay sửa file 3D 👇
  > 1️⃣ Vào Quality → Precision → chỉnh XY Hole Compensation (chỉ nới lỗ bên trong, giữ nguyên viền ngoài)
  > 2️⃣ Chỉnh XY Contour Compensation nếu cần sửa kích thước viền ngoài
  > 3️⃣ Đo thước kẹp rồi nhập đúng 1/2 độ lệch (vì đường kính tăng gấp đôi giá trị bù) và lưu preset dùng lại!
  > #in3d #basa3d #3dprinting #meoin3d #bambulab

---

## Clip 14 – In nhiều màu AMS tốn nhựa thừa? (`261208085305-011-3765`)
- **File đích:** `videos/BASA3D-14-giam-rac-nhua-ams.mp4` · **Giọng:** Hải Đăng
- **Nguồn Bambu Lab Wiki:** https://wiki.bambulab.com/en/software/bambu-studio/reduce-wasting-during-filament-change
- **Lời đọc:** 0,3s "In nhiều màu AMS sao tốn nhiều nhựa thừa?" · 3,1s "Mỗi lần đổi màu, máy cắt sợi và xả sạch nhựa cũ." · 6,9s "Mẹo một: hạ hệ số xả từ 1,0 xuống 0,8 hoặc 0,9." · 10,7s "Mẹo hai: xả vào lõi infill, tránh vỏ mỏng màu sáng." · 14,4s "Mẹo ba: xoay vùng đổi màu thấp hoặc in gộp nhiều bản." · 17,8s "Giảm tới 40 phần trăm tháp mồi!" · 20,0s "Chúc các bạn in thành công! Xem thêm nhiều mẹo hay ở BASA3D nhé."
- **Caption:**
  > In nhiều màu bằng AMS mà đống nhựa xả (poop) còn nặng hơn cả mẫu? Lưu ngay 3 mẹo từ Bambu Lab Wiki 👇
  > 1️⃣ Hạ Flushing Volumes Multiplier từ 1,00 xuống 0,8–0,9 (giảm 10–20% nhựa xả, nhớ in thử kẻo lem màu)
  > 2️⃣ Bật Flush into objects' infill hoặc Flush into object (tránh vỏ mỏng / màu sáng kẻo lộ màu, giữ Prime Tower)
  > 3️⃣ Xoay vùng đổi màu xuống thấp (giảm tới ~40% nhựa tháp mồi) hoặc in gộp nhiều bản trên 1 bàn!
  > #in3d #basa3d #bambulab #ams #meoin3d

---

## Clip 15 – Mặt trụ in 3D có vệt sẹo dọc? (`261208085305-011-a34e`)
- **File đích:** `videos/BASA3D-15-giau-seam-scarf-seam.mp4` · **Giọng:** Trúc Ly
- **Nguồn Bambu Lab Wiki:**
  - https://wiki.bambulab.com/en/software/bambu-studio/Seam
  - https://wiki.bambulab.com/en/filament-acc/filament/print-quality/seam
- **Lời đọc:** 0,3s "Vì sao mặt trụ in 3D hay có vệt sẹo dọc?" · 3,2s "Đó là đường nối Seam ở điểm đầu và cuối mỗi lớp." · 6,9s "Mẹo một: đổi Seam về Back hoặc vẽ Seam Painting, tránh Random." · 10,8s "Mẹo hai: bật Scarf Seam dạng Contour để vát xéo nối lớp từ 10%." · 14,8s "Mẹo ba: giữ Seam Gap 15% cỡ đầu phun cho mép mịn." · 20,0s "Chúc các bạn in thành công! Xem thêm nhiều mẹo hay ở BASA3D nhé."
- **Caption:**
  > In hình trụ hay bình hoa cứ nổi một đường sẹo dọc mặt trước? Chỉnh ngay 3 chỗ này trong Bambu Studio 👇
  > 1️⃣ Đổi Seam Position sang Back hoặc tự vẽ chỗ giấu bằng Seam Painting (tránh Random vì dễ nổi mụn chấm li ti)
  > 2️⃣ Bật Scarf Joint Seam (Contour, start height 10%) để vát xéo đầu–cuối lớp giúp mặt cong phẳng mịn
  > 3️⃣ Giữ Seam Gap mặc định 15% đường kính đầu phun để nhựa dư không đùn cộm mép!
  > #in3d #basa3d #scarfseam #meoin3d #bambulab

---

## Clip 16 – Chọn đầu phun 0,2 · 0,4 hay 0,6 mm? (`261208085305-011-668c`)
- **File đích:** `videos/BASA3D-16-chon-co-dau-phun-thep-toi.mp4` · **Giọng:** Hải Đăng
- **Nguồn Bambu Lab Wiki:** https://wiki.bambulab.com/en/general/filament-guide-material-table
- **Lời đọc:** 0,3s "Chọn đầu phun 0,2, 0,4 hay 0,6 mm?" · 3,2s "Nhựa sợi carbon và phát quang có hạt mài rất nhanh hỏng đầu thường." · 6,9s "Mẹo một: đầu 0,2 mm chỉ in chi tiết, cấm in nhựa carbon, gỗ hay Glow." · 11,0s "Mẹo hai: in PLA-CF hay Glow bắt buộc dùng đầu 0,4 mm thép tôi." · 14,8s "Mẹo ba: nhựa PA-CF hay PET-CF nên lên 0,6 mm thép tôi cho đỡ tắc." · 20,0s "Chúc các bạn in thành công! Xem thêm nhiều mẹo hay ở BASA3D nhé."
- **Caption:**
  > Dùng nhựa sợi Carbon (PLA-CF, PETG-CF) hay nhựa phát quang Glow mà lắp nhầm đầu phun là mòn & tắc ngay ⚠️
  > • 0,2 mm (thép thường): siêu chi tiết cho PLA/ABS — KHÔNG in nhựa CF, gỗ, Glow
  > • 0,4 mm Thép tôi (Hardened Steel): lựa chọn chuẩn cho PLA-CF, PETG-CF, PLA Glow (210–240°C)
  > • 0,6 mm Thép tôi: khuyên dùng cho nhựa kỹ thuật PA-CF, PET-CF để giảm tối đa nguy cơ tắc!
  > #in3d #basa3d #bambulab #nozzle #meoin3d
