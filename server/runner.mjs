// Chạy agy / claude ở chế độ headless, stream từng dòng (stream-json hoặc text) vào log task.
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { config } from './config.mjs';
import { addEvent } from './store.mjs';

const running = new Map(); // taskId -> child

// Windows: nạp lại PATH từ registry (User + Machine) để thấy tool vừa cài mà không cần mở lại terminal,
// và thêm các thư mục cài mặc định của claude / agy.
export function refreshWindowsPath() {
  if (process.platform !== 'win32') return;
  const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
    "[Environment]::GetEnvironmentVariable('Path','Machine')+';'+[Environment]::GetEnvironmentVariable('Path','User')"],
  { encoding: 'utf8', windowsHide: true, timeout: 10000 });
  const home = process.env.USERPROFILE || '';
  const local = process.env.LOCALAPPDATA || '';
  const extra = [
    path.join(home, '.local', 'bin'),
    path.join(local, 'Programs', 'Antigravity', 'bin'),
    path.join(local, 'Programs', 'Antigravity'),
    path.join(process.env.APPDATA || '', 'npm'),
  ];
  const cur = (process.env.Path || process.env.PATH || '').split(';');
  const all = [...cur, ...String(r.stdout || '').trim().split(';'), ...extra].filter(Boolean);
  const seen = new Set();
  const merged = all.filter((d) => { const k = d.toLowerCase().replace(/[\\/]+$/, ''); if (seen.has(k)) return false; seen.add(k); return true; });
  process.env.Path = merged.join(';');
  resolved.clear();
}

const resolved = new Map();
/** Trên Windows tìm đường dẫn thật (ưu tiên .exe) để spawn không cần shell. */
refreshWindowsPath();

export function resolveBin(cmd) {
  if (process.platform !== 'win32' || path.extname(cmd) || cmd.includes('\\') || cmd.includes('/')) return cmd;
  if (resolved.has(cmd)) return resolved.get(cmd);
  const r = spawnSync('where', [cmd], { encoding: 'utf8', windowsHide: true });
  const hits = (r.stdout || '').split(/\r?\n/).filter(Boolean);
  const pick = hits.find((h) => /\.exe$/i.test(h)) || hits.find((h) => /\.(cmd|bat)$/i.test(h));
  if (!pick) return cmd; // không cache kết quả "không thấy" → lần sau thử lại
  resolved.set(cmd, pick);
  return pick;
}

