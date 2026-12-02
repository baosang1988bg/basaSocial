// JSON store: tasks.json (ghi nguyên tử) + events/<taskId>.jsonl (log append-only).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import { DATA_DIR } from './config.mjs';

export const STATUSES = ['inbox', 'planning', 'executing', 'review', 'done'];
export const bus = new EventEmitter();
bus.setMaxListeners(200);

const TASKS_FILE = path.join(DATA_DIR, 'tasks.json');
const EVENTS_DIR = path.join(DATA_DIR, 'events');
fs.mkdirSync(EVENTS_DIR, { recursive: true });

let tasks = new Map();
try {
  for (const t of JSON.parse(fs.readFileSync(TASKS_FILE, 'utf8'))) tasks.set(t.id, t);
} catch { /* lần đầu */ }

// Task đang chạy dở khi server tắt → đánh dấu bị gián đoạn
for (const t of tasks.values()) {
  if (t.running || t.busy) {
    t.running = false; t.busy = false; t.activeAgent = null;
    t.lastError = 'Server khởi động lại khi task đang chạy — bấm lại hành động bạn cần (Rework / Let Claude Fix / Abort).';
  }
}

let saveTimer = null;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 150);
}
export function flush() {
  clearTimeout(saveTimer);
  const tmp = TASKS_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify([...tasks.values()], null, 2));
  fs.renameSync(tmp, TASKS_FILE);
}

export function newId() {
  const d = new Date();
  const stamp = d.toISOString().slice(2, 10).replace(/-/g, '');
  return `t${stamp}-${crypto.randomBytes(3).toString('hex')}`;
}

export function createTask(fields) {
  const now = new Date().toISOString();
  const t = {
    id: newId(),
    prompt: '',
    brief: '',
    cwd: '',
    project: '',
    mode: 'worktree-write',      // read-only | worktree-write
    pipeline: 'agy',             // auto | agy | claude
    source: 'web',               // web | ide | hook
    status: 'inbox',
    model: null,
    branch: null,
    worktreePath: null,
    baseRef: null,
    baseBranch: null,
    exitCode: null,
    summary: '',
    reviewNotes: [],
    reviewReport: null,
    agyDiff: null,
    finalDiff: null,
    round: 0,
    running: false,
    activeAgent: null,
    lastError: null,
    flags: {},
    createdAt: now,
    updatedAt: now,
    ...fields,
  };
  if (!t.title) t.title = (t.prompt || t.id).split('\n')[0].slice(0, 90);
  tasks.set(t.id, t);
  persist();
  bus.emit('task', t);
  return t;
}

export function getTask(id) { return tasks.get(id) || null; }

export function listTasks({ cwd, status, project } = {}) {
  let arr = [...tasks.values()];
  if (cwd) arr = arr.filter((t) => samePath(t.cwd, cwd));
  if (project) arr = arr.filter((t) => t.project === project);
  if (status) arr = arr.filter((t) => t.status === status);
  return arr.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function updateTask(id, patch) {
  const t = tasks.get(id);
  if (!t) throw new Error(`Không tìm thấy task ${id}`);
  Object.assign(t, patch, { updatedAt: new Date().toISOString() });
  persist();
  bus.emit('task', t);
  return t;
}

export function deleteTask(id) {
  tasks.delete(id);
  persist();
  try { fs.unlinkSync(path.join(EVENTS_DIR, `${id}.jsonl`)); } catch { /* ok */ }
  bus.emit('task-deleted', { id });
}

export function addEvent(taskId, agent, type, payload) {
  const ev = { taskId, ts: new Date().toISOString(), agent, type, payload };
  fs.appendFileSync(path.join(EVENTS_DIR, `${taskId}.jsonl`), JSON.stringify(ev) + '\n');
  bus.emit('log', ev);
  return ev;
}

export function getEvents(taskId, limit = 2000) {
  try {
    const lines = fs.readFileSync(path.join(EVENTS_DIR, `${taskId}.jsonl`), 'utf8').trim().split('\n');
    return lines.slice(-limit).filter(Boolean).map((l) => JSON.parse(l));
  } catch { return []; }
}

export function samePath(a, b) {
  if (!a || !b) return false;
  const n = (p) => path.resolve(p).replace(/[\\/]+$/, '').toLowerCase();
  return n(a) === n(b);
}
