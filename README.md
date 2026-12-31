> **Người mới bắt đầu dự án BaSaSocial?** Xem ngay **[GUIDE.md](./GUIDE.md)** — hướng dẫn cài đặt môi trường và sử dụng toàn bộ hệ thống chi tiết từng bước (macOS & Windows), không cần hỏi thêm.

# Claude × agy Orchestrator

Claude Code là **đầu não** (Plan / Route / Review). Google Antigravity CLI (`agy`) là **Executor**. Web UI cục bộ cho bạn xem và can thiệp mọi lúc.

```
Bạn (VS Code chat hoặc Web UI)
   │
   ▼
Claude Plan & Route ──► agy Execute (git worktree cô lập) ──► Checks (typecheck/lint/test)
                                                                │
                              Approve & Merge ◄── Claude Review & Edit (tự sửa lỗi nhỏ / yêu cầu rework)
```

- **Không cần `npm install`**: chỉ dùng Node built-in (Node ≥ 20). Web UI là HTML/JS thuần, không có bước build.
- Mọi task (từ IDE qua MCP, từ Web UI, từ hook) hiện chung trên một bảng Kanban.
- Dữ liệu lưu ở `~/.claude-agy/` (tasks, logs, worktrees, config). Không đụng vào các project của bạn trừ khi bạn bấm **Approve & Merge**.

## Cài đặt (Windows, PowerShell)

```powershell
cd E:\AOO\claude-agy-orchestrator   # tên thư mục tuỳ ý (vd BaSaSocial)

# 1. Kiểm tra môi trường + cấu hình ~/.claude hiện có
npm run doctor

# 2. Chưa có agy thì cài, rồi chạy "agy" một lần để đăng nhập Google OAuth
irm https://antigravity.google/cli/install.ps1 | iex
agy

# 3. Tự chỉnh cờ agy theo đúng `agy --help` trên máy bạn, rồi chạy thử agy -p thật
npm run doctor -- --tune
npm run doctor:smoke

# 4. Xem trước những gì sẽ thêm vào ~/.claude (không ghi gì)
npm run install:claude:dry
# 5. Cài thật: backup → thêm 2 hook, khối luật CLAUDE.md, skill, đăng ký MCP (user scope)
npm run install:claude

# 6. Mở dashboard
npm start        # http://127.0.0.1:7788
```

Sau đó trong VS Code: `Ctrl+Shift+P` → **Developer: Reload Window**.

> Khi Claude gọi tool MCP mà backend chưa chạy, MCP server sẽ tự bật backend ngầm, nên bước `npm start` chỉ cần khi bạn muốn mở dashboard.

### Những gì `install:claude` thay đổi (đều backup trước vào `~/.claude/backups/agy-orchestrator-<thời gian>/`)

| File | Thay đổi |
|---|---|
| `~/.claude/settings.json` | Thêm 1 hook `PostToolUseFailure` + 1 hook `StopFailure`. Hooks khác (rtk, pixel-agents…), `env`, `enabledPlugins` được giữ nguyên. Script tự kiểm chứng: bỏ phần mới thêm thì file phải y hệt bản gốc, sai là huỷ. |
| `~/.claude/CLAUDE.md` | Thêm khối nằm giữa `<!-- agy-orchestrator:start/end -->` vào cuối file. `@RTK.md` và các rule cũ giữ nguyên. |
| `~/.claude/skills/antigravity-agents/` | Skill Plan → Execute → Review Gate |
| MCP (user scope) | `claude mcp add -s user claude-agy-orchestrator -- node <path>/server/mcp.mjs` |

Gỡ bỏ: `npm run uninstall:claude`. Lệnh này chỉ gỡ đúng những gì đã thêm.

## Dùng trong VS Code (chat với Claude)

Claude có 4 tool MCP:

- `delegate_to_agy(task, cwd?, mode, model?, context?)`: giao việc cho agy. `cwd` mặc định là project đang mở, nên chuyển qua lại giữa các project trong `E:\AOO` không cần chọn gì.
- `get_orchestrator_task(taskId, wait_seconds)`: theo dõi task chạy lâu.
- `review_and_merge_agy_task(taskId, approve_merge | request_rework | abort, reviewNotes)`
- `list_orchestrator_tasks()`

**Auto-handoff:**
- Luật trong `CLAUDE.md` và skill hướng dẫn Claude tự giao việc khi: thiếu tool (browser/research), cần context lớn, có việc chạy song song được, hoặc đã sửa lỗi thất bại ≥ 2 lần.
- Hook `PostToolUseFailure`: có 3 lần tool lỗi trong 15 phút thì chèn ngữ cảnh nhắc Claude chuyển sang agy, đồng thời hiện cảnh báo trên Web UI.
- Hook `StopFailure` (Claude dừng vì rate limit / lỗi API / hết quota): lưu prompt cuối và `git status`, rồi tạo task trên Web UI với nút **Resume with Antigravity (agy)**. Khi backend không chạy, gõ `npm run resume`.

Bạn cũng có thể nói thẳng với Claude: *"giao phần này cho agy"*.

## Cài trên máy khác / tài khoản khác

Mỗi máy tự đăng nhập Claude và Google riêng. Không cần chép gì từ `~/.claude-agy` hay `~/.claude` của máy cũ.

