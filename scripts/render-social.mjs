#!/usr/bin/env node
// Render hàng loạt clip BASA3D theo format Safe Zone từng nền tảng (tiktok | reels | shorts | universal)
// Ví dụ:
//   node scripts/render-social.mjs --format tiktok --quality delivery 261208085305-011-e46b 261208085305-011-3765
//   node scripts/render-social.mjs --format reels --quality delivery --all
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderClipWithLumReels, updateClipScene } from '../book-studio/channels-store.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLIPS_DIR = path.join(ROOT, 'clips');
const VIDEOS_DIR = path.join(ROOT, 'videos');

const NAMES = {
  '261203101420-011-de75': 'BASA3D-01-dau-in-3D',
  '261203101421-011-a23c': 'BASA3D-02-chong-cong-venh',
  '261203094814-011-6afe': 'BASA3D-03-nhua-am-keo-soi',
  '261204071355-011-bca3': 'BASA3D-04-lop-dau-khong-bam',
  '261204072130-011-bcdc': 'BASA3D-05-chon-pla-petg-tpu',
  '261204072130-011-8363': 'BASA3D-06-tac-dau-phun',
  '261204072131-011-a798': 'BASA3D-07-tang-vo-hay-infill',
  '261204072131-011-105e': 'BASA3D-08-go-support-sach',
  '261204072131-011-bcb9': 'BASA3D-09-sao-in-3d-lau',
  '261204072131-011-b971': 'BASA3D-10-pla-trong-oto-nang',
  '261204072132-011-8f83': 'BASA3D-11-son-do-in-3d',
  '261204072133-011-dc40': 'BASA3D-12-dat-in-qua-tang',
  '261208085305-011-e46b': 'BASA3D-13-bu-kich-thuoc-xy',
  '261208085305-011-3765': 'BASA3D-14-giam-rac-nhua-ams',
  '261208085305-011-a34e': 'BASA3D-15-giau-seam-scarf-seam',
  '261208085305-011-668c': 'BASA3D-16-chon-co-dau-phun-thep-toi',
};

const args = process.argv.slice(2);
let format = 'tiktok';
let quality = 'looks';
let all = false;
const ids = [];

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--format' && args[i + 1]) format = args[++i];
  else if (args[i] === '--quality' && args[i + 1]) quality = args[++i];
  else if (args[i] === '--all') all = true;
  else if (!args[i].startsWith('--')) ids.push(args[i]);
}

if (!['tiktok', 'reels', 'shorts', 'universal', 'full'].includes(format)) {
  console.error('Format không hợp lệ. Chọn: tiktok | reels | shorts | universal | full');
  process.exit(1);
}

const targets = all
  ? Object.keys(NAMES).filter((id) => fs.existsSync(path.join(CLIPS_DIR, id, 'scene', 'index.html')))
  : ids;

if (!targets.length) {
  console.log('Dùng: node scripts/render-social.mjs --format tiktok|reels|shorts|universal [--quality draft|looks|delivery] [--all | <jobId...>]');
  process.exit(1);
}

const outDir = path.join(VIDEOS_DIR, format);
fs.mkdirSync(outDir, { recursive: true });

console.log(`=== Render ${targets.length} clip BASA3D · format=${format} · quality=${quality} ===`);

for (const id of targets) {
  const slug = NAMES[id] || id;
  console.log(`\n▶ [${format}] ${slug} (${id})`);
  updateClipScene(id, { safeZone: format, syncBoth: true });
  const res = await renderClipWithLumReels(id, {
    baseDir: path.join(ROOT, 'books'),
    quality,
    onProgress: ({ msg }) => {
      if (msg && !/^\s*\d+%/.test(msg)) console.log('  ', msg);
    },
  });
  const dest = path.join(outDir, `${slug}-${format}.mp4`);
  fs.copyFileSync(res.mp4Path, dest);
  console.log(`✅ Đã xuất: ${path.relative(ROOT, dest)}`);
}

console.log(`\n🎉 Hoàn tất ${targets.length} file MP4 trong videos/${format}/!`);
