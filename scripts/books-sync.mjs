#!/usr/bin/env node
// Đồng bộ danh mục metadata công khai từ book.lazidi.vn/api/doc/catalog về books/catalog.json
// Giữ nguyên toàn bộ tiến độ, dossier và kịch bản đã làm trong books/tracker.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getBooksDir, addUpdate } from '../books/store.mjs';

export const CATALOG_URL = 'https://book.lazidi.vn/api/doc/catalog';

export async function syncCatalog({ baseDir = getBooksDir(), url = CATALOG_URL, fetchImpl = fetch } = {}) {
  const res = await fetchImpl(url, {
    headers: { 'user-agent': 'BaSaSocial-BookStudio/1.0 (metadata-reference)' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} khi tải danh mục sách`);
  const data = await res.json();
  if (!Array.isArray(data.books)) throw new Error('Dữ liệu danh mục không hợp lệ (thiếu mảng books)');

  fs.mkdirSync(baseDir, { recursive: true });
  const catalogPath = path.join(baseDir, 'catalog.json');
  const prevCount = fs.existsSync(catalogPath)
    ? (JSON.parse(fs.readFileSync(catalogPath, 'utf8')).books || []).length
    : 0;

  const payload = {
    source: url,
    syncedAt: new Date().toISOString(),
    total: data.books.length,
    books: data.books,
  };
  const tmp = `${catalogPath}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, catalogPath);

  const delta = data.books.length - prevCount;
  addUpdate(
    {
      type: 'sync',
      message: `Đồng bộ danh mục công khai: ${data.books.length} đầu sách (${delta >= 0 ? `+${delta}` : delta} so với lần trước).`,
    },
    baseDir,
  );

  return { total: data.books.length, prevCount, delta, syncedAt: payload.syncedAt };
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  syncCatalog()
    .then((r) => {
      console.log(`✅ Đã đồng bộ ${r.total} đầu sách (chênh lệch: ${r.delta}) lúc ${r.syncedAt}`);
    })
    .catch((err) => {
      console.error('❌ Lỗi đồng bộ danh mục:', err.message);
      process.exit(1);
    });
}