1. Cần có: **Node ≥ 20**, **git**, **Claude Code** (đã đăng nhập), **agy** (`irm https://antigravity.google/cli/install.ps1 | iex`, rồi gõ `agy` để đăng nhập Google).
2. Giải nén thư mục `claude-agy-orchestrator` vào **thư mục chứa các project** trên máy đó (vd `D:\Projects\claude-agy-orchestrator`). Các thư mục cùng cấp sẽ tự hiện trong danh sách project.
   Muốn đặt chỗ khác: tạo `~/.claude-agy/config.json` với `{ "projectsRoot": "D:\\Projects" }`.
3. Mở terminal **mới** trong thư mục đó:
   ```powershell
   npm test
   npm run doctor -- --tune
   npm run doctor:smoke
   npm run install:claude:dry
   npm run install:claude
   npm start
   ```
4. VS Code: **Developer: Reload Window**.

Nếu orchestrator báo "Không tìm thấy lệnh claude/agy" dù terminal chạy được: lấy đường dẫn bằng `(Get-Command agy).Source` và ghi vào `~/.claude-agy/config.json` → `"agy": { "command": ["<đường dẫn>"] }`.

## Web UI

- **Kanban 5 cột**: Inbox → Claude Planning → Gemini (agy) Executing → Claude Review & Edit → Done / Merged. Có lọc theo project và ô tìm kiếm.
- **Drawer chi tiết**: Brief (sửa được), Live Logs (stream-json realtime), Diff (*Gemini làm* và *Bản cuối sau Claude review*), Review Report (checks + nhận xét Claude).
- **Nút điều khiển**: Force Handoff to Gemini, Send Back for Rework, Let Claude Fix, Approve & Merge Worktree, Stop Process, Abort.
- **Settings / Health**: phiên bản claude/agy, cờ agy phát hiện được, MCP đã đăng ký chưa, danh sách project (ghim ★), worktree đang tồn tại (nút Dọn).

## Cấu hình theo từng project (tuỳ chọn)

Đặt file `.agy-orchestrator.json` ở gốc project:

```json
{
  "checks": { "typecheck": "npm run typecheck", "lint": "npm run lint", "test": "npm test" },
  "setup": "npm run worktree:prepare",
  "linkNodeModules": true
}
```

Không có file này thì hệ thống tự đoán từ các script `typecheck` / `lint` / `test` trong `package.json`. Worktree mới được link `node_modules` từ repo chính (junction) để test chạy được ngay.

### Project làm clip / media (ảnh, voice, video)

Worktree chỉ chứa những gì **đã commit**. File media thường không nằm trong git, nên cần khai báo thêm:

```json
{
  "link": [".venv", "bgm", "remotion/node_modules", "projects/*/assets", "configs/.env"],
  "copyBack": ["projects/*/output", "projects/*/_work", "projects/*/assets"],
  "exclude": ["*.mp4", "*.mov", "*.mp3", "*.wav", "*.png", "*.jpg", "*.jpeg", "*.webp"],
  "linkNodeModules": false,
  "checks": { "clips": ".venv\\Scripts\\python.exe -X utf8 tools\\check_clips.py" }
}
```

| Khoá | Ý nghĩa |
|---|---|
| `link` | Nối (junction) thư mục/file từ repo chính sang worktree để agent dùng được ngay: môi trường Python, nhạc nền, asset sẵn có. Tự loại khỏi git. Hỗ trợ `*` trong từng đoạn đường dẫn. |
| `copyBack` | Khi **Approve & Merge**, chép các thư mục này từ worktree về project chính (video thành phẩm, audio đã đọc, asset mới tải). Bỏ qua các link. |
| `exclude` | Thêm vào `.git/info/exclude` để file media không bị commit nhầm. |

**Merge khi project đang sửa dở:** nếu thay đổi dở nằm ở file khác với file task sửa, orchestrator merge kèm `--autostash` (git tự cất rồi trả lại, không còn sót stash). Nếu trùng file thì dừng và liệt kê file trùng. Trang Settings hiện **⚠ N stash** cho project còn code nằm trong `git stash`.

## Cấu hình chung: `~/.claude-agy/config.json`

```json
{
  "port": 7788,
  "projectsRoot": "E:\\AOO",
  "agy": { "args": ["-p", "{prompt}", "--output-format", "stream-json"], "writeArgs": ["--dangerously-skip-permissions"], "timeoutMinutes": 30 },
  "failureThreshold": 3
}
```

`writeArgs` **chỉ** được dùng khi agy chạy trong worktree cô lập, không bao giờ dùng trên repo chính. Ở chế độ read-only, nếu agent vẫn sửa file trong repo, task sẽ bị gắn cờ ⚠ đỏ.

## An toàn

- Server chỉ lắng nghe `127.0.0.1` và chặn request có `Origin` lạ.
- Merge không đụng vào file đang sửa dở trong repo chính (tự `--autostash` nếu không trùng file, trùng thì dừng). Merge lỗi thì tự `merge --abort`.
- Không push, không đụng remote.

## Test

```
npm test      # e2e với agent giả: pipeline, worktree, merge, rework, hooks, MCP stdio, project media, install
```

## Cấu trúc

```
server/  config · store (JSON) · git (worktree) · runner (spawn agy/claude) · checks · pipeline · projects · health · index (HTTP+SSE) · mcp (stdio)
hooks/   tool-failure.mjs · stop-failure.mjs
skill/antigravity-agents/SKILL.md
templates/CLAUDE.orchestrator.md
scripts/ install · doctor · resume-with-agy
web/     index.html · app.js · style.css
```
