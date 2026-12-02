---
name: antigravity-agents
description: Giao việc cho Google Antigravity (agy/Gemini) làm executor qua MCP claude-agy-orchestrator, rồi Claude review & sửa trước khi merge. Dùng khi task cần context lớn, refactor diện rộng, research/web/browser, chạy song song để tiết kiệm token, hoặc khi Claude kẹt (sửa lỗi thất bại ≥2 lần, thiếu tool, lỗi API/limit).
---

# Antigravity Agents — Claude Brain → agy Execute → Claude Review & Edit

Claude là đầu não (plan, route, review). `agy` là executor. Mọi kết quả từ `agy` phải qua Review Gate.

## 1. Khi nào giao cho agy

Giao khi có ít nhất 1 điều kiện:
- Cần đọc/sửa rất nhiều file (refactor diện rộng, migrate API, đổi tên hàng loạt) hoặc cần context rất lớn.
- Cần research web, đọc docs ngoài, thao tác browser mà phiên Claude hiện tại không có tool.
- Có phần việc độc lập có thể chạy song song trong lúc Claude làm phần kiến trúc/logic lõi.
- Claude đã thử sửa cùng một lỗi ≥ 2 lần không thành, hoặc hook báo nhiều tool lỗi liên tiếp.
- Second opinion / code review độc lập (dùng `mode: "read-only"`).

KHÔNG giao: thay đổi kiến trúc cốt lõi, quyết định thiết kế, việc nhỏ < 5 phút, thao tác cần secrets/credential, deploy/push.

## 2. Viết brief (agy KHÔNG thấy hội thoại này)

Brief phải tự đủ, gồm:
1. **Mục tiêu** — 1–2 câu, kết quả cuối cùng mong muốn.
2. **Bối cảnh** — stack, đường dẫn file liên quan cụ thể, quy ước code của repo (trích từ CLAUDE.md/AGENTS.md nếu cần).
3. **Các bước** — đánh số, cụ thể.
4. **Ràng buộc** — file/thư mục không được đụng, không thêm dependency nếu không cần, không push.
5. **Tiêu chí hoàn thành** — lệnh phải pass (vd `npm run typecheck`, `npm test`), hành vi cần đúng.
6. **Đã thử gì / lỗi gì** (nếu đang kẹt) → đưa vào `context`.

## 3. Gọi tool

- Sửa code: `delegate_to_agy({ task: <brief>, mode: "worktree-write", context })` → chạy trong git worktree cô lập (`branch agy/<taskId>`), không đụng file Claude đang sửa.
- Research/review: `delegate_to_agy({ task, mode: "read-only" })`.
- Nếu kết quả báo `STILL RUNNING` → làm việc khác rồi gọi `get_orchestrator_task({ taskId, wait_seconds: 300 })`.
- Song song: có thể gọi nhiều `delegate_to_agy` cho các phần độc lập.

## 4. Review Gate (BẮT BUỘC — không bao giờ tin mù quáng)

1. Đọc toàn bộ `gitDiff` trả về (hoặc `git -C <worktreePath> diff <baseRef>`).
2. Chạy typecheck/lint/test trong `worktreePath` (tool đã chạy sẵn 1 lần, xem mục Checks — vẫn phải tự xác nhận phần quan trọng).
3. Đối chiếu với yêu cầu gốc: có làm đủ? có sửa lan sang chỗ không liên quan? có code chết, secret, console.log thừa?
4. Quyết định:
   - Lỗi nhỏ → **Claude tự sửa trực tiếp trong `worktreePath`**, chạy lại test, rồi `review_and_merge_agy_task({ taskId, action: "approve_merge", reviewNotes })`.
   - Sai hướng / thiếu nhiều → `review_and_merge_agy_task({ taskId, action: "request_rework", reviewNotes: <yêu cầu cụ thể> })` (tối đa 2 vòng, sau đó Claude tự làm).
   - Không dùng được → `action: "abort"`.
5. Repo chính đang sửa dở file KHÁC → merge tự dùng `--autostash`, không cần làm gì. Merge bị từ chối vì sửa dở ĐÚNG file task thay đổi → báo người dùng danh sách file đó, **không tự stash/reset**. Không bao giờ để code nằm lại trong `git stash`: nếu dashboard báo "⚠ N stash" thì nhắc người dùng `git stash list` / `git stash pop`.
6. Báo người dùng: agy đã làm gì, Claude đã sửa gì thêm, kết quả test, link dashboard.

## 5. Project làm clip / media (vd LoreReels)

- Một clip = 1 task `worktree-write`: brief nêu rõ slug, các bước (storyboard → asset → voice → render) và lệnh render cụ thể của project.
- Trong git chỉ có file chữ (storyboard, script, research). Asset/voice/video nằm ngoài git: project khai báo trong `.agy-orchestrator.json`:
  - `link`: thứ mượn từ repo chính vào worktree (`.venv`, `bgm`, `projects/*/assets`…).
  - `copyBack`: thư mục kết quả chép về repo chính khi Approve & Merge (`projects/*/output`, `projects/*/_work`).
  - `exclude`: đuôi file media không được commit.
- Review clip = đọc diff storyboard/script + mở `output.mp4` trong worktree xem thử. Video chỉ về project chính sau khi merge.
- Code cần cho render (src/, tools/, remotion/) phải đã **commit** — worktree chỉ có những gì đã commit.

## 6. Dashboard

Mọi task (từ IDE hay Web UI) hiện chung ở http://127.0.0.1:7788 — người dùng có thể Force Handoff, Rework, Let Claude Fix, Approve & Merge, Stop bất kỳ lúc nào.
