# BASA3D Trend Radar — Hướng dẫn sử dụng & Săn Trend In 3D

Công cụ chạy nội bộ (zero-dependency Node.js >= 20) giúp **quét đa nguồn**, **thống kê cụm chủ đề**, **chấm điểm Cơ Hội (0–100đ)** và quản lý **Hàng đợi In & Quay** cho kênh in 3D **BASA3D** (đặc biệt tối ưu cho format video ngắn **Less-Voice / ASMR / Trước–Sau**).

---

## 1. Cách khởi chạy nhanh

```bash
npm run trend:radar
```

- Mở trình duyệt tại: **`http://127.0.0.1:7800`**
- Đổi cổng (nếu cần):
  ```bash
  TREND_RADAR_PORT=7810 npm run trend:radar
  ```
- Yêu cầu môi trường:
  - **Node.js >= 20** (không cần `npm install` thêm thư viện).
  - Để quét thêm nguồn **🇨🇳 Trend Trung Quốc (Bilibili)**, cần có `bili` CLI (đã cài sẵn tại `~/.local/bin/bili`). Nếu máy chưa có `bili`, nguồn Printables vẫn chạy bình thường.

---

## 2. Quy trình săn trend chuẩn trong 10 phút / tuần

### Bước 1 — Quét dữ liệu mới nhất
- Mở tab **`📊 Thống Kê & List Sẵn`** → bấm **`⚡ Quét toàn bộ Radar`** (~5 giây).
- Hệ thống sẽ tự động quét song song:
  - **Printables STL (8 bảng cùng lúc):** *Hot 7 ngày, Được in thật nhiều nhất 7 ngày, Fidget & Đồ chơi, Gadgets, Gia dụng, Organizers, Phụ kiện Bambu Lab, Mẫu Test*.
  - **Bilibili Trung Quốc (4 nhóm từ khóa):** `拓竹 热门 模型` (MakerWorld TQ), `3D打印 实用好物` (Gia dụng thực dụng), `3D打印 摆摊 爆款` (Đồ bán chạy), `3D打印 技巧 避坑` (Mẹo nâng cấp kỹ thuật).
  - **MakerWorld China đã nạp:** gộp chung toàn bộ mẫu bạn đã nạp từ `makerworld.com.cn`.

### Bước 2 — Đọc biểu đồ Cụm Chủ Đề & chọn ngách
- Nhìn vào biểu đồ **`📈 Thống kê Cụm Chủ Đề Đang Nóng`**:
  - Thanh màu **cam** = số lượng mẫu Printables STL.
  - Thanh màu **đỏ** = số lượng tín hiệu từ Trung Quốc (Bilibili + MakerWorld CN).
  - Nhãn **`🇨🇳 Sóng TQ`** = chủ đề đó đang bùng nổ ở Trung Quốc (thường đi trước thị trường Việt Nam 2–4 tuần).
- **Bấm thẳng vào 1 cụm** trên biểu đồ để lọc ngay danh sách bên dưới.

### Bước 3 — Lọc mẫu đáng in & quay nhất
- Bật nhanh các nút lọc phía trên danh sách:
  - **`🔥 Chỉ ≥ 75đ`** — lọc ra nhóm Cơ hội cao nhất.
  - **`✅ Thương mại OK`** — bắt buộc bật nếu bạn định **in bán / chạy quảng cáo** (loại bỏ các mẫu ghi `Noncommercial / NC`).
  - **`🧩 Dễ in / Clip ngắn`** — ưu tiên mẫu `No Support`, `Print-in-Place`, thời gian in nhanh (`≤ 90 phút`) hoặc clip kỹ thuật ngắn.
  - **`⭐ Đa bảng`** — mẫu xuất hiện cùng lúc ở từ 2 bảng xếp hạng trở lên (tín hiệu trend thật rất mạnh).
- Có thể chuyển qua lại giữa **`🗂️ Thẻ`** (xem ảnh nhanh) và **`📋 Bảng số liệu`** (so sánh cột Likes / Downloads / In thật / Lưu thật cực nhanh).

