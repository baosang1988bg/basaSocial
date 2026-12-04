#!/usr/bin/env node
// Đồng bộ NGUỒN clip giữa lumreels/jobs (không vào git) và clips/ (vào git), để làm video trên cả Mac lẫn Windows.
// Chỉ chép file nhẹ: job.json, brief.json, PROMPT.md, scene/index.html, scene/audio.json. MP4 và khung hình không chép.
//
//   node scripts/sync-clips.mjs export [jobId…]   lumreels/jobs → clips   (sau khi làm/sửa clip, rồi git commit + push)
//   node scripts/sync-clips.mjs import [jobId…]   clips → lumreels/jobs   (sau khi git pull trên máy kia)
//   node scripts/sync-clips.mjs status            liệt kê job nào có ở đâu
//
// Không ghi jobId → mọi job dùng mẫu 011 (tên có "-011-"). Không bao giờ xoá file.
// import: nếu job đã có trên máy và file khác nội dung, bản cũ được giữ lại thành <file>.bak.
import { existsSync, mkdirSync, readdirSync, readFileSync, copyFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const JOBS = join(ROOT, 'lumreels', 'jobs');
const CLIPS = join(ROOT, 'clips');
const FILES = ['job.json', 'brief.json', 'PROMPT.md', 'scene/index.html', 'scene/audio.json'];

const [cmd, ...ids] = process.argv.slice(2);
const listDirs = (d) => (existsSync(d) ? readdirSync(d).filter((n) => statSync(join(d, n)).isDirectory()) : []);
const pick = (dir) => (ids.length ? ids : listDirs(dir).filter((n) => n.includes('-011-')));

function copyJob(id, from, to, keepBackup) {
  const src = join(from, id);
  if (!existsSync(src)) return console.log(`! ${id}: không có trong ${from}`);
  let n = 0;
  for (const f of FILES) {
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
  for (const id of [...all].sort()) {
    const j = existsSync(join(JOBS, id)), c = existsSync(join(CLIPS, id));
    const mp4 = existsSync(join(JOBS, id, 'out.mp4'));
    let sync = '-';
    if (j && c) {
      const diffs = [];
      for (const f of FILES) {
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
    console.log(`${id.padEnd(32)} jobs:${j ? '✓' : '-'} clips:${c ? '✓' : '-'} mp4:${mp4 ? '✓' : '-'} sync:${sync}`);
  }
} else {
  console.log('Dùng: node scripts/sync-clips.mjs export|import|status [jobId…]');
  process.exit(1);
}
