# Book Studio — Tạo & Preview Video 9:16 từ 150 Sách Hay

Web UI + API cục bộ (Node ≥ 20, **0 dependency ngoài**) tích hợp thẳng **LumReels** để chọn sách, chỉnh kịch bản, **Xem trước Live 9:16 tức thì** và **Gen Video MP4 1 chạm** có giọng đọc tiếng Việt + nhạc nền + SFX.

## Cách mở & dùng trong 3 bước

```bash
npm run books:studio
```
Mở trình duyệt tại **`http://127.0.0.1:7799`**:
1. **Cột trái — Chọn Sách & Tập:** chọn 1 trong 150 cuốn (mặc định mở sẵn Pha 1 gồm 10 cuốn ưu tiên), chọn tập có sẵn hoặc bấm **`+ Tập mới`**.
2. **Cột giữa — Sửa kịch bản & Chọn phong cách:** chỉnh Hook, Lời đọc chính, Quote Card, CTA, chọn mẫu (`011` Giấy cắt dán · `006` Sử cổ · `004` Hồ sơ bí ẩn · `110` Dân gian), giọng đọc và nhạc nền.
3. **Cột phải — Xem Preview & Gen Video:**
   - Bấm **`⚡ Xem trước ngay`**: sinh scene hoạt hình 9:16 và phát trực tiếp trong khung điện thoại (có nút Phát/Dừng, thanh tua giây, nhảy nhanh `Hook · Ý hay · Quote · Kết`).
   - Bấm **`🎬 Gen Video MP4`**: chạy LumReels dựng file MP4 thật + ảnh lưới 16 khung QA, xong tự phát ngay trên trình duyệt kèm nút **⬇ Tải MP4**.

## Lệnh hữu ích khác

```bash
npm run books:sync       # Đồng bộ lại danh mục 150 sách (giữ nguyên toàn bộ tiến độ & kịch bản)
npm run test:books       # Chạy unit test + API integration test (11 tests)
npm run test:books:web   # Chạy E2E trên Chrome thật (5 tests)
```
