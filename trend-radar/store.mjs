// Persistent JSON store for BASA3D "Hàng đợi In & Quay" (Print & Film Queue).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(HERE, 'data');
const SAVED_FILE = path.join(DATA_DIR, 'saved.json');

export const QUEUE_STATUSES = [
  { id: 'idea', label: '💡 Ý tưởng mới lưu' },
  { id: 'printing', label: '🖨️ Chuẩn bị / Đang in' },
  { id: 'filming', label: '🎬 Đã in · Chờ quay' },
  { id: 'published', label: '✅ Đã đăng clip' },
];

const VALID_STATUS = new Set(QUEUE_STATUSES.map((s) => s.id));

function ensureStore() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(SAVED_FILE)) {
    fs.writeFileSync(SAVED_FILE, JSON.stringify({ items: [] }, null, 2));
  }
}

function readAll() {
  ensureStore();
  try {
    const raw = JSON.parse(fs.readFileSync(SAVED_FILE, 'utf8'));
    return Array.isArray(raw.items) ? raw.items : [];
  } catch {
    return [];
  }
}

function writeAll(items) {
  ensureStore();
  fs.writeFileSync(SAVED_FILE, JSON.stringify({ items }, null, 2));
}

export function listSaved() {
  return readAll().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

export function saveModel(payload) {
  const items = readAll();
  const url = String(payload.url || '').trim();
  const name = String(payload.name || '').trim();
  if (!name) throw new Error('Tên mẫu không được để trống');

  // Avoid duplicate by sourceModelId or exact URL
  const existingIdx = items.findIndex(
    (it) =>
      (payload.sourceModelId && it.sourceModelId === payload.sourceModelId) ||
      (url && it.url === url)
  );
  const now = Date.now();
  if (existingIdx >= 0) {
    items[existingIdx] = {
      ...items[existingIdx],
      ...payload,
      id: items[existingIdx].id,
      updatedAt: now,
    };
    writeAll(items);
    return { item: items[existingIdx], existed: true };
  }

  let source = payload.source || 'custom';
  if (!payload.source && url) {
    if (url.includes('makerworld.com.cn')) source = 'mw-cn';
    else if (url.includes('makerworld.com')) source = 'makerworld';
    else if (url.includes('printables.com')) source = 'printables';
  }

  const item = {
    id: crypto.randomBytes(6).toString('hex'),
    sourceModelId: payload.sourceModelId || null,
    source,
    name,
    url,
    thumbnail: String(payload.thumbnail || '').trim(),
    author: String(payload.author || '').trim(),
    categoryName: String(payload.categoryName || '').trim(),
    licenseName: String(payload.licenseName || '').trim(),
    commercialOk: payload.commercialOk ?? null,
    durationText: String(payload.durationText || '').trim(),
    lessVoiceScore: Number(payload.lessVoiceScore || 0) || null,
    highlights: Array.isArray(payload.highlights) ? payload.highlights : [],
    status: VALID_STATUS.has(payload.status) ? payload.status : 'idea',
    filamentColor: String(payload.filamentColor || '').trim(),
    hookIdea: String(payload.hookIdea || '').trim(),
    notes: String(payload.notes || '').trim(),
    createdAt: now,
    updatedAt: now,
  };

  items.unshift(item);
  writeAll(items);
  return { item, existed: false };
}

export function updateSaved(id, patch) {
  const items = readAll();
  const idx = items.findIndex((it) => it.id === id);
  if (idx < 0) return null;

  const current = items[idx];
  const next = {
    ...current,
    name: patch.name !== undefined ? String(patch.name).trim() || current.name : current.name,
    status: patch.status !== undefined && VALID_STATUS.has(patch.status) ? patch.status : current.status,
    filamentColor: patch.filamentColor !== undefined ? String(patch.filamentColor).trim() : current.filamentColor,
    hookIdea: patch.hookIdea !== undefined ? String(patch.hookIdea).trim() : current.hookIdea,
    notes: patch.notes !== undefined ? String(patch.notes).trim() : current.notes,
    durationText: patch.durationText !== undefined ? String(patch.durationText).trim() : current.durationText,
    updatedAt: Date.now(),
  };

  items[idx] = next;
  writeAll(items);
  return next;
}

export function deleteSaved(id) {
  const items = readAll();
  const next = items.filter((it) => it.id !== id);
  if (next.length === items.length) return false;
  writeAll(next);
  return true;
}

export function exportSavedMarkdown() {
  const items = listSaved();
  const lines = [
    '# BASA3D — Kế hoạch In & Quay từ Trend Radar',
    '',
    `Cập nhật: ${new Date().toLocaleString('vi-VN')}`,
    '',
  ];
  for (const st of QUEUE_STATUSES) {
    const group = items.filter((it) => it.status === st.id);
    lines.push(`## ${st.label} (${group.length})`, '');
    if (group.length === 0) {
      lines.push('_Trống_', '');
      continue;
    }
    for (const it of group) {
      const lic =
        it.commercialOk === true
          ? 'Thương mại OK'
          : it.commercialOk === false
            ? 'Phi thương mại (NC)'
            : 'Kiểm tra license';
      lines.push(`- **${it.name}** (${it.source.toUpperCase()} · ${lic})`);
      if (it.url) lines.push(`  - Link STL: ${it.url}`);
      if (it.durationText || it.filamentColor) {
        lines.push(
          `  - In: ${[it.durationText, it.filamentColor ? `Nhựa ${it.filamentColor}` : ''].filter(Boolean).join(' · ')}`
        );
      }
      if (it.hookIdea) lines.push(`  - Hook 2s đầu: ${it.hookIdea}`);
      if (it.notes) lines.push(`  - Ghi chú: ${it.notes}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}
