# Book Studio — Tạo & Preview Video 9:16 Minh hoạ + Phác thảo Vẽ tay từ 150 Sách Hay

Web UI + API cục bộ (Node ≥ 20, **0 dependency ngoài**) tích hợp **LumReels**, **VieNeu-TTS v3 Turbo (Local)** và **hệ thống Multi-Combo Minh hoạ Storyboard** để tạo video kể chuyện sách dọc 9:16 sinh động chỉ với vài cú bấm chuột.

## Khởi chạy nhanh

```bash
npm run books:studio
```
Mở **`http://127.0.0.1:7799`**:
1. **Cột trái — Chọn Sách & Tập:** chọn 1 trong 150 cuốn (mặc định mở Pha 1 gồm 10 cuốn ưu tiên) hoặc bấm **`+ Tập mới`**.
2. **Cột giữa — Sửa kịch bản & Chọn Combo Minh hoạ (3 Option Select):**
   - **Combo minh hoạ** *(mặc định `⭐ Tự phối thông minh`)*: chuyển nhanh giữa *Tự phối thông minh*, *100% Phác thảo Whiteboard vẽ tay*, *100% Tranh cổ VN (Wikimedia Public Domain)*, *100% Tranh AI Màu nước*, *Tranh khắc gỗ dân gian*, hoặc *Tự phối thủ công*.
   - **Bố cục 9:16** *(mặc định `⭐ Hình to 60% + Phụ đề Kinetic`)*: đổi tức thì giữa *Hình to 60% + Kinetic*, *Sách minh hoạ 50/50* và *Toàn màn hình điện ảnh*.
   - **Phong cách nét vẽ** *(mặc định `🖌️ Mực tàu + Màu nước ấm`)*: *Mực + Màu nước*, *Bút chì sổ tay*, *Tranh khắc gỗ VN*, *Nét mực tối giản*.
   - Bấm **`✨ Tự ghép minh hoạ cả tập`** để tự tìm/vẽ cho mọi cảnh, hoặc bấm **`🎨 Đổi hình`** trên từng cảnh Storyboard (Modal 4 tab: *14 mẫu Việt hoá + 3.386 SVG CocoMaterial* · *Tranh cổ Wikimedia* · *AI Pollinations/Gemini* · *Tải ảnh từ máy*).
3. **Cột phải — Preview 9:16 có tiếng & Gen Video MP4:**
   - **`⚡ Xem trước (có tiếng)`**: phát Live Preview 9:16 đồng bộ tiếng **VieNeu-TTS v3 Turbo** (13 giọng Bắc/Trung/Nam, miễn phí offline) + nhạc nền + SFX.
   - **`🎬 Gen Video MP4`**: render MP4 thật bằng LumReels (tương thích 100% CSP offline, 0 lỗi font) kèm lưới 16 khung QA và nút **⬇ Tải MP4**.

## Lệnh kiểm thử & đồng bộ

```bash
npm run books:sync       # Đồng bộ danh mục 150 sách (giữ nguyên toàn bộ tiến độ & kịch bản)
npm run test:books       # Unit + API integration tests (14 tests)
npm run test:books:web   # E2E trên Chrome thật qua CDP (6 tests)
npm run test:all         # Bộ test hệ thống Orchestrator (21 tests)
```
