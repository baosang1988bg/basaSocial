#!/usr/bin/env node
// Cài đặt AN TOÀN vào ~/.claude: backup trước, chỉ THÊM (merge), không xoá/ghi đè hooks, env, plugins, rules đang có.
//   node scripts/install.mjs --dry-run    xem trước, không ghi gì
//   node scripts/install.mjs              cài
//   node scripts/install.mjs --uninstall  gỡ đúng những gì đã thêm
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const APP_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLAUDE_DIR = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
const DRY = process.argv.includes('--dry-run');
const UNINSTALL = process.argv.includes('--uninstall');
const SKIP_MCP = process.argv.includes('--skip-mcp');
const MARK_START = '<!-- agy-orchestrator:start -->';
const MARK_END = '<!-- agy-orchestrator:end -->';
// Nhận diện hook của mình theo tên file, KHÔNG theo tên thư mục (thư mục có thể là BaSaSocial, v.v.)
const HOOK_RE = /\/hooks\/(tool|stop)-failure\.mjs/;
const MCP_NAME = 'claude-agy-orchestrator';
const fwd = (p) => p.replace(/\\/g, '/');

const SETTINGS = path.join(CLAUDE_DIR, 'settings.json');
const CLAUDE_MD = path.join(CLAUDE_DIR, 'CLAUDE.md');
const SKILL_DST = path.join(CLAUDE_DIR, 'skills', 'antigravity-agents');
const SKILL_SRC = path.join(APP_DIR, 'skill', 'antigravity-agents');
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const BACKUP_DIR = path.join(CLAUDE_DIR, 'backups', `agy-orchestrator-${stamp}`);

const say = (...a) => console.log(...a);
const plan = [];

// Shell form (chạy qua Git Bash/PowerShell trên Windows) để tương thích mọi phiên bản Claude Code
const hookCmd = (file) => `node "${fwd(path.join(APP_DIR, 'hooks', file))}"`;
const OUR_HOOKS = {
  PostToolUseFailure: { hooks: [{ type: 'command', command: hookCmd('tool-failure.mjs'), timeout: 10 }] },
  StopFailure: { hooks: [{ type: 'command', command: hookCmd('stop-failure.mjs'), timeout: 15 }] },
};

function backup(file) {
  if (!fs.existsSync(file) || DRY) return;
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const dst = path.join(BACKUP_DIR, path.basename(file));
  fs.statSync(file).isDirectory() ? fs.cpSync(file, dst, { recursive: true }) : fs.copyFileSync(file, dst);
}

const isOurs = (h) => (typeof h?.command === 'string' && HOOK_RE.test(fwd(h.command))) || (Array.isArray(h?.args) && h.args.some((a) => HOOK_RE.test(fwd(String(a)))));
const countHooks = (s) => Object.fromEntries(Object.entries(s.hooks || {}).map(([k, v]) => [k, (v || []).reduce((n, g) => n + (g.hooks?.length || 0), 0)]));

// Chỉ bỏ hook của mình; group chỉ bị xoá khi nó trống DO việc bỏ hook của mình
const removeOurs = (groups) => groups.flatMap((g) => {
  if (!Array.isArray(g?.hooks) || !g.hooks.some(isOurs)) return [g];
  const rest = g.hooks.filter((h) => !isOurs(h));
  return rest.length ? [{ ...g, hooks: rest }] : [];
});

// ---------- settings.json ----------
function mergeSettings() {
  let text = '{}';
  if (fs.existsSync(SETTINGS)) text = fs.readFileSync(SETTINGS, 'utf8');
  let s;
  try { s = JSON.parse(text); } catch (e) { throw new Error(`settings.json không phải JSON hợp lệ — KHÔNG sửa. Hãy sửa tay trước. (${e.message})`); }
  const before = JSON.stringify(s);
  const countBefore = countHooks(s);
  s.hooks ??= {};
  for (const [event, group] of Object.entries(OUR_HOOKS)) {
    s.hooks[event] ??= [];
    // xoá bản cũ của chính mình (nếu cài lại / đổi đường dẫn), giữ nguyên mọi hook khác
    s.hooks[event] = removeOurs(s.hooks[event]);
    if (!UNINSTALL) s.hooks[event].push(group);
    if (!s.hooks[event].length) delete s.hooks[event];
  }
  if (!Object.keys(s.hooks).length) delete s.hooks;
  const countAfter = countHooks(s);

  // Kiểm chứng: bỏ phần của mình đi thì phải y hệt bản gốc (trừ chính hook cũ của mình)
  const strip = (o) => { const c = structuredClone(o); for (const ev of Object.keys(c.hooks || {})) { c.hooks[ev] = removeOurs(c.hooks[ev]); if (!c.hooks[ev].length && OUR_HOOKS[ev]) delete c.hooks[ev]; } if (c.hooks && !Object.keys(c.hooks).length) delete c.hooks; return JSON.stringify(c); };
  if (strip(JSON.parse(before)) !== strip(s)) throw new Error('Kiểm chứng merge thất bại — huỷ để bảo toàn cấu hình cũ.');

  plan.push(`settings.json: hooks trước ${JSON.stringify(countBefore)} → sau ${JSON.stringify(countAfter)} (các key khác giữ nguyên: ${Object.keys(s).filter((k) => k !== 'hooks').join(', ') || '—'})`);
  if (!DRY) { backup(SETTINGS); fs.mkdirSync(CLAUDE_DIR, { recursive: true }); fs.writeFileSync(SETTINGS, JSON.stringify(s, null, 2) + '\n'); }
}

