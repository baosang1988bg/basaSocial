# Ghi chú thiết kế Hướng C — Tích hợp 3D Pop-up (`papercraft`) thành chuẩn cho Book Studio

> Ghi nhận sau thử nghiệm **Hướng A** (07/12/2026) trên tập thật `viet-nam-phong-tuc / ep-01-jmr6` (xuất tại `videos/DEMO-viet-nam-phong-tuc-ep01-popup-hook.mp4`).

---

## 1. Khi nào nên dùng `papercraft` (và khi nào KHÔNG dùng)

| Ngữ cảnh | Công cụ tối ưu | Lý do |
|---|---|---|
| **Hook mở đầu (4–7s)** hoặc **Beat mô tả không gian / bối cảnh / cơ chế trực quan** (làng quê, phố cổ, chiến trường, hành trình, sơ đồ kiến trúc) | **3D Pop-up (`papercraft`)** | Bật mở 3D thật, giữ chân 3 giây đầu mạnh hơn ảnh tĩnh Ken Burns, cùng chất giấy cắt dán với Book Studio, 0 API vẽ ảnh, 0 lỗi chữ rác AI. |
| **Beat phân tích / so sánh / mốc năm / trích dẫn / CTA** | **5 khuôn Hybrid Editorial** (`split-compare`, `collage-reveal`, `timeline-bridge`, `book-highlight`, `book-anchor-cta`) | Chữ Việt sắc nét, `fontcheck` 0 lỗi, kiểm soát nhịp câu chính xác từng cụm từ. |
| **Chân dung cận mặt / biểu cảm nhân vật cụ thể** (vd cụ Phan Kế Bính ngồi viết dưới đèn dầu) | **`story-illustration` (tranh minh họa editorial)** | Tranh minh họa 2D thể hiện sắc thái khuôn mặt tốt hơn mô hình giấy. |
| **Series Mẹo in 3D kỹ thuật (`BASA3D`, mẫu `011`)** | **LumReels mẫu `011`** | Cần mặt cắt linh kiện chuẩn kỹ thuật + thẻ MẸO + số liệu nguồn Bambu Wiki. |

---

## 2. Kiến trúc đề xuất cho Hướng C (gọn, không phá vỡ LumReels)

Không nhét Three.js WebGL vào trong `lumreels/engine/render.mjs` (tránh làm chậm render HTML 2D và xung đột CSP offline). Thay vào đó, tách làm **1 lớp hậu kỳ sạch (Post-Composite Slot)**:

### 2.1. Khai báo dữ liệu trong `books/tracker.json` (tương thích ngược 100%)
Cho phép bất kỳ beat nào trong `episode.storyboard` (ưu tiên `slot: "hook"` hoặc beat mô tả trực quan) khai báo:

```json
{
  "visual": {
    "kind": "papercraft-diorama",
    "projectDir": "books/renders/<bookId>/<epId>/papercraft/hook",
    "clipPath": "./media/popup-hook.mp4",
    "foleyGainDb": 5,
    "callout": "Việt Nam Phong Tục · 1915",
    "fallbackImage": "./media/hybrid-hook.jpg"
  }
}
```

- Khi xem nhanh trên Web UI (`Live Preview`) hoặc lưới `16 Khung`: nếu chưa render `popup-hook.mp4` thì hiển thị `fallbackImage` hoặc ảnh poster tĩnh từ `frames/hook_verify/v_03_*.png`; nếu đã có `popup-hook.mp4` thì phát `<video muted playsinline>` ngay trong `.visual-wrap`.

### 2.2. Script cầu nối dùng lại được (`scripts/composite-papercraft-slot.py` hoặc `.mjs`)
Nhận tham số: `--book <bookId> --ep <epId> --slot <index|hook> --papercraft <dir>` và tự động làm 5 bước đã kiểm chứng ở Hướng A:
1. Đọc `scene/index.html` (khối `DATA.slots[slot]` + `DATA.layoutMode`) để lấy tự động:
   - `t0`, `t1` (thời lượng chính xác `dur = t1 - t0`).
   - Kích thước khung `.visual-wrap` theo `layoutMode`:
     - `visual-focus`: `936×984` tại `(72, 222)`, bo góc `36px`.
     - `editorial-card`: `936×768` tại `(72, 222)`, bo góc `36px`.
     - `fullscreen-cinematic`: `1080×1920` tại `(0, 0)`, bo góc `0px`.
   - Màu nền giấy `DATA.palette.bg` (vd `#F4EDE0`).