// Quote tham số cho cmd.exe (chỉ dùng khi bắt buộc chạy .cmd/.bat)
function cmdQuote(a) {
  const s = String(a).replace(/(\\*)"/g, '$1$1\\"').replace(/(\\*)$/, '$1$1');
  return `"${s}"`.replace(/[%^&|<>!()]/g, '^$&');
}

export function buildArgs(agentCfg, { prompt, model, mode }) {
  const fill = (arr) => arr.map((a) => a.replace('{prompt}', prompt).replace('{model}', model || ''));
  const args = fill(agentCfg.args);
  if (model) args.push(...fill(agentCfg.modelArgs || []));
  args.push(...fill(mode === 'worktree-write' ? agentCfg.writeArgs || [] : agentCfg.readOnlyArgs || []));
  return args;
}

/** Trích văn bản kết quả từ 1 object stream-json (claude/agy/gemini có format hơi khác nhau). */
export function extractText(obj) {
  if (!obj || typeof obj !== 'object') return null;
  if (typeof obj.result === 'string') return obj.result;
  if (typeof obj.result?.response === 'string') return obj.result.response; // định dạng stream-json của agy
  if (obj.type === 'assistant' || obj.role === 'assistant') {
    const c = obj.message?.content ?? obj.content;
    if (typeof c === 'string') return c;
    if (Array.isArray(c)) return c.filter((x) => x.type === 'text').map((x) => x.text).join('\n') || null;
  }
  if (typeof obj.text === 'string' && (obj.type === 'message' || obj.type === 'text' || obj.type === 'final')) return obj.text;
  if (typeof obj.response === 'string') return obj.response;
  return null;
}

/**
 * Chạy 1 agent. Trả về Promise<{exitCode, summary, lastText, stopped}>
 * agent: 'agy' | 'claude'
 */
export function runAgent(taskId, agent, { prompt, cwd, model, mode, onSpawn }) {
  const cfg = config[agent];
  const [cmd0, ...fixed] = cfg.command;
  const bin = resolveBin(cmd0);
  const args = [...fixed, ...buildArgs(cfg, { prompt, model, mode })];
  const useShell = process.platform === 'win32' && /\.(cmd|bat)$/i.test(bin);

  addEvent(taskId, agent, 'start', { bin, args: args.map((a) => (a === prompt ? `<prompt ${prompt.length} ký tự>` : a)), cwd, mode });

  return new Promise((resolve) => {
    let child;
    try {
      child = useShell
        ? spawn(`"${bin}" ${args.map(cmdQuote).join(' ')}`, { cwd, shell: true, windowsHide: true, env: childEnv() })
        : spawn(bin, args, { cwd, windowsHide: true, env: childEnv() });
    } catch (e) {
      addEvent(taskId, agent, 'error', { message: String(e) });
      return resolve({ exitCode: -1, summary: '', lastText: String(e), stopped: false });
    }
    child.stdin.end();
    running.set(taskId, child);
    onSpawn?.(child);

    let lastText = '';
    let resultText = '';
    const textTail = [];
    let buf = '';
    const handleLine = (line) => {
      if (!line.trim()) return;
      let obj = null;
      try { obj = JSON.parse(line); } catch { /* text */ }
      if (obj) {
        addEvent(taskId, agent, 'json', obj);
        const t = extractText(obj);
        if (t) { lastText = t; if (typeof obj.result === 'string' || typeof obj.result?.response === 'string') resultText = t; }
      } else {
        addEvent(taskId, agent, 'stdout', line);
        textTail.push(line); if (textTail.length > 60) textTail.shift();
      }
    };
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (d) => {
      buf += d;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) { handleLine(buf.slice(0, i).replace(/\r$/, '')); buf = buf.slice(i + 1); }
    });
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (d) => addEvent(taskId, agent, 'stderr', d.trimEnd()));
    let spawnError = null;
    child.on('error', (e) => {
      if (e.code === 'ENOENT') {
        spawnError = `Không tìm thấy lệnh "${cmd0}". Kiểm tra \`${cmd0} --version\` trong terminal MỚI; nếu chạy được thì khởi động lại orchestrator (npm start). Hoặc đặt đường dẫn đầy đủ vào ${agent}.command trong ~/.claude-agy/config.json, vd ["C:\\\\Users\\\\ADMIN\\\\.local\\\\bin\\\\${cmd0}.exe"].`;
        resolved.delete(cmd0);
      } else spawnError = String(e);
      addEvent(taskId, agent, 'error', { message: spawnError });
    });

    const timer = setTimeout(() => {
      addEvent(taskId, agent, 'error', { message: `Quá thời gian ${cfg.timeoutMinutes} phút → dừng` });
      killTree(child);
    }, (cfg.timeoutMinutes || 30) * 60000);

    child.on('close', (code) => {
      clearTimeout(timer);
      if (buf) handleLine(buf);
      running.delete(taskId);
      const stopped = !!child.__stopped;
      const summary = resultText || lastText || textTail.join('\n');
      addEvent(taskId, agent, 'exit', { code, stopped });
      resolve({ exitCode: code ?? -1, summary, lastText, stopped, spawnError });
    });
  });
}

function childEnv() {
  // Không để biến của phiên Claude hiện tại rò sang tiến trình con (tránh claude lồng nhau bị chặn)
  const env = { ...process.env };
  delete env.CLAUDECODE;
  return env;
}

function killTree(child) {
  if (!child || child.exitCode != null) return;
  if (process.platform === 'win32') spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true });
  else child.kill('SIGTERM');
}

export function stopAgent(taskId) {
  const c = running.get(taskId);
  if (!c) return false;
  c.__stopped = true;
  killTree(c);
  return true;
}

export const isRunning = (taskId) => running.has(taskId);