// ---------- CLAUDE.md ----------
function mergeClaudeMd() {
  const cur = fs.existsSync(CLAUDE_MD) ? fs.readFileSync(CLAUDE_MD, 'utf8') : '';
  const block = `${MARK_START}\n${fs.readFileSync(path.join(APP_DIR, 'templates', 'CLAUDE.orchestrator.md'), 'utf8').trim()}\n${MARK_END}`;
  const re = new RegExp(`\\n*${MARK_START}[\\s\\S]*?${MARK_END}\\n?`);
  let next;
  if (UNINSTALL) next = cur.replace(re, '\n');
  else if (re.test(cur)) next = cur.replace(re, `\n\n${block}\n`);
  else next = (cur ? cur.replace(/\s*$/, '\n\n') : '') + block + '\n';
  const keep = cur.replace(re, '').trim();
  if (!next.includes(keep)) throw new Error('Kiểm chứng CLAUDE.md thất bại — huỷ.');
  plan.push(`CLAUDE.md: ${UNINSTALL ? 'gỡ khối agy-orchestrator' : re.test(cur) ? 'cập nhật khối agy-orchestrator' : 'thêm khối agy-orchestrator vào cuối'} (giữ nguyên ${cur.split('\n').length} dòng hiện có, gồm cả @import như @RTK.md)`);
  if (!DRY && next !== cur) { backup(CLAUDE_MD); fs.writeFileSync(CLAUDE_MD, next); }
}

// ---------- Skill ----------
function installSkill() {
  if (UNINSTALL) {
    plan.push(`skill: chuyển ${SKILL_DST} vào backup`);
    if (!DRY && fs.existsSync(SKILL_DST)) { backup(SKILL_DST); fs.rmSync(SKILL_DST, { recursive: true, force: true }); }
    return;
  }
  plan.push(`skill: ${fs.existsSync(SKILL_DST) ? 'cập nhật (bản cũ được backup)' : 'cài mới'} ${SKILL_DST}`);
  if (!DRY) { backup(SKILL_DST); fs.mkdirSync(SKILL_DST, { recursive: true }); fs.cpSync(SKILL_SRC, SKILL_DST, { recursive: true }); }
}

// ---------- MCP ----------
function claudeCli(args) {
  if (process.platform === 'win32') args = args.map((a) => (/[\s"]/.test(a) ? `"${a.replace(/"/g, '\\"')}"` : a));
  const r = spawnSync('claude', args, { encoding: 'utf8', shell: process.platform === 'win32', windowsHide: true, timeout: 120000 });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
}
function registerMcp() {
  if (SKIP_MCP) return plan.push('MCP: bỏ qua (--skip-mcp)');
  const list = claudeCli(['mcp', 'list']);
  if (list.code == null) return plan.push('MCP: KHÔNG tìm thấy lệnh `claude` — đăng ký tay (xem README)');
  const exists = list.out.includes(MCP_NAME);
  const mcpPath = fwd(path.join(APP_DIR, 'server', 'mcp.mjs'));
  if (UNINSTALL) {
    plan.push(`MCP: gỡ ${MCP_NAME} (user scope)`);
    if (!DRY && exists) say(claudeCli(['mcp', 'remove', '-s', 'user', MCP_NAME]).out.trim());
    return;
  }
  if (exists) {
    plan.push(`MCP: đăng ký lại ${MCP_NAME} → node ${mcpPath}`);
    if (!DRY) claudeCli(['mcp', 'remove', '-s', 'user', MCP_NAME]);
  } else plan.push(`MCP: claude mcp add -s user ${MCP_NAME} -- node ${mcpPath}`);
  if (!DRY) {
    const r = claudeCli(['mcp', 'add', '-s', 'user', MCP_NAME, '--', 'node', mcpPath]);
    say(r.out.trim());
    if (r.code !== 0) throw new Error('Đăng ký MCP thất bại');
  }
}

try {
  say(`${DRY ? '[DRY-RUN] ' : ''}${UNINSTALL ? 'Gỡ' : 'Cài'} claude-agy-orchestrator\n  App: ${APP_DIR}\n  Claude config: ${CLAUDE_DIR}\n`);
  mergeSettings();
  mergeClaudeMd();
  installSkill();
  registerMcp();
  say(plan.map((p) => '• ' + p).join('\n'));
  if (!DRY && fs.existsSync(BACKUP_DIR)) say(`\nBackup: ${BACKUP_DIR}`);
  say(DRY ? '\nChưa ghi gì. Chạy lại không có --dry-run để áp dụng.' : '\nXong. Khởi động lại Claude Code (VS Code: Reload Window) để nạp hooks/MCP/skill.');
} catch (e) {
  console.error('\n✘ ' + e.message + '\nKhông có thay đổi nào được ghi sau bước lỗi. Backup (nếu có): ' + BACKUP_DIR);
  process.exit(1);
}
