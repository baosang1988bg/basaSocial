# Kế hoạch Trích lục 150 Sách Hay → Series Video Ngắn (`BaSaSocial`)

> **Mục tiêu:** Biến danh mục 150 đầu sách tiếng Việt tiêu biểu thành hệ thống **Hồ sơ trích lục (`books/dossiers/`)** và **Series video dọc 9:16 (35–45 giây)** nói rõ **những cái hay đắt giá nhất** trong từng quyển sách, sản xuất trực tiếp bằng **LumReels + giọng VieNeu** và quản lý tập trung qua **Book Studio Web UI**.

---

## 1. Nguyên tắc nguồn dữ liệu & bản quyền

1. **Dùng danh mục công khai làm bản đồ chọn sách:** Đồng bộ metadata (tên sách, tác giả, thể loại, mô tả, lượt quan tâm) qua `npm run books:sync`. Không trích xuất hay phân phối lại file EPUB biên tập của LaziBook.
2. **Phân tầng bản quyền rõ ràng (3 mức):**
   - `public-domain` (*Phạm vi công cộng*): Sử Việt cổ, văn hoá phong tục, tùy bút/văn học kinh điển đã hết hạn bảo hộ → đối chiếu trích dẫn ngắn từ nguồn mở (Wikisource tiếng Việt, bản in công cộng).
   - `verify-needed` (*Cần xác minh bản dịch*): Tác phẩm cổ nhưng dịch giả chưa rõ năm mất → viết lại hoàn toàn bằng văn phong phân tích riêng.
   - `review-only` (*Chỉ review / bình luận*): Sách hiện đại, truyện mạng, tác phẩm có bản quyền riêng → **chỉ làm review phân tích ý tưởng & nhân vật** (transformative), không đọc nguyên văn.

---

## 2. Năm Trụ cột Nội dung (từ 150 đầu sách)

| Trụ cột | Số sách | Mẫu LumReels | Giọng VieNeu | Hướng khai thác chính |
|---|---:|---|---|---|
| **1. Sử Việt & Dã sử** | 39 | `006` / `004` | `Thiện Minh` | Chi tiết sử ít biết, lời bình sắc sảo, nối thẳng tệp kênh `su-viet-30s` |
| **2. Văn hoá, Phong tục & Ẩm thực** | 14 | `011` | `Trúc Ly` | Giải mã tập tục xưa, ẩm thực tinh tế, so sánh xưa–nay dễ viral |
| **3. Xử thế, Binh pháp & Triết lý** | 10 | `011` / `006` | `Hải Đăng` | 1 quy tắc ứng xử / mưu lược + liên hệ công việc & đời sống hiện đại |
| **4. Cổ tích, Thần thoại & Tiếu lâm** | 14 | `110` | `Trúc Ly` | Kể chuyện ngắn 35s giàu hình ảnh, tầng nghĩa châm biếm dân gian |
| **5. Kinh điển, Tiểu thuyết & Trinh thám** | 73 | `004` | `Thiện Minh` | Bóc tách nhân vật, tình tiết ẩn, 1 câu thoại đắt giá đáng suy ngẫm |

---

## 3. Bốn Công thức Kịch bản Video (35–45 giây)

- **Công thức A — 1 Chi tiết ít ai biết (35s):** Hook câu hỏi bất ngờ (0–3s) → Bóc 1 chi tiết thú vị trong sách (3–26s) → Quote Card + tên sách + câu hỏi mở kích comment (26–35s).
- **Công thức B — 1 Quy tắc / Bài học đắt giá (40s):** Nỗi đau đời sống hôm nay (0–3s) → Cách người xưa/tác giả hóa giải kèm ví dụ trong sách (3–30s) → Câu đúc kết ngắn + CTA lưu lại (30–40s).
- **Công thức C — Giải mã ẩn ý / Nhân vật (45s):** Nhận định ngược đám đông (0–3s) → 2 dẫn chứng sắc bén trong tác phẩm (3–34s) → Ý nghĩa sâu xa tác giả gửi gắm (34–45s).
- **Công thức D — Tổng quan "Vì sao đáng đọc?" (45s):** Tập mở màn cho mỗi cuốn sách: 1 câu định vị mạnh → 3 cái hay nhất của cuốn sách → Ai nên đọc cuốn này.

---

## 4. Lộ trình 3 Pha (Từ thử nghiệm đến toàn kho 150 sách)

### Pha 1 — 10 cuốn "Mỏ vàng" mở màn (Tuần 1–8 · Mục tiêu 40 video)
1. **Việt Nam Phong Tục** (*Phan Kế Bính*) — Văn hoá, Public Domain
2. **Việt Nam Sử Lược** (*Trần Trọng Kim*) — Sử Việt, Public Domain
3. **Thuật Xử Thế Của Người Xưa** (*Ngô Nguyên Phi*) — Xử thế
4. **Miếng ngon Hà Nội** (*Vũ Bằng*) — Văn hoá / Ẩm thực
5. **Số Đỏ** (*Vũ Trọng Phụng*) — Kinh điển châm biếm, Public Domain
6. **Binh pháp Tôn Tử và hơn 200 trận đánh** (*Ngô Như Tung – Hoàng Phác Dân*) — Mưu lược
7. **Lĩnh Nam Chích Quái** (*Trần Thế Pháp*) — Thần thoại VN, Public Domain
8. **Việt Nam – Kho tàng dã sử** (*Vũ Ngọc Khánh – Phạm Minh Thảo*) — Dã sử
9. **Tam Quốc Diễn Nghĩa** (*La Quán Trung · Phan Kế Bính dịch*) — Kinh điển, Public Domain
10. **Luân Lý Giáo Khoa Thư** (*Trần Trọng Kim & nhóm tác giả*) — Giáo dục xưa

### Pha 2 — 20 cuốn mở rộng chiều sâu (Tháng 3–4 · Mục tiêu ~75 video)
Tự động xếp hạng bởi `books/analyzer.mjs` theo điểm tiềm năng (lượt quan tâm, độ thuận lợi tách tập, mức an toàn bản quyền, độ khớp hệ sinh thái). Tập trung vào nhóm trụ cột có tỉ lệ giữ chân và lượt lưu cao nhất sau Pha 1.

### Pha 3 — 120 cuốn quy mô hoá (Tháng 5 trở đi)
Sản xuất cuốn chiếu 2 cuốn/tuần (6–8 video/tuần), tái sử dụng pipeline `books/exports/*.txt` → LumReels → render batch giọng VieNeu trên máy Windows.

---

## 5. Quy trình sản xuất khép kín trong `BaSaSocial`

1. **Chọn sách & theo dõi tiến độ** trên Book Studio Web UI (`npm run books:studio` → `http://127.0.0.1:7799`).
2. **Viết Hồ sơ trích lục** ngay trên Web UI (lưu vào `books/dossiers/<slug>.md`).
3. **Tạo & biên tập các tập kịch bản** (Hook, Nội dung, Quote Card, CTA) theo 4 công thức A/B/C/D.
4. **Xuất brief LumReels** (1 click → tạo `books/exports/<slug>-epNN.txt` kèm lệnh `cli.mjs`).
5. **Dựng scene, kiểm 16 khung hình, render MP4 giọng VieNeu** trên Windows và cập nhật trạng thái `rendered` → `published` trên Web UI.
