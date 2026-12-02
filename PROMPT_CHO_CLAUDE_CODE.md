Dán đoạn dưới vào Claude Code trong VS Code (mở thư mục `E:\AOO\BaSaSocial`):

---

Bạn đang ở `E:\AOO\BaSaSocial` — đây là bản CHÍNH của orchestrator Claude × agy (đọc README.md). Thư mục `E:\AOO\claude-agy-orchestrator` là bản cũ: KHÔNG sửa, KHÔNG commit gì ở đó.
Làm lần lượt trên Windows. Gặp lỗi thì dừng và hỏi tôi. KHÔNG push, KHÔNG `git stash pop`, KHÔNG xoá file khi chưa hỏi tôi.

**A. Chốt bản BaSaSocial**
1. Xoá khoá git bị bỏ lại: `Remove-Item .git\stale-*-lock`.
2. Chạy `npm test` → phải 12/12 pass.
3. `git status` + `git diff --stat`: phải chỉ có 12 file sửa + `.gitattributes` mới. Tóm tắt cho tôi, rồi commit với message "Ho tro project lam clip (link/copyBack/exclude, autostash), sua install + busy". Hỏi tôi trước khi `git push`.

**B. Cài vào Claude Code**
4. `npm run doctor`, rồi `npm run doctor -- --tune`, rồi `npm run doctor:smoke` → phải thấy `✔ agy -p hoạt động`. Chưa có agy thì hướng dẫn tôi cài và đăng nhập, chờ tôi xác nhận.
5. `npm run install:claude:dry` → cho tôi xem kế hoạch, chờ tôi đồng ý → `npm run install:claude`.
6. Kiểm tra: trong `~/.claude/settings.json` 2 hook `PostToolUseFailure` / `StopFailure` trỏ tới `E:/AOO/BaSaSocial/hooks/...` (không còn đường dẫn `claude-agy-orchestrator`, không bị nhân đôi), các hook cũ (rtk, pixel-agents…) còn nguyên; `claude mcp list` có `claude-agy-orchestrator` trỏ tới `BaSaSocial\server\mcp.mjs`.
7. Bảo tôi chạy `npm start` ở terminal riêng và mở http://127.0.0.1:7788 → Settings: project LoreReels phải hiện "⚠ 1 stash".

**C. Dọn LoreReels để làm clip được trong worktree** (`E:\AOO\LoreReels`)
8. Chạy `git stash list`, `git stash show --stat stash@{0}`, `git status`. Giải thích cho tôi stash chứa gì (code nối giọng BaSaTTS/Adam Sang). Chờ tôi đồng ý rồi mới `git stash pop`. Có xung đột thì dừng.
9. Trước khi add file mới, bổ sung `.gitignore` để media và thư viện KHÔNG vào git: `bgm/`, `projects/*/assets/`, `projects/*/output/`, `remotion/node_modules/`, `remotion/out/`, `tools/clip-grabber/.venv/`, `*.mp4`, `*.mov`, `*.mp3`, `*.wav`, `*.m4a`.
10. `git add -A --dry-run` → cho tôi xem danh sách (chỉ được có code, storyboard, script, research, `.agy-orchestrator.json`, `tools/check_clips.py`). Tôi đồng ý thì commit "LoreReels: BaSaTTS voice, remotion, tools, config orchestrator".
11. Chạy `.venv\Scripts\python.exe -X utf8 tools\check_clips.py` → báo kết quả từng tập.

**D. Chạy thử 1 clip qua orchestrator**
12. Bảo tôi Reload Window VS Code. Sau đó gọi `list_orchestrator_tasks` để chắc MCP chạy.
13. Gọi `delegate_to_agy` với `cwd: "E:\\AOO\\LoreReels"`, `mode: "worktree-write"`, brief: "Render lại tập 004 bằng `.venv\Scripts\python.exe -X utf8 main.py render projects\004_pokemon_mewtwo`. Không sửa src/. Khi xong báo đường dẫn output.mp4 và thời lượng."
14. Review: đọc diff (chỉ nên là storyboard cập nhật duration), xem kết quả check `clips`, mở `output.mp4` trong worktree cho tôi xem thử. Tôi đồng ý thì `review_and_merge_agy_task` → `approve_merge`, rồi xác nhận `projects\004_pokemon_mewtwo\output\output.mp4` đã được chép về LoreReels (copyBack) và Settings không còn "⚠ stash".