### Bước 4 — Đưa vào Hàng đợi In & Quay
- Bấm **`+ Lưu in & quay`** trên bất kỳ mẫu nào (hoặc trong **Top 5 Cơ Hội Đáng Làm Ngay**).
- Sang tab **`🎬 Hàng đợi In & Quay`** để cập nhật:
  - **Trạng thái:** `💡 Ý tưởng mới lưu` → `🖨️ Chuẩn bị / Đang in` → `🎬 Đã in · Chờ quay` → `✅ Đã đăng clip`.
  - **Màu nhựa dự kiến** (ưu tiên màu sáng lì: Matte Trắng / Cam / Vàng / Xanh dương để quay rõ chi tiết).
  - **Hook 2 giây đầu** (cảnh Before/After hoặc tiếng bấm "tách" ASMR đầu tiên).
- Bấm **`📥 Xuất kế hoạch (.md)`** để tải về file Markdown tổng hợp lịch in & quay tuần.

---

## 3. Cách hệ thống chấm Điểm Cơ Hội (0–100đ)

Mỗi thẻ hiển thị 4 ô điểm nhỏ **`🔥 / 🛠️ / 🎬 / ⚖️`** tương ứng 4 trụ cột:

| Trụ cột | Điểm tối đa | Ý nghĩa với Printables / MW CN | Ý nghĩa với Trend Trung Quốc (Bilibili) |
|---|---|---|---|
| **🔥 Độ nóng** | `30đ` | Lượt thích, lượt tải + thưởng xuất hiện **Đa bảng** | Lượt xem thực tế (`1k` → `100k+`) |
| **🛠️ Hành động thật** | `25đ` | Số người **đã in thật (`Makes`)** & tỉ lệ `Makes / Downloads` | **Tỉ lệ `Lưu / Like` (`收藏 / 点赞`)** — tỉ lệ ≥ `1.0×` là nội dung cực kỳ đáng học theo |
| **🎬 Dễ in & Less-Voice** | `30đ` | `No Support`, `Print-in-Place`, `Fidget/ASMR`, công dụng rõ 2s, thời gian in `≤ 90 phút` | Clip ngắn gọn (`≤ 95s`), nhắc trực tiếp MakerWorld / đồ bán chạy / mẹo kỹ thuật |
| **⚖️ Bản quyền** | `15đ` | **Thương mại OK (`15đ`)** · Không rõ (`6đ`) · Phi thương mại NC (`4đ`) | Video tham khảo ý tưởng & cấu trúc (`10đ`) |

---

## 4. Cách nạp hàng loạt mẫu từ MakerWorld China (`makerworld.com.cn`)

Vì `makerworld.com.cn` bật xác minh người thật Cloudflare nên server không tự cào ngầm. Để đưa **20–40 mẫu MakerWorld China** (ít đụng hàng ở Việt Nam) vào chung bảng thống kê:

1. Mở tab **`🔍 Tìm Sâu & Nguồn Mở Rộng`** → bấm 1 trong 10 nút lối tắt **`🇨🇳 MAKERWORLD CHINA`** (vd: *Hot 7 ngày*, *Xả stress `解压`*, *Gia dụng thực dụng `实用`*, *Đồ bán chạy `摆摊`*, *In nguyên khối `一体打印`*).
   - Mẹo: Gõ từ khóa tiếng Việt/Anh (vd: `kẹp túi`, `giá đỡ điện thoại`, `móc khóa`, `nam châm`, `ironing`) rồi bấm **`Tìm MW China 🇨🇳 ↗`** để app tự đổi sang từ khóa tiếng Trung tương ứng.
2. Trên trang `makerworld.com.cn` vừa mở, cuộn xuống 1–2 lần để hiện khoảng 20–40 mẫu.
3. Mở Console trình duyệt (**macOS:** `Option + Cmd + J`, **Windows:** `Ctrl + Shift + J`).
4. Quay lại Trend Radar → bấm nút **`📥 Nạp list MW China`** → bấm **`📋 Copy lệnh lấy list`** → dán vào Console của trang `makerworld.com.cn` và nhấn `Enter`.
5. Dán kết quả vừa copy vào ô nhập của Trend Radar → bấm **`Nạp vào Bảng Thống Kê`**.
   - *(Hoặc đơn giản hơn: dán từng dòng dạng `Tên mẫu | https://makerworld.com.cn/zh/models/...`.)*

