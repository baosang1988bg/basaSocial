// Quét các project trong projectsRoot (vd E:\AOO) để chọn nhanh trên Web UI.
import fs from 'node:fs';
import path from 'node:path';
import { config, APP_DIR, DATA_DIR } from './config.mjs';
import { listTasks, samePath } from './store.mjs';
import { readProjectConfig } from './git.mjs';

const PINS_FILE = path.join(DATA_DIR, 'pins.json');
const readPins = () => { try { return JSON.parse(fs.readFileSync(PINS_FILE, 'utf8')); } catch { return []; } };

export function togglePin(name) {
  const pins = new Set(readPins());
  pins.has(name) ? pins.delete(name) : pins.add(name);
  fs.writeFileSync(PINS_FILE, JSON.stringify([...pins]));
  return [...pins];
}

export function scanProjects() {
  const root = config.projectsRoot;
  let entries = [];
  try { entries = fs.readdirSync(root, { withFileTypes: true }); } catch { return { root, projects: [] }; }
  const pins = readPins();
  const tasks = listTasks();
  const projects = entries
    .filter((e) => e.isDirectory() && !e.name.startsWith('.') && !e.name.endsWith('.worktrees'))
    .map((e) => path.join(root, e.name))
    .filter((p) => !samePath(p, APP_DIR))
    .map((p) => {
      const name = path.basename(p);
      const mine = tasks.filter((t) => samePath(t.cwd, p) || t.cwd.toLowerCase().startsWith(p.toLowerCase() + path.sep));
      let mtime = 0; try { mtime = fs.statSync(p).mtimeMs; } catch { /* ok */ }
      // Số mục git stash (đọc reflog, không cần gọi git) — stash bị bỏ quên = code không được dùng
      let stashes = 0; try { stashes = fs.readFileSync(path.join(p, '.git', 'logs', 'refs', 'stash'), 'utf8').split('\n').filter(Boolean).length; } catch { /* không có */ }
      return {
        name, path: p,
        git: fs.existsSync(path.join(p, '.git')),
        node: fs.existsSync(path.join(p, 'package.json')),
        hasConfig: fs.existsSync(path.join(p, '.agy-orchestrator.json')),
        config: readProjectConfig(p),
        pinned: pins.includes(name),
        running: mine.filter((t) => t.busy).length,
        waitingReview: mine.filter((t) => t.status === 'review' && !t.busy).length,
        total: mine.length,
        stashes,
        mtime,
      };
    })
    .sort((a, b) => (b.pinned - a.pinned) || (b.mtime - a.mtime));
  return { root, projects };
}