2. Gọi `capture.py <projectDir> slot:timeline=<dur>,30 --size <W>x<H> --audio --verify-frames 4` (chỉ xuất tiếng giấy procedural, **không** gắn `H.setMusicRenderer()` để tránh đè nhạc nền Book Studio).
3. Chụp 1 ảnh overlay UI trong suốt (`W×H RGBA`) của riêng slot đó từ `scene/index.html` (giữ nguyên badge đỏ, callout pill, vignette, viền vẽ tay `rough-frame`).
4. Ghép `ffmpeg` vào `books/renders/<bookId>/<epId>/out.mp4`:
   - **Bài học quan trọng đã kiểm chứng:** luôn lót 1 lớp nền bo góc màu `DATA.palette.bg` (`#F4EDE0`) phía sau clip Pop-up trong đoạn fade-out `0.22s` cuối (`t1 - 0.22 → t1`) để không bị lộ bóng mờ ảnh fallback bên dưới.
   - Trộn track tiếng gấp giấy (`+4` đến `+5 dB`, peak quanh `-18.5 dBFS`) vào audio gốc (`amix=inputs=2:duration=first:normalize=0`) để giọng **VieNeu-TTS** + nhạc nền Book Studio vẫn dẫn chính.
5. Hỗ trợ **CapCut Export** (`book-studio/capcut-export.mjs`): đưa thẳng `popup-hook.mp4` vào track video chính thay cho ảnh tĩnh của Beat 0.

### 2.3. Tích hợp vào Skill & Workflow sản xuất
- Cập nhật [.agents/skills/book-hybrid-visuals/SKILL.md](file:///Users/sangpls/Documents/AI00/BaSaSocial/.agents/skills/book-hybrid-visuals/SKILL.md) thêm nhánh tùy chọn **"Beat Pop-up 3D (`papercraft`)"** cho Hook hoặc 1 beat bối cảnh trực quan.
- Tạo bộ **Preset ánh sáng theo 5 trụ cột sách** (tái sử dụng cho mọi cuốn sách trong `150 Sách Hay`):
  - `van-hoa`: giấy dó `#F6EEDD`, nắng chiều ấm → vàng lễ hội (`heritageDay` → `heritageGold`).
  - `su-viet`: giấy sắc phong `#EFE4CC`, nắng gắt → khói chiều anh hùng.
  - `xu-the`: giấy kem sạch `#F6EEDD`, ánh sáng trang nhã tương phản xanh chàm & vàng hổ phách.
  - `dan-gian`: giấy điệp `#FDF3E3`, tương phản rực kiểu tranh dân gian Đông Hồ.
  - `kinh-dien`: hoàng hôn → chạng vạng đèn lồng (`golden` → `dusk`).

---

## 3. Lưu ý quản lý Git (Mac ↔ Windows)

Khi sẵn sàng commit bộ công cụ này lên nhánh `dev`, nên thêm các dòng sau vào [.gitignore](file:///Users/sangpls/Documents/AI00/BaSaSocial/.gitignore) để repo luôn nhẹ (không đẩy file render nặng hay bộ ảnh mẫu gallery):

```gitignore
# Papercraft rendered frames & temp composite outputs
papercraft-demo/*/frames/
papercraft-demo/*/composite/
# (Tuỳ chọn) bỏ bộ ảnh gallery ~5MB của skill khỏi git nếu chỉ cần code/references
.agents/skills/papercraft/assets/gallery/
```

---

## 4. Benchmark thực tế (MacBook, đã đo ngày 07/12/2026)
- `936×984` (khung `.visual-wrap` Book Studio, 6.60s @ 30fps): build `3.18s`, WebCodecs GPU `9.65s` (**21 fps**), tổng end-to-end ~`48.5s`, **0 cảnh báo**, `measure.py` đạt `19/20 PASS`.
- `1080×1920` (full 9:16 Reel, 7.00s @ 30fps): build `5.56s`, WebCodecs GPU `11.16s` (**19 fps**), tổng end-to-end ~`48.8s`, **0 cảnh báo**, `measure.py` đạt `19/19 PASS`.
- Hậu kỳ ghép `ffmpeg` vào bản full 45s: ~`15–20s`.
- **Tổng chi phí thời gian thêm 1 Hook Pop-up 3D vào tập sách:** ~**1 phút máy chạy** (0 đồng API).
