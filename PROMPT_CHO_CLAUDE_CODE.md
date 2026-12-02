Dán đoạn dưới vào Claude Code trong VS Code (mở thư mục `E:\AOO\claude-agy-orchestrator`):

---

Bạn đang ở project `claude-agy-orchestrator` (đọc README.md). Hãy cài đặt và kiểm chứng trên máy Windows này, làm lần lượt và dừng hỏi tôi khi có lỗi:

1. Chạy `npm test` và xác nhận 9/9 test pass.
2. Chạy `npm run doctor`. Báo lại phiên bản node, git, claude, agy và các hooks đang có trong `~/.claude/settings.json`.
   - Nếu chưa có `agy`: hướng dẫn tôi cài bằng `irm https://antigravity.google/cli/install.ps1 | iex`, rồi chạy `agy` một lần để đăng nhập Google. Chờ tôi xác nhận xong mới làm tiếp.
3. Chạy `agy --help`, rồi `npm run doctor -- --tune`. Đối chiếu args trong `~/.claude-agy/config.json` với output của `--help`: cờ prompt (`-p`), cờ stream-json, cờ bỏ hỏi quyền (dùng khi chạy trong worktree). Nếu tên cờ khác, sửa `config.json` cho đúng.
4. Chạy `npm run doctor:smoke`. Kết quả phải là `✔ agy -p hoạt động`.
5. Chạy `npm run install:claude:dry`, cho tôi xem kế hoạch thay đổi, chờ tôi đồng ý, rồi mới chạy `npm run install:claude`.
6. Kiểm tra lại: `~/.claude/settings.json` vẫn còn đủ các hook cũ (rtk, pixel-agents…); `CLAUDE.md` vẫn còn `@RTK.md`; `claude mcp list` có `claude-agy-orchestrator`.
7. Chạy `npm start` ở cửa sổ terminal riêng, mở http://127.0.0.1:7788, rồi tạo 1 task read-only cho project `E:\AOO\BaSa3D`: "Liệt kê 5 file lớn nhất trong src và mô tả ngắn từng file". Xác nhận log stream-json hiện realtime.
8. Báo tôi reload VS Code. Sau khi reload, gọi thử tool `list_orchestrator_tasks`.
