# Hướng Dẫn Khởi Động & Sử Dụng BaSaSocial (Từ A–Z cho Người Mới)

> Tài liệu này dành cho người **chưa biết gì về dự án** có thể tự cài đặt môi trường, hiểu toàn bộ hệ thống và bắt tay vào làm việc ngay (trên **macOS** hoặc **Windows**) mà không cần hỏi lại người bàn giao.

---

## Mục lục

1. [Tổng quan dự án (Đọc 3 phút để nắm toàn cảnh)](#1-tổng-quan-dự-án)
2. [Chuẩn bị phần mềm nền (Cài 1 lần)](#2-chuẩn-bị-phần-mềm-nền)
3. [Cài đặt dự án từ đầu — từng bước (macOS & Windows)](#3-cài-đặt-dự-án-từ-đầu-từng-bước)
4. [Hướng dẫn sử dụng theo từng công việc](#4-hướng-dẫn-sử-dụng-theo-từng-công-việc)
   - [4.1. Book Studio — Làm video 150 Sách Hay & quản lý Kênh (`:7799`)](#41-book-studio--làm-video-150-sách-hay--quản-lý-kênh)
   - [4.2. Trend Radar — Săn trend in 3D & lập Hàng đợi In/Quay (`:7800`)](#42-trend-radar--săn-trend-in-3d--lập-hàng-đợi-inquay)
   - [4.3. Làm & render video cho BASA3D và 6 kênh Faceless (LumReels)](#43-làm--render-video-cho-basa3d-và-6-kênh-faceless)
   - [4.4. Papercraft 3D Pop-up — Tạo đoạn Hook 3D giấy cắt dán](#44-papercraft-3d-pop-up--tạo-đoạn-hook-3d-giấy-cắt-dán)
   - [4.5. Marketing, viết Caption & đẩy nháp lên Postiz MCP](#45-marketing-viết-caption--đẩy-nháp-lên-postiz-mcp)
   - [4.6. Xuất sang CapCut Desktop & Claude×agy Orchestrator (tuỳ chọn)](#46-xuất-sang-capcut-desktop--claudeagy-orchestrator-tuỳ-chọn)
5. [Quy trình Git & Đồng bộ 2 máy (Mac ↔ Windows)](#5-quy-trình-git--đồng-bộ-2-máy-mac--windows)
6. [Bảng tra cứu nhanh: Lệnh npm & AI Skills](#6-bảng-tra-cứu-nhanh-lệnh-npm--ai-skills)
7. [Xử lý các lỗi thường gặp (Troubleshooting)](#7-xử-lý-các-lỗi-thường-gặp-troubleshooting)

---

## 1. Tổng quan dự án

**BaSaSocial** là bộ công cụ chạy cục bộ (hầu hết **không cần API key trả phí**, không cần cài thêm thư viện Node cho Web UI) phục vụ toàn bộ chuỗi sản xuất nội dung ngắn dọc **9:16** (TikTok, Facebook Reels, YouTube Shorts, Instagram Reels) cho:
- Kênh **BASA3D** (shop đồ in 3D **BASA IN3D** — mẹo in 3D, trend mẫu STL).
- Series **150 Sách Hay** (tóm tắt sách phong cách giấy cắt dán Hybrid Editorial).
- Hệ **6 kênh Faceless** đa ngôn ngữ Việt/Anh (`Sử Việt 30s`, `What If? Lab`, `Con Số Biết Nói`, `Tin Nhắn Đêm`, `Inside The Machine`, `Mildly Unfortunate`).

### Sơ đồ tổng thể hệ sinh thái

```mermaid
flowchart LR
  TR["Trend Radar (:7800) - Quet Printables, Bilibili TQ, MW CN"] --> QUEUE["Hang doi In & Quay / Y tuong"]
  QUEUE --> STUDIO["Book Studio (:7799) - 150 Sach & 7 Kenh"]
  AI["AI Skills (Antigravity / Claude) - basa3d, book-hybrid, papercraft"] --> STUDIO
  STUDIO --> TTS["VieNeu-TTS (.venv-tts) - 13 giong Viet offline"]
  STUDIO --> LR["LumReels Engine (lumreels/) - Render 1080x1920"]
  TTS --> LR
  LR --> MP4["Video MP4 (videos/ & books/renders/)"]
  STUDIO --> CC["CapCut Desktop (tools/capcut-mcp)"]
  MP4 --> PUB["Postiz MCP - Tao Draft da nen tang"]
```

### Bản đồ 6 phân hệ chính

| # | Phân hệ | Dùng để làm gì | Cách chạy / Mở | Tài liệu chi tiết |
|---|---|---|---|---|
| 1 | **Book Studio** | Web UI biên tập kịch bản, chọn tranh, nghe thử giọng Việt offline, sửa trực tiếp 9:16, render MP4 & xuất CapCut (cho cả **150 Sách** và **Kênh/BASA3D**) | `npm run books:studio` → `http://127.0.0.1:7799` | [book-studio/README.md](./book-studio/README.md) |
| 2 | **BASA3D Trend Radar** | Web UI quét trend in 3D đa nguồn (Printables 8 bảng, Bilibili TQ, MakerWorld CN), chấm điểm 0–100đ, quản lý Hàng đợi In & Quay | `npm run trend:radar` → `http://127.0.0.1:7800` | [trend-radar/README.md](./trend-radar/README.md) |
| 3 | **LumReels** *(repo ngoài)* | Lõi dựng video HTML/SVG/WebGL → MP4 1080×1920 kèm giọng đọc + nhạc + SFX. Bị `.gitignore`, đồng bộ nguồn clip nhẹ qua `clips/` | Dùng qua Book Studio, MCP hoặc `lumreels/cli.mjs` | [HANDOFF.md](./HANDOFF.md) |
| 4 | **Kênh Faceless & BASA3D** | Danh bạ 7 kênh, kịch bản, lịch đăng, nguồn clip chuẩn đồng bộ giữa Mac & Windows | `channels/registry.json`, `clips/`, `content/` | [channels/registry.json](./channels/registry.json) |
| 5 | **Papercraft 3D** | Tạo đoạn Hook 3D giấy cắt dán bật mở (Three.js + WebCodecs) ghép vào video | `papercraft-demo/`, skill `papercraft` | [book-studio/PAPERCRAFT_PLAN.md](./book-studio/PAPERCRAFT_PLAN.md) |
| 6 | **Marketing & MCP** | Bộ AI Skills viết caption, ad copy, SEO, đẩy bài **nháp** lên Postiz, chỉnh sửa CapCut Desktop | Mở bằng Antigravity / Claude Code (đọc `.mcp.json`) | [.agents/rules/marketing-safety.md](./.agents/rules/marketing-safety.md) |

### Cấu trúc thư mục cần nhớ

```text
BaSaSocial/
├── book-studio/        # Web UI + API biên tập video (cổng 7799)
├── books/              # Danh mục 150 sách (catalog.json), tiến độ (tracker.json), hồ sơ sách
│   └── renders/        # [gitignore] MP4 & preview xuất ra của từng tập sách
├── trend-radar/        # Web UI săn trend in 3D (cổng 7800)
├── channels/           # Cấu hình 7 kênh (registry.json) và nhật ký video từng kênh
├── clips/              # Nguồn clip NHẸ (HTML/audio.json/brief.json) đồng bộ qua Git giữa 2 máy
├── content/            # Kế hoạch nội dung & kịch bản series BASA3D
├── papercraft-demo/    # Demo hoạt cảnh 3D pop-up giấy cắt dán (Hội An, VN Phong Tục)
├── scripts/            # sync-clips.mjs, books-sync.mjs, và scripts/auto/*.cmd (render hàng loạt Windows)
├── tools/capcut-mcp/   # MCP Server xuất & sửa Draft trực tiếp cho CapCut Desktop
├── .agents/skills/     # 19 AI Skills (làm video, vẽ tranh, papercraft, marketing, publish...)
├── .mcp.json           # Khai báo MCP Server (lumreels, capcut, postiz, markifact)
├── lumreels/           # [gitignore] Phải clone riêng khi setup máy mới (xem Bước 3.2)
├── .venv-tts/          # [gitignore] Môi trường Python chạy giọng Việt VieNeu-TTS offline (xem Bước 3.3)
└── videos/             # [gitignore] Thư mục chứa file MP4 thành phẩm sau khi render
```

> **Lưu ý quan trọng về Git:** Nhánh làm việc chính của dự án là **`dev`** (không dùng nhánh `main` cũ).

---

## 2. Chuẩn bị phần mềm nền

Trước khi cài dự án, máy cần có sẵn 5 công cụ sau:

| Công cụ | Phiên bản yêu cầu | Mục đích |
|---|---|---|
| **Git** | Bất kỳ bản mới | Clone repo & đồng bộ nhánh `dev` |
| **Node.js** | **≥ 22 LTS** | Chạy Book Studio, Trend Radar, scripts và **LumReels** (LumReels yêu cầu Node ≥ 22) |
| **Google Chrome** | Bản ổn định mới nhất | LumReels & Papercraft render khung hình video; chạy test E2E |
| **ffmpeg & ffprobe** | Bản mới, có trong `PATH` | Đóng gói video MP4, trộn giọng đọc / nhạc / SFX, CapCut MCP |
| **Python** | **3.10 – 3.12** *(khuyên dùng 3.11)* | Chạy giọng đọc tiếng Việt **VieNeu-TTS v3 Turbo** offline & `edge-tts` |

### Kiểm tra nhanh máy đã có đủ chưa

**macOS (Terminal):**
```bash
git --version && node -v && ffmpeg -version | head -n 1 && python3 --version
```
Nếu thiếu trên macOS (dùng Homebrew):
```bash
brew install git node@22 ffmpeg python@3.11
brew install --cask google-chrome
```

**Windows (PowerShell):**
```powershell
git --version; node -v; ffmpeg -version | Select-Object -First 1; py --version
```
Nếu thiếu trên Windows (dùng `winget`):
```powershell
winget install Git.Git OpenJS.NodeJS.LTS Gyan.FFmpeg Python.Python.3.11 Google.Chrome
```
*(Sau khi cài xong trên Windows, đóng và mở lại PowerShell để nhận `PATH` mới.)*

---

## 3. Cài đặt dự án từ đầu (từng bước)

Làm tuần tự từ **3.1 → 3.6** (~10–15 phút).

### Bước 3.1 — Clone repo và chuyển sang nhánh `dev`

```bash
git clone git@github.com:baosang1988bg/basaSocial.git BaSaSocial
# (Hoặc dùng HTTPS nếu chưa cấu hình SSH:
#  git clone https://github.com/baosang1988bg/basaSocial.git BaSaSocial)

cd BaSaSocial
git checkout dev
git pull origin dev
```

> Thư mục gốc `BaSaSocial` **không cần chạy `npm install`** (Book Studio, Trend Radar và Orchestrator dùng 100% Node built-in, zero dependency).

---

### Bước 3.2 — Cài đặt lõi dựng video `lumreels/`

Vì `lumreels/` là repo riêng và nằm trong `.gitignore`, bạn cần clone nó vào đúng thư mục `lumreels/` bên trong `BaSaSocial`:

```bash
git clone https://github.com/lumtekvn/lumreels.git lumreels
cd lumreels
npm install
cd ..
```
- Lệnh `npm install` sẽ tự chạy `postinstall` để cài đặt 25 họ font hỗ trợ đầy đủ dấu tiếng Việt (`Be Vietnam Pro`, `Patrick Hand`, `Lora`, `Montserrat`...) và kiểm tra Chrome/ffmpeg.

---

### Bước 3.3 — Cài đặt giọng đọc tiếng Việt offline (`.venv-tts`)

Dự án dùng **VieNeu-TTS v3 Turbo** (13 giọng Bắc/Trung/Nam, chạy 100% offline trên máy, 0 đồng API) kèm `edge-tts` dự phòng.

**Trên macOS:**
```bash
python3.11 -m venv .venv-tts
# (nếu lệnh python3 của bạn đã là 3.10–3.12 thì dùng: python3 -m venv .venv-tts)

.venv-tts/bin/pip install --upgrade pip
.venv-tts/bin/pip install vieneu edge-tts
```

**Trên Windows (PowerShell):**
```powershell
py -3.11 -m venv .venv-tts
.\.venv-tts\Scripts\pip.exe install --upgrade pip
.\.venv-tts\Scripts\pip.exe install vieneu edge-tts
```

*(Tuỳ chọn — chỉ cần nếu bạn render các kênh tiếng Anh như `what-if-30s`, `inside-the-machine`, `mildly-unfortunate`):*
```bash
# macOS:
.venv-tts/bin/pip install kokoro soundfile
# Windows:
.\.venv-tts\Scripts\pip.exe install kokoro soundfile
```

#### Tạo file cấu hình `lumreels/.env`

Tạo file **`lumreels/.env`** (file này được gitignore, mỗi máy tạo 1 lần):

**Nếu là macOS** (thay `/ABS/PATH/TO/BaSaSocial` bằng đường dẫn thật từ lệnh `pwd`):
```dotenv
OUTPUT_DIR=../videos
LUMREELS_PYTHON=/ABS/PATH/TO/BaSaSocial/.venv-tts/bin/python
HF_HUB_DISABLE_XET=1
```

**Nếu là Windows** (ví dụ repo ở `E:\AOO\BaSaSocial`):
```dotenv
OUTPUT_DIR=../videos
LUMREELS_PYTHON=E:\AOO\BaSaSocial\.venv-tts\Scripts\python.exe
HF_HUB_DISABLE_XET=1
```

> **Mẹo:** Biến `HF_HUB_DISABLE_XET=1` rất quan trọng — giúp lần đầu VieNeu tự tải model giọng từ HuggingFace không bị treo mạng.

---

### Bước 3.4 — Nạp nguồn clip sẵn có vào LumReels

Kéo toàn bộ nguồn clip nhẹ từ `clips/` (đã có trong Git) sang `lumreels/jobs/` để xem, sửa hoặc render ngay:

```bash
node scripts/sync-clips.mjs import
node scripts/sync-clips.mjs status
```

---

### Bước 3.5 — Cài đặt bổ sung (chỉ cài phần bạn dùng)

1. **Nếu dùng tính năng xuất sang CapCut Desktop (`✂️ CapCut` hoặc CapCut MCP):**
   ```bash
   cd tools/capcut-mcp
   npm install
   cd ../..
   ```
   - Mở **CapCut Desktop**, tạo sẵn 1 project mẫu có ít nhất **1 lớp text** (đặt tên ví dụ `0423`), sau đó đóng CapCut.
   - Đảm bảo giá trị `CAPCUT_TEMPLATE_DRAFT` trong [.mcp.json](./.mcp.json) trùng tên project mẫu đó.
2. **Nếu dùng Trend Radar quét thêm nguồn Bilibili Trung Quốc:**
   - Cài thêm `bili` CLI (nếu chưa có, nguồn **Printables** và **MakerWorld China** vẫn hoạt động bình thường).
3. **Nếu tự render hoạt cảnh Papercraft 3D (`capture.py`):**
   ```bash
   .venv-tts/bin/pip install numpy pillow playwright
   .venv-tts/bin/playwright install chromium
   ```
4. **Nếu muốn dùng giọng trả phí (ElevenLabs / Gemini TTS) thay cho VieNeu offline:**
   - Không cần sửa code. Mở Book Studio → bấm nút **`⚙️ Giọng đọc`** trên thanh công cụ để dán API key (lưu cục bộ ở `books/voice-settings.local.json`, đã được `.gitignore`).

---

### Bước 3.6 — Kiểm tra xác nhận cài đặt thành công

Chạy bộ test kiểm tra nhanh (chạy mất ~2–5 giây):
```bash
npm run test:books
```
Nếu toàn bộ test **PASS**, chạy thử 2 Web UI chính:
```bash
# Terminal 1 — Book Studio:
npm run books:studio
# → Mở trình duyệt: http://127.0.0.1:7799

# Terminal 2 — Trend Radar:
npm run trend:radar
# → Mở trình duyệt: http://127.0.0.1:7800
```
Thấy giao diện tải lên bình thường là máy bạn đã **sẵn sàng 100%**!

---

## 4. Hướng dẫn sử dụng theo từng công việc

### 4.1. Book Studio — Làm video 150 Sách Hay & quản lý Kênh

Khởi chạy:
```bash
npm run books:studio
```
Mở trình duyệt tại **`http://127.0.0.1:7799`** (đổi cổng nếu cần: `BOOK_STUDIO_PORT=7790 npm run books:studio`).

#### Giao diện Book Studio (3 cột + Live Preview 9:16)

![Giao diện Book Studio — Chế độ 150 Sách Hay](./docs/guide-assets/01-book-studio-books.jpg)

#### Bố cục 3 cột + Thanh Timeline
- **Cột trái:** Nút chuyển qua lại giữa **`📚 150 Sách`** và **`🎬 Kênh & BASA3D`**.
- **Cột giữa:** Biên tập kịch bản (Hook, Nội dung, Quote Card, CTA), 3 tuỳ chọn giao diện (*Combo minh hoạ*, *Bố cục 9:16*, *Phong cách nét vẽ*), danh sách thẻ **Storyboard** và thanh **Render**.
- **Cột phải:** Khung **Live Preview 9:16** có tiếng thật, tab **`🖼️ 16 Khung`** (QA nhanh toàn bộ video), tab **`🎬 Video MP4`** (xem & tải file thành phẩm).
- **Thanh Timeline Dock (bên dưới):** Track 1 chỉnh độ dài từng cảnh (bước `0.1s`), Track 2 dời mốc đọc từng câu và nút **`⚡ Tự giãn chống chồng câu`**.

#### Quy trình 4 bước ra 1 video hoàn chỉnh (0 API key)

```mermaid
flowchart LR
  S1["1. Duyet kich ban & Nghe thu VieNeu-TTS"] --> S2["2. Dung hinh Hybrid (5s tren Web hoac Skill ve tranh)"]
  S2 --> S3["3. Sua truc tiep 9:16 & Kiem luoi 16 Khung"]
  S3 --> S4["4. Gen Video MP4 (delivery) hoac Xuat CapCut"]
```

1. **Duyệt kịch bản & giọng đọc:**
   - Chọn sách & tập (hoặc bấm **`+ Tập mới`**) → chỉnh Hook / Nội dung / CTA → chọn giọng VieNeu (`Trúc Ly`, `Hải Đăng`, `Thiện Minh`...) → bấm **`💾 Lưu kịch bản`**.
   - Bấm **`⚡ Xem trước (có tiếng)`** để nghe thử. Nếu Timeline báo đỏ chồng câu → bấm **`⚡ Tự giãn chống chồng câu`**.
2. **Dựng hình Hybrid (chọn 1 trong 2 cách):**
   - **Cách A (nhanh < 5 giây ngay trên Web):** Bấm **`🧩 Tự dựng Hybrid`** → hệ thống tự phân loại từng beat vào 5 khuôn Infographic động (`So sánh 2 vế`, `Polaroid`, `Cầu nối thời gian`, `Trang sách dạ quang`, `Bìa 3D`).
   - **Cách B (đẹp chuẩn bộ tranh vẽ đồng nhất):** Bấm **`📋 Lệnh vẽ tranh`** trên thanh Storyboard rồi dán vào khung chat AI (Antigravity / Claude) → AI tự chạy skill `book-hybrid-visuals` để vẽ bộ tranh đồng nhất, kiểm `fontcheck` 0 lỗi và xuất lưới 16 khung.
3. **Tinh chỉnh trực tiếp (WYSIWYG):**
   - Cần sửa chữ trên khuôn Hybrid hoặc đổi ảnh → bấm **`🎨 Đổi hình`** (4 tab: *Phác thảo/CocoMaterial*, *Wikimedia*, *AI*, *Tải ảnh máy* + tab *Khuôn Hybrid*).
   - Muốn đổi góc zoom / điểm lấy nét / vị trí phụ đề → bật **`✏️ Sửa trực tiếp`** ngay trên khung 9:16 bên phải rồi kéo thả.
4. **Xuất Video MP4 bản đăng:**
   - Chọn chất lượng **`Bản đăng (delivery)`** (hoặc `looks` để duyệt nhanh) → bấm **`🎬 Gen Video MP4`**.
   - Xong chuyển sang tab **`🎬 Video MP4`** để xem & bấm **`⬇ Tải file Video MP4`** (file gốc cũng nằm tại `books/renders/<bookId>/<epId>/out.mp4`).
   - Hoặc bấm **`✂️ CapCut`** để xuất thành Draft đa lớp sang CapCut Desktop.

#### Ví dụ thành phẩm: Lưới 16 khung QA của 1 tập sách Hybrid Editorial

![Lưới 16 khung QA — Việt Nam Phong Tục tập 1](./docs/guide-assets/05-hybrid-16frames-preview.jpg)

---

### 4.2. Trend Radar — Săn trend in 3D & lập Hàng đợi In/Quay

Khởi chạy:
```bash
npm run trend:radar
```
Mở trình duyệt tại **`http://127.0.0.1:7800`** (đổi cổng: `TREND_RADAR_PORT=7810 npm run trend:radar`).

![Giao diện BASA3D Trend Radar — Thống kê Cụm Chủ Đề & Top 5 Cơ Hội](./docs/guide-assets/03-trend-radar-dashboard.jpg)

#### Quy trình 10 phút/tuần
1. **Quét đa nguồn:** Mở tab **`📊 Thống Kê & List Sẵn`** → bấm **`⚡ Quét toàn bộ Radar`** (~5 giây) để quét song song 8 bảng Printables + 4 cụm từ khoá Bilibili TQ + danh sách MakerWorld China đã nạp.
2. **Đọc sóng chủ đề:** Nhìn biểu đồ **Cụm Chủ Đề Đang Nóng** (nhãn **`🇨🇳 Sóng TQ`** thường đi trước VN 2–4 tuần). Bấm thẳng vào 1 cụm để lọc.
3. **Lọc mẫu đáng làm nhất:** Bật các bộ lọc nhanh:
   - **`🔥 Chỉ ≥ 75đ`** (điểm cơ hội cao nhất).
   - **`✅ Thương mại OK`** (**bắt buộc bật** nếu in bán / chạy quảng cáo — loại bỏ mẫu `NC / Noncommercial`).
   - **`🧩 Dễ in / Clip ngắn`** (`No Support`, `Print-in-Place`, thời gian in ≤ 90 phút).
   - **`⭐ Đa bảng`** (xuất hiện từ 2 bảng xếp hạng trở lên).
4. **Nạp thêm MakerWorld China (nếu cần):** Vào tab **`🔍 Tìm Sâu & Nguồn Mở Rộng`** → mở trang `makerworld.com.cn` bằng 1 trong 10 lối tắt → dùng nút **`📥 Nạp list MW China`** theo hướng dẫn ngay trên popup.

![Trend Radar — Tab Tìm Sâu & 10 Lối Tắt MakerWorld China](./docs/guide-assets/04-trend-radar-explore.jpg)

5. **Chốt lịch in & quay:** Bấm **`+ Lưu in & quay`** → sang tab **`🎬 Hàng đợi In & Quay`** cập nhật trạng thái (`Ý tưởng` → `Đang in` → `Chờ quay` → `Đã đăng`), màu nhựa, Hook 2s đầu → bấm **`📥 Xuất kế hoạch (.md)`**.

> **Nguyên tắc an toàn kênh:** Luôn tự in & tự quay 100% nguyên bản (học nhịp cắt & góc quay, tuyệt đối không reup/lật gương clip người khác để tránh bị bóp view `Unoriginal Content`).

---

### 4.3. Làm & render video cho BASA3D và 6 kênh Faceless

Danh sách 7 kênh nằm tại [channels/registry.json](./channels/registry.json):
- **Tiếng Việt:** `basa3d` (mẫu `011`, 25s), `su-viet-30s` (mẫu `006/004/110`, 25s), `con-so-biet-noi` (22s), `tin-nhan-dem` (20s, không lời đọc).
- **Tiếng Anh:** `what-if-30s` (22s), `inside-the-machine` (20s), `mildly-unfortunate` (18s).

#### Cách 1 — Dùng ngay Web UI Book Studio (dễ nhất cho người mới)
1. Mở `http://127.0.0.1:7799` → chuyển cột trái sang **`🎬 Kênh & BASA3D`**.
2. Chọn kênh & clip → sửa lời đọc `audio.json`, cách phát âm (`say`), nhạc nền hoặc chữ trên SVG → bấm đồng bộ `clips/` và render MP4 1 chạm.

![Book Studio — Chế độ quản lý Kênh & BASA3D](./docs/guide-assets/02-book-studio-channels.jpg)

#### Cách 2 — Giao cho AI Agent làm trọn gói 1 clip
Mở workspace `BaSaSocial` trong **Antigravity** hoặc **Claude Code**, chỉ cần nhắn tự nhiên:
- Làm video mẹo in 3D: *"Làm cho mình 1 video mẹo in 3D cho kênh BASA3D về [chủ đề]"* → AI tự kích hoạt skill `basa3d-video`.
- Làm video kênh Faceless: *"Làm 1 tập mới cho kênh Sử Việt 30s về [chủ đề]"* → AI tự kích hoạt skill `faceless-channel`.

#### Cách 3 — Chạy CLI LumReels thủ công (khi cần can thiệp sâu)
```bash
cd lumreels

# 1. Tạo job mẫu 011 (luôn để --voice none trước khi chỉnh audio.json)
node cli.mjs make --template 011 --content ../content/file-noi-dung.txt --duration 25 --mode manual --music auto --voice none --json

# 2. Sau khi viết xong jobs/<JOB_ID>/scene/index.html, xuất lưới 16 khung để duyệt mắt
node engine/preview.mjs jobs/<JOB_ID>/scene -o jobs/<JOB_ID>/preview.jpg

# 3. Thêm lời đọc vào scene/audio.json, đổi audio.voice trong job.json thành "auto", rồi render bản đăng:
node cli.mjs render <JOB_ID> --quality delivery
```
- **Kiểm tra bắt buộc sau render:** Mở `lumreels/jobs/<JOB_ID>/log.txt`, tìm từ khoá `lấn sang`. Nếu có cảnh báo câu đọc lấn sang câu sau, dời mốc `t` trong `scene/audio.json` rồi chạy `node cli.mjs audio <JOB_ID> --export` (không cần render lại hình!).
- **Xuất nguồn nhẹ về `clips/` để lưu Git:**
  ```bash
  cd ..
  node scripts/sync-clips.mjs export <JOB_ID>
  ```

---

### 4.4. Papercraft 3D Pop-up — Tạo đoạn Hook 3D giấy cắt dán

Dự án đã có sẵn 2 bản demo hoạt cảnh 3D giấy cắt dán (mở trực tiếp `index.html` trên trình duyệt hoặc chạy local server để xem):
- [papercraft-demo/hoi-an-dusk/index.html](./papercraft-demo/hoi-an-dusk/index.html)
- [papercraft-demo/vn-phong-tuc-hook/index.html](./papercraft-demo/vn-phong-tuc-hook/index.html) (có sẵn video kết xuất tại `frames/hook.mp4`)

![Thành phẩm Papercraft 3D Pop-up — Trái: Hook Việt Nam Phong Tục · Phải: Hội An hoàng hôn](./docs/guide-assets/06-papercraft-3d-showcase.jpg)

Để tạo cảnh 3D Pop-up mới bằng AI, nhắn trong chat: *"Tạo cảnh 3D pop-up papercraft cho hook tập [tên tập]"* → AI tự đọc skill `papercraft`. Xem thêm thiết kế ghép Hook 3D vào Book Studio tại [book-studio/PAPERCRAFT_PLAN.md](./book-studio/PAPERCRAFT_PLAN.md).

---

### 4.5. Marketing, viết Caption & đẩy nháp lên Postiz MCP

Dự án đã cấu hình sẵn [.mcp.json](./.mcp.json) (gồm `lumreels`, `capcut`, `postiz`, `markifact`) cùng bộ **19 AI Skills** marketing & sản xuất nội dung.
- Ngữ cảnh thương hiệu gốc nằm ở [.agents/product-marketing.md](./.agents/product-marketing.md).
- Để chuẩn bị bài đăng đa nền tảng cho video đã duyệt, nhắn AI:
  *"Viết caption đa nền tảng và tạo bài nháp trên Postiz cho video [tên video] của kênh [BASA3D / Sử Việt 30s]"* → AI tự chạy skill `social-publish-workflow`.
- **Quy tắc an toàn bắt buộc** (xem [.agents/rules/marketing-safety.md](./.agents/rules/marketing-safety.md)):
  - AI mặc định **chỉ tạo bản nháp (`draft`)** trên Postiz, **không tự publish / hẹn giờ công khai** khi bạn chưa xác nhận.
  - Với quảng cáo (Markifact / Meta / Google Ads): mặc định **chỉ đọc báo cáo**, không tự đổi ngân sách hoặc bật/tắt chiến dịch khi chưa có xác nhận tay.

---

### 4.6. Xuất sang CapCut Desktop & Claude×agy Orchestrator (tuỳ chọn)

- **CapCut Desktop:** Đóng app CapCut trước khi bấm **`✂️ CapCut`** trong Book Studio (hoặc chạy tool `capcut_save` qua MCP) để tránh CapCut tự ghi đè file đang sửa. Mọi lần lưu đều tự tạo bản sao lưu `.mcpbak`.
- **Claude × agy Orchestrator (`http://127.0.0.1:7788`):** Đây là công cụ điều phối AI agent riêng (không bắt buộc để làm video). Nếu cần dùng, xem hướng dẫn riêng trong [README.md](./README.md) và chạy `npm run doctor` → `npm start`.

---

## 5. Quy trình Git & Đồng bộ 2 máy (Mac ↔ Windows)

Dự án thường thiết kế / duyệt kịch bản trên **Mac** và render hàng loạt trên **Windows** (hoặc ngược lại). Để không bao giờ mất dữ liệu hay xung đột:

```mermaid
flowchart LR
  M1["May A (vd Mac): Sua clip trong lumreels/jobs/"] --> M2["node scripts/sync-clips.mjs export"]
  M2 --> M3["git commit & push origin dev"]
  M3 --> GH["GitHub (nhanh dev - chi chua clips/ nhe)"]
  GH --> W1["May B (vd Windows): git pull origin dev"]
  W1 --> W2["node scripts/sync-clips.mjs import"]
  W2 --> W3["Render MP4 (Book Studio hoac scripts/auto/*.cmd)"]
```

### Khi bắt đầu phiên làm việc trên máy mới
```bash
git checkout dev
git pull --no-rebase origin dev
node scripts/sync-clips.mjs import
```

### Khi kết thúc phiên làm việc (đẩy lên Git)
```bash
# 1. Nếu có tạo/sửa clip trong lumreels/jobs/, nhớ export sang clips/ trước:
node scripts/sync-clips.mjs export

# 2. Kiểm tra file thay đổi (đảm bảo không lọt .env hay file bí mật):
git status

# 3. Commit và đẩy lên nhánh dev:
git add <các-file-hoặc-thư-mục>
git commit -m "mô tả ngắn gọn nội dung vừa làm"
git push origin dev
```

### Render hàng loạt trên Windows (1 click / 1 lệnh)
Dự án có sẵn các file batch trong `scripts/auto/`:
```cmd
:: Render hàng loạt Clip 04 -> 12 của kênh BASA3D:
scripts\auto\render-clip-04-12.cmd

:: Kéo code mới nhất, import clips và render toàn bộ 1 kênh Faceless:
scripts\auto\render-channel.cmd su-viet-30s
scripts\auto\render-channel.cmd what-if-30s
```
*(Lưu ý: các file `.cmd` trong `scripts/auto/` hiện đặt đường dẫn mặc định `E:\AOO\BaSaSocial` — nếu máy Windows của bạn lưu repo ở ổ đĩa khác thì sửa dòng `cd /d ...` trong file `.cmd` trước khi chạy.)*

### Tuyệt đối KHÔNG commit lên Git
- File `.env`, `lumreels/.env`, `books/voice-settings.local.json`
- Bất kỳ API Key / Access Token nào (`ELEVENLABS_API_KEY`, `GEMINI_API_KEY`, `POSTIZ_API_KEY`, `META_ACCESS_TOKEN`...)
- Thư mục `lumreels/`, `.venv-tts/`, `videos/`, `books/renders/` (đã cấu hình sẵn trong [.gitignore](./.gitignore)).

---

## 6. Bảng tra cứu nhanh: Lệnh npm & AI Skills

### Toàn bộ lệnh `npm` ở thư mục gốc

| Lệnh | Tác dụng |
|---|---|
| `npm run books:studio` | Mở Web UI **Book Studio** tại `http://127.0.0.1:7799` |
| `npm run books:sync` | Đồng bộ danh mục 150 sách (giữ nguyên toàn bộ kịch bản & tiến độ) |
| `npm run trend:radar` | Mở Web UI **BASA3D Trend Radar** tại `http://127.0.0.1:7800` |
| `npm run test:books` | Chạy Unit + API test cho Book Studio |
| `npm run test:books:web` | Chạy E2E test giao diện Book Studio trên Chrome thật |
| `npm run start` / `npm run dev` | Chạy Claude × agy Orchestrator tại `http://127.0.0.1:7788` |
| `npm run doctor` | Kiểm tra môi trường cho Orchestrator |
| `npm run test:all` | Chạy bộ test hệ thống Orchestrator |

### Các AI Skills có sẵn (dùng trong Antigravity / Claude Code)

| Khi bạn muốn... | Skill tự kích hoạt |
|---|---|
| Làm 1 video mẹo in 3D cho kênh BASA3D | `basa3d-video` |
| Dựng bộ tranh & hình ảnh Hybrid cho 1 tập trong 150 Sách Hay | `book-hybrid-visuals` |
| Làm trọn 1 video cho kênh Faceless (`Sử Việt 30s`, `What If? Lab`...) | `faceless-channel` |
| Tạo hoạt cảnh 3D giấy cắt dán (Pop-up diorama) | `papercraft` |
| Sinh ảnh minh họa không cần API key (qua Codex CLI) | `gpt-image-bridge` |
| Viết caption đa nền tảng & đẩy bài nháp lên Postiz | `social-publish-workflow`, `social`, `copy-editing` |
| Lập kế hoạch marketing, viết ad copy, audit ads, SEO | `marketing-plan`, `content-strategy`, `ads`, `ad-creative`, `seo-audit`, `ai-seo`, `analytics`, `conversion-tracking`, `copywriting`, `product-marketing`, `marketing-loops` |

---

## 7. Xử lý các lỗi thường gặp (Troubleshooting)

| Triệu chứng / Lỗi | Nguyên nhân & Cách khắc phục nhanh |
|---|---|
| **Book Studio báo lỗi không tìm thấy LumReels / không render được MP4** | Chưa clone `lumreels/` hoặc chưa chạy `npm install` bên trong `lumreels/`. Xem lại [Bước 3.2](#bước-32--cài-đặt-lõi-dựng-video-lumreels). |
| **Giọng đọc tiếng Việt (VieNeu-TTS) không chạy hoặc treo khi tải model** | 1) Kiểm tra thư mục `.venv-tts` đã cài `vieneu` chưa ([Bước 3.3](#bước-33--cài-đặt-giọng-đọc-tiếng-việt-offline-venv-tts)).<br>2) Đảm bảo `lumreels/.env` có dòng `HF_HUB_DISABLE_XET=1` và `LUMREELS_PYTHON` trỏ đúng đường dẫn tuyệt đối tới Python trong `.venv-tts`. |
| **Báo lỗi `EADDRINUSE` khi mở Book Studio (`7799`) hoặc Trend Radar (`7800`)** | Cổng đang có phiên cũ chạy. Đổi cổng tạm thời:<br>`BOOK_STUDIO_PORT=7790 npm run books:studio`<br>`TREND_RADAR_PORT=7810 npm run trend:radar` |
| **Cảnh báo `fontcheck` hoặc vỡ dấu tiếng Việt khi render** | Do đặt chữ số trong font viết tay `Patrick Hand` (hãy đổi số sang `Be Vietnam Pro`) hoặc cỡ chữ nhỏ hơn `28px`. |
| **Lời đọc bị đè lên nhau trong video** | Trong Book Studio bấm **`⚡ Tự giãn chống chồng câu`** trên thanh Timeline. Nếu dùng CLI LumReels: kiểm `lấn sang` trong `jobs/<id>/log.txt`, dời mốc `t` trong `audio.json` rồi chạy `node cli.mjs audio <id> --export`. |
| **Xuất CapCut báo bị khóa / từ chối lưu** | Đóng hẳn phần mềm **CapCut Desktop** rồi thử lại (CapCut khóa draft khi đang mở). Nếu lỗi khi thêm text, kiểm tra `CAPCUT_TEMPLATE_DRAFT` trong `.mcp.json` đã trỏ tới 1 draft mẫu có sẵn lớp text chưa. |
| **Trend Radar không hiện kết quả Bilibili Trung Quốc** | Máy chưa cài `bili` CLI. Phần **Printables** và **MakerWorld China** vẫn chạy bình thường, không ảnh hưởng app. |
| **Đang ở nhánh `main` và thấy cấu trúc thư mục khác hoàn toàn** | Nhánh `main` là bản thử nghiệm cũ từ 09/2026. Chạy `git checkout dev` để về đúng nhánh dự án chính. |
