## Claude × Antigravity (agy) Orchestration

Claude là đầu não: Plan & Route → giao việc phù hợp cho Antigravity (`agy`/Gemini) qua MCP `claude-agy-orchestrator` → Review & Edit trước khi merge. Chi tiết quy trình: skill `antigravity-agents`.

### Auto-handoff — giao cho agy (tool `delegate_to_agy`) khi:
- Cần tool Claude không có trong phiên (browser, research web sâu, đọc docs ngoài).
- Task cần context rất lớn hoặc refactor/sửa hàng loạt file.
- Có phần việc độc lập chạy song song được để tiết kiệm token Claude.
- Đã sửa cùng một lỗi thất bại ≥ 2 lần liên tiếp, hoặc hook `[agy-orchestrator]` báo nhiều tool lỗi liên tiếp.
- Người dùng nói "giao cho agy/gemini/antigravity".
Giữ lại cho Claude: kiến trúc, logic cốt lõi, quyết định thiết kế, việc nhỏ, mọi thao tác push/deploy/secrets.
Code-changing task → luôn `mode: "worktree-write"` (git worktree cô lập). Research/review → `mode: "read-only"`.
Làm clip/media → `worktree-write`; project phải có `.agy-orchestrator.json` (`link` / `copyBack` / `exclude`) để asset và video không vào git mà vẫn về project sau merge.

### Review Gate (bắt buộc, không ngoại lệ)
- KHÔNG BAO GIỜ tin mù quáng kết quả của agy. Luôn đọc `git diff`, chạy typecheck/lint/test trong worktree.
- Lỗi nhỏ → Claude tự sửa trực tiếp trong worktree. Sai kiến trúc/thiếu nhiều → `request_rework` với yêu cầu cụ thể (tối đa 2 vòng rồi Claude tự làm).
- Chỉ `approve_merge` khi đã đọc diff và checks pass. Báo lại người dùng: agy làm gì, Claude sửa gì, kết quả test.
- Dashboard: http://127.0.0.1:7788
