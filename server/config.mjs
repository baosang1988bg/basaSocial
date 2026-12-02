// Cấu hình chung. Ưu tiên: biến môi trường > ~/.claude-agy/config.json > mặc định.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const APP_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DATA_DIR = process.env.ORCH_DATA_DIR || path.join(os.homedir(), '.claude-agy');
export const CONFIG_FILE = path.join(DATA_DIR, 'config.json');

const DEFAULTS = {
  port: 7788,
  host: '127.0.0.1',
  // Thư mục chứa các project (mặc định: thư mục cha của orchestrator, vd E:\AOO)
  projectsRoot: path.dirname(APP_DIR),
  worktreesDir: path.join(DATA_DIR, 'worktrees'),
  agy: {
    // command: mảng [exe, ...args cố định]. Ví dụ test: ["node", "test/fixtures/fake-agy.mjs"]
    command: ['agy'],
    // {prompt} và {model} được thay thế. Cờ stream-json sẽ được doctor tự dò và ghi vào đây.
    args: ['-p', '{prompt}', '--output-format', 'stream-json'],
    modelArgs: ['--model', '{model}'],
    // Chỉ thêm khi chạy trong worktree cô lập (không bao giờ trên repo chính)
    writeArgs: ['--dangerously-skip-permissions'],
    readOnlyArgs: [],
    timeoutMinutes: 30,
  },
  claude: {
    command: ['claude'],
    args: ['-p', '{prompt}', '--output-format', 'stream-json', '--verbose'],
    modelArgs: ['--model', '{model}'],
    // Claude review trong worktree cần quyền sửa file + chạy test
    writeArgs: ['--permission-mode', 'acceptEdits', '--allowedTools', 'Bash,Read,Edit,Write,Glob,Grep'],
    readOnlyArgs: ['--permission-mode', 'plan'],
    timeoutMinutes: 30,
  },
  checks: { timeoutSeconds: 600 },
  failureThreshold: 3,
  failureWindowMinutes: 15,
};

function deepMerge(base, over) {
  if (!over || typeof over !== 'object' || Array.isArray(over)) return over ?? base;
  const out = { ...base };
  for (const [k, v] of Object.entries(over)) {
    out[k] = v && typeof v === 'object' && !Array.isArray(v) && base?.[k] && typeof base[k] === 'object'
      ? deepMerge(base[k], v) : v;
  }
  return out;
}

export function loadConfig() {
  let file = {};
  try { file = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')); } catch { /* chưa có file */ }
  const cfg = deepMerge(DEFAULTS, file);
  if (process.env.ORCH_PORT) cfg.port = Number(process.env.ORCH_PORT);
  if (process.env.ORCH_PROJECTS_ROOT) cfg.projectsRoot = process.env.ORCH_PROJECTS_ROOT;
  if (process.env.ORCH_AGY_CMD) cfg.agy.command = JSON.parse(process.env.ORCH_AGY_CMD);
  if (process.env.ORCH_CLAUDE_CMD) cfg.claude.command = JSON.parse(process.env.ORCH_CLAUDE_CMD);
  return cfg;
}

export function saveConfigPatch(patch) {
  let file = {};
  try { file = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')); } catch { /* empty */ }
  const merged = deepMerge(file, patch);
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(merged, null, 2));
  return merged;
}

export const config = loadConfig();
export const baseUrl = () => `http://${config.host}:${config.port}`;