---

## 5. Checklist quay nhanh Less-Voice & An toàn nền tảng

### 3 góc quay chuẩn cho người mới (1 điện thoại + 1 tripod + 1 đèn bàn)
1. **Cận tay nghiêng 45°** trên nền tối/xám trơn — quay thao tác dùng sản phẩm & lắp khớp.
2. **Ngang bàn in PEI 30°** — quay 10s đầu phun chạy tua nhanh 6× + cảnh tay bóc mẫu lấy tiếng **"tách" ASMR**.
3. **Macro đèn chiếu xiên 30°** — rọi nghiêng bên hông để làm rõ sự khác biệt bề mặt (Before/After Ironing, độ mịn lớp in).

### Nguyên tắc an toàn bản quyền & tránh bóp view (Unoriginal Content)
- ✅ **Học cấu trúc & nhịp cắt, tự quay 100% nguyên bản** bằng máy in & bàn tay của shop → an toàn tuyệt đối và được thuật toán đẩy view.
- ❌ **Không tải clip người khác cắt lại / lật gương / tắt tiếng ghép nhạc** → dính cờ `Unoriginal / Inauthentic Content` (bóp view toàn kênh) và có nguy cơ ăn gậy bản quyền.
- ⚖️ **Kiểm tra nhãn bản quyền trên thẻ:** chỉ in bán/chạy quảng cáo các mẫu **`✓ Thương mại OK`** hoặc mẫu tự thiết kế; không chạy ads bán nhân vật IP (Disney, Anime, Pokémon...).

---

## 6. Cấu trúc thư mục & API nội bộ

```text
trend-radar/
├── server.mjs           # HTTP server (127.0.0.1:7800) & REST API
├── scanner.mjs          # Quét đa nguồn (Printables 8 bảng + Bilibili TQ + MW CN), chấm điểm & thống kê
├── sources.mjs          # GraphQL Printables tìm sâu, Contests & bộ lối tắt MakerWorld
├── store.mjs            # Lưu trữ Hàng đợi In & Quay + xuất Markdown
├── README.md            # Tài liệu hướng dẫn này
├── data/
│   ├── saved.json       # Danh sách Hàng đợi In & Quay (bền vững)
│   ├── mwcn-imported.json # Các mẫu đã nạp từ MakerWorld China
│   ├── scan-latest.json # Kết quả đợt quét gần nhất (ignored bởi git)
│   └── scan-history.json # Lịch sử tối đa 20 lần quét (ignored bởi git)
└── web/
    ├── index.html
    ├── style.css
    └── app.js
```

### Danh sách API chính
| Method | Endpoint | Chức năng |
|---|---|---|
| `GET` | `/api/health` | Kiểm tra server đang chạy |
| `GET` | `/api/meta` | Danh mục, bảng xếp hạng, lối tắt MakerWorld, danh sách cụm chủ đề |
| `GET` | `/api/scan/latest` | Trả về kết quả quét đa nguồn mới nhất (tự quét nếu chưa có) |
| `POST` | `/api/scan` | Chạy đợt quét đa nguồn mới, tính thống kê & lưu lịch sử |
| `GET` | `/api/scan/history` | Lấy lịch sử các lần quét |
| `POST` | `/api/import-mwcn` | Nạp hàng loạt mẫu từ MakerWorld China (JSON hoặc danh sách dòng) |
| `GET` | `/api/trends?q=...` | Tìm kiếm live trực tiếp trên Printables |
| `GET` | `/api/contests` | Lấy danh sách cuộc thi đang diễn ra trên Printables |
| `GET/POST/PATCH/DELETE` | `/api/saved` | Quản lý Hàng đợi In & Quay |
| `GET` | `/api/saved/export.md` | Xuất toàn bộ Hàng đợi In & Quay thành file Markdown |
