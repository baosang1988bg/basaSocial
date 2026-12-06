# Book Studio — Hệ thống Trích lục 150 Sách Hay → Video Ngắn

Web UI + API cục bộ (Node ≥ 20, **0 dependency ngoài**) để phân tích, lập kế hoạch, trích lục, quản lý kịch bản và theo dõi tiến độ làm video ngắn dọc 9:16 cho 150 đầu sách tiếng Việt, kết nối trực tiếp với **LumReels + VieNeu** trong `BaSaSocial`.

## Khởi chạy nhanh

```bash
# 1. Mở Web UI cục bộ (mặc định http://127.0.0.1:7799)
npm run books:studio

# 2. Đồng bộ lại danh mục metadata công khai (giữ nguyên toàn bộ tiến độ & dossier đã làm)
npm run books:sync

# 3. Chạy bộ test kiểm chứng
npm run test:books       # Unit test + API integration test (10 tests)
npm run test:books:web   # E2E trên Chrome thật qua CDP (5 tests)
```

## Cấu trúc thư mục

| Đường dẫn | Vai trò |
|---|---|
| `books/catalog.json` | Danh mục metadata 150 đầu sách đồng bộ từ `/api/doc/catalog` |
| `books/analyzer.mjs` | Phân loại 5 trụ cột, 3 mức bản quyền, chấm điểm tiềm năng 0–100 & chia 3 Pha |
| `books/store.mjs` | Lớp lưu trữ tiến độ (`tracker.json`), Hồ sơ trích lục, kịch bản & xuất brief LumReels |
| `books/PLAN.md` | Kế hoạch tổng thể 3 Pha & 4 công thức kịch bản video (A/B/C/D) |
| `books/dossiers/*.md` | Hồ sơ trích lục từng quyển sách (chỉnh sửa trực tiếp được trên Web UI) |
| `books/exports/*.txt` | File brief đã xuất sẵn để chạy `node lumreels/cli.mjs make ...` |
| `book-studio/server.mjs` | HTTP API + SSE server (`127.0.0.1:7799`) |
| `book-studio/web/` | Giao diện Web UI 5 phân hệ (Tổng quan, Kế hoạch/Kanban, Kho 150 Sách, Hàng đợi Video, Nhật ký) |

## Năm phân hệ trên Web UI

1. **Tổng quan & Phân tích:** 6 thẻ KPI, khối **Đã làm gì / Chưa làm gì**, biểu đồ 5 trụ cột, phân tầng bản quyền và Top 10 sách tiềm năng nhất.
2. **Kế hoạch & Kanban:** Lộ trình 3 Pha (10 → 20 → 120 cuốn) và Bảng Kanban 6 trạng thái (`Chưa làm` → `Đang nghiên cứu` → `Đã trích lục` → `Đã viết kịch bản` → `Đã render MP4` → `Đã đăng`).
3. **Kho 150 Sách:** Tìm kiếm, lọc đa chiều và mở **Drawer Chi tiết Sách** (Checklist 7 bước, trình biên tập Markdown `dossier.md` + nút tạo khung mẫu tự động, quản lý từng tập kịch bản).
4. **Hàng đợi Video:** Quản lý tập trung toàn bộ tập video, đổi trạng thái trực tiếp và bấm **Xuất LumReels** sinh file brief `.txt`.
5. **Nhật ký Cập nhật:** Tự động ghi lại mọi thay đổi trạng thái + cho phép ghi nhanh nhật ký tiến độ thủ công.
