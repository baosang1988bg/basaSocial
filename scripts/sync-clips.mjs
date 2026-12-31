#!/usr/bin/env node
// Đồng bộ NGUỒN clip giữa lumreels/jobs (không vào git) và clips/ (vào git), hỗ trợ đa kênh & đa mẫu.
// Chỉ chép file nhẹ: job.json, brief.json, PROMPT.md, scene/index.html, scene/audio.json. MP4 và khung hình không chép.
//
//   node scripts/sync-clips.mjs export [jobId…] [--channel <slug>] [--template <id>]
//   node scripts/sync-clips.mjs import [jobId…] [--channel <slug>] [--template <id>]
//   node scripts/sync-clips.mjs status          [--channel <slug>] [--template <id>]
//
// Không truyền jobId / bộ lọc → mọi job hợp lệ có scene/index.html. Không bao giờ xoá file.
// import: nếu job đã có trên máy và file khác nội dung, bản cũ được giữ lại thành <file>.bak.
import { existsSync, mkdirSync, readdirSync, readFileSync, copyFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const JOBS = join(ROOT, 'lumreels', 'jobs');
const CLIPS = join(ROOT, 'clips');
const REGISTRY_PATH = join(ROOT, 'channels', 'registry.json');
const FILES = ['job.json', 'brief.json', 'PROMPT.md', 'scene/index.html', 'scene/audio.json'];

const rawArgs = process.argv.slice(2);
const cmd = rawArgs[0];
let channelFilter = null;
let templateFilter = null;
const ids = [];
for (let i = 1; i < rawArgs.length; i++) {
  if (rawArgs[i] === '--channel' && rawArgs[i + 1]) { channelFilter = rawArgs[++i]; }
  else if (rawArgs[i] === '--template' && rawArgs[i + 1]) { templateFilter = rawArgs[++i]; }
  else if (!rawArgs[i].startsWith('--')) ids.push(rawArgs[i]);
}

const listDirs = (d) => (existsSync(d) ? readdirSync(d).filter((n) => statSync(join(d, n)).isDirectory()) : []);
const readJsonSafe = (p) => { try { return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null; } catch { return null; } };
const registry = readJsonSafe(REGISTRY_PATH)?.channels || [];

function detectMeta(id) {
  const dir = existsSync(join(JOBS, id, 'brief.json')) || existsSync(join(JOBS, id, 'job.json')) ? join(JOBS, id) : join(CLIPS, id);
  const brief = readJsonSafe(join(dir, 'brief.json'));
  const job = readJsonSafe(join(dir, 'job.json'));
  const tpl = String(brief?.templateId || job?.templateId || (id.match(/-(\d{3})-/)?.[1] ?? ''));
  const ch = brief?.channel || (tpl === '011' ? 'basa3d' : (registry.find((c) => c.templates?.includes(tpl))?.id || 'other'));
  return { tpl, ch };
}

function matchesFilters(id) {
  if (ids.length && !ids.includes(id)) return false;
  const { tpl, ch } = detectMeta(id);
  if (templateFilter && tpl !== String(templateFilter)) return false;
  if (channelFilter && ch !== channelFilter) return false;
  return true;
}

const hasScene = (dir, id) => existsSync(join(dir, id, 'scene', 'index.html'));
const pick = (dir) => (ids.length ? ids : listDirs(dir).filter((id) => hasScene(dir, id) && matchesFilters(id)).sort());

function listSyncFiles(dir) {
  const out = [...FILES];
  const mediaDir = join(dir, 'scene', 'media');
  if (existsSync(mediaDir)) {
    for (const f of readdirSync(mediaDir).sort()) {
      const full = join(mediaDir, f);
      if (statSync(full).isFile() && !f.endsWith('.bak')) out.push(join('scene', 'media', f));
    }
  }
  return out;
}

function copyJob(id, from, to, keepBackup) {
  const src = join(from, id);
  if (!existsSync(src)) return console.log(`! ${id}: không có trong ${from}`);
  let n = 0;
  for (const f of listSyncFiles(src)) {
    const a = join(src, f);
    if (!existsSync(a)) continue;
    const b = join(to, id, f);
    mkdirSync(dirname(b), { recursive: true });
    if (existsSync(b)) {
      if (readFileSync(a).equals(readFileSync(b))) continue;
      if (keepBackup) copyFileSync(b, b + '.bak');
    }
    copyFileSync(a, b);
    n++;
  }
  console.log(`✓ ${id}: ${n} file cập nhật`);
}

if (cmd === 'export') pick(JOBS).forEach((id) => copyJob(id, JOBS, CLIPS, false));
else if (cmd === 'import') pick(CLIPS).forEach((id) => copyJob(id, CLIPS, JOBS, true));
else if (cmd === 'status') {
  const all = new Set([...listDirs(JOBS), ...listDirs(CLIPS)]);
  for (const id of [...all].sort().filter(matchesFilters)) {
    const j = existsSync(join(JOBS, id)), c = existsSync(join(CLIPS, id));
    const mp4 = existsSync(join(JOBS, id, 'out.mp4'));
    const { ch, tpl } = detectMeta(id);
    let sync = '-';
    if (j && c) {
      const diffs = [];
      const allFiles = new Set([...listSyncFiles(join(JOBS, id)), ...listSyncFiles(join(CLIPS, id))]);
      for (const f of allFiles) {
        const a = join(JOBS, id, f), b = join(CLIPS, id, f);
        const ea = existsSync(a), eb = existsSync(b);
        if (ea !== eb || (ea && eb && !readFileSync(a).equals(readFileSync(b)))) diffs.push(f);
      }
      sync = diffs.length ? `DIFF(${diffs.length}: ${diffs.join(', ')})` : 'OK';
    } else if (j) {
      sync = 'ONLY_JOBS';
    } else if (c) {
      sync = 'ONLY_CLIPS';
    }
    console.log(`${id.padEnd(28)} [${(ch + '/' + (tpl || '???')).padEnd(19)}] jobs:${j ? '✓' : '-'} clips:${c ? '✓' : '-'} mp4:${mp4 ? '✓' : '-'} sync:${sync}`);
  }
} else {
  console.log('Dùng: node scripts/sync-clips.mjs export|import|status [jobId…] [--channel <slug>] [--template <id>]');
  process.exit(1);
}
