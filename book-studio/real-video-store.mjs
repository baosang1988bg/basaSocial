// Quản lý & dựng dự án Video Thật Tự Quay BASA3D (projects/basa3d-real/) cho Book Studio Web Local.
// Zero-dependency (Node >= 20), gọi trực tiếp scripts/build-real-reel.mjs để xuất MP4 9:16 + ảnh lưới 8 khung.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SAFE_ZONES } from '../scripts/build-real-reel.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(HERE, '..');

const VALID_RAW_EXTS = new Set(['.mp4', '.mov', '.m4v', '.webm', '.png', '.jpg', '.jpeg', '.webp', '.wav', '.mp3', '.m4a']);
const VALID_FORMATS = new Set(['tiktok', 'reels', 'shorts', 'universal', 'full']);
const VALID_STATUSES = new Set(['unpublished', 'pending-check', 'approved', 'published']);

function resolvePaths(opts = {}) {
  const root = opts.repoRoot || REPO_ROOT;
  return {
    root,
    projectsDir: opts.projectsDir || path.join(root, 'projects', 'basa3d-real'),
    videosRealDir: opts.videosRealDir || path.join(root, 'videos', 'real'),
    builderScript: opts.builderScript || path.join(root, 'scripts', 'build-real-reel.mjs'),
    demoDir: path.join(root, 'templates', 'basa3d-real-reel', 'demo'),
  };
}

export function sanitizeRealId(id) {
  const clean = String(id || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!clean || clean.includes('..') || !/^[a-z0-9._-]+$/.test(clean)) {
    const err = new Error('Mã dự án Video Thật không hợp lệ (chỉ dùng chữ thường, số, gạch ngang)');
    err.status = 400;
    throw err;
  }
  return clean;
}

export function sanitizeRawFilename(name) {
  const base = path.basename(String(name || '').trim()).replace(/[^a-zA-Z0-9._-]+/g, '_');
  const ext = path.extname(base).toLowerCase();
  if (!base || base.startsWith('.') || !VALID_RAW_EXTS.has(ext)) {
    const err = new Error(`Định dạng tệp không hỗ trợ (${ext || 'trống'}). Hỗ trợ: mp4, mov, png, jpg, wav, mp3, m4a.`);
    err.status = 400;
    throw err;
  }
  return base;
}

function readJsonSafe(file) {
  try {
    if (!fs.existsSync(file)) return null;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

// 10 kịch bản chuẩn từ content/basa3d-real-video-playbook.md để tạo tập mới 1 chạm trên Web Studio
export const REAL_VIDEO_PRESETS = [
  {
    presetId: 'real-01-ren-oc-chat',
    episode: 'REAL-01',
    slug: 'BASA3D-REAL-01-ren-oc-bi-chat',
    title: 'Ren ốc in 3D quá chật? Chỉnh đúng 2 thông số này!',
    propsHint: 'Bu-lông + đai ốc có khía: Hồng (lỗi kẹt) vs Xanh lá (búng xoay tít)',
    sources: ['https://wiki.bambulab.com/en/software/bambu-studio/xy-hole-contour-compensation'],
    beats: [
      { type: 'real', src: 'raw/01_fail.mp4', start: 0, duration: 2.4, asmrGain: 0.9, header: 'REN ỐC IN 3D QUÁ CHẬT?', voiceText: 'Ren ốc in 3D vặn mãi bị kẹt cứng?' },
      { type: 'real', src: 'raw/01_fail.mp4', start: 2.4, duration: 2.4, asmrGain: 0.7, header: 'NHỰA NỞ LÀM HẸP KHE HỞ', voiceText: 'Nhựa nóng chảy tràn làm khe ren bị bó sát.' },
      { type: 'slicer-split', src: 'raw/02_slicer.mp4', start: 0, duration: 2.3, header: 'QUALITY > PRECISION', voiceText: 'Vào Quality, mở mục Precision trong Bambu Studio.', zoomCrop: { x: 0, y: 0.28, w: 0.275, h: 0.39 } },
      { type: 'slicer-split', src: 'raw/02_slicer.mp4', start: 2.3, duration: 2.6, header: '01. X-Y HOLE: +0,1 MM', subHeader: 'NỚI LỖ ĐAI ỐC BÊN TRONG', voiceText: 'Một là tăng X-Y Hole lên 0,1 mi li mét.', zoomCrop: { x: 0, y: 0.28, w: 0.275, h: 0.39 }, highlightBox: { rx: 0.03, ry: 0.49, rw: 0.93, rh: 0.14 } },
      { type: 'slicer-split', src: 'raw/02_slicer.mp4', start: 4.9, duration: 2.7, header: '02. X-Y CONTOUR: -0,1 MM', subHeader: 'THU NHẸ VIỀN NGOÀI REN', voiceText: 'Hai là giảm X-Y Contour về âm 0,1 mi li mét.', zoomCrop: { x: 0, y: 0.28, w: 0.275, h: 0.39 }, highlightBox: { rx: 0.03, ry: 0.65, rw: 0.93, rh: 0.14 } },
      { type: 'real', src: 'raw/03_pass.mp4', start: 0, duration: 2.6, asmrGain: 1.15, header: 'BÚNG NHẸ XOAY TÍT HẾT REN', voiceText: 'In lại là búng nhẹ một cái xoay tít xuống đáy!' },
      { type: 'compare-split', leftSrc: 'raw/01_fail.mp4', leftStart: 0.5, rightSrc: 'raw/03_pass.mp4', rightStart: 0.5, leftLabel: 'TRƯỚC · KẸT CỨNG', rightLabel: 'SAU · XOAY MƯỢT', duration: 2.2, header: 'LƯU LẠI CHO LẦN IN TỚI', showCaptions: false, outroBadge: 'LƯU NGAY · THEO DÕI BASA3D' },
    ],
  },
  {
    presetId: 'real-02-go-support-sach',
    episode: 'REAL-02',
    slug: 'BASA3D-REAL-02-go-support-sach-bong',
    title: 'Gỡ support toàn gãy mẫu? Chỉnh 2 chỗ tách "rắc" sạch bóng!',
    propsHint: 'Mẫu overhang 60°: Hồng (Normal dính chặt) vs Xanh lá (Tree auto + Top Z 0,24 mm)',
    sources: ['https://wiki.bambulab.com/en/software/bambu-studio/support'],
    beats: [
      { type: 'real', src: 'raw/01_fail.mp4', start: 0, duration: 2.5, asmrGain: 0.9, header: 'GỠ SUPPORT TOÀN GÃY MẪU?', voiceText: 'Gỡ support mà cứ dính chặt, bẻ là rỗ đáy?' },
      { type: 'real', src: 'raw/01_fail.mp4', start: 2.5, duration: 2.5, asmrGain: 0.7, header: 'KHE Z QUÁ SÁT LÀM DÍNH CHẶT', voiceText: 'Khe Z quá sát khiến support hàn dính vào mẫu.' },
      { type: 'slicer-split', src: 'raw/02_slicer.mp4', start: 0, duration: 2.3, header: 'SUPPORT > TREE (AUTO)', voiceText: 'Vào tab Support, đổi sang dạng cây Tree auto.', zoomCrop: { x: 0, y: 0.24, w: 0.275, h: 0.44 } },
      { type: 'slicer-split', src: 'raw/02_slicer.mp4', start: 2.3, duration: 2.7, header: '01. TOP Z DISTANCE: 0,24 MM', subHeader: 'TẠO KHE HỞ TÁCH GỌN', voiceText: 'Tăng Top Z lên 0,24 đến 0,25 mi li mét.', zoomCrop: { x: 0, y: 0.24, w: 0.275, h: 0.44 }, highlightBox: { rx: 0.03, ry: 0.46, rw: 0.93, rh: 0.13 } },
      { type: 'slicer-split', src: 'raw/02_slicer.mp4', start: 5.0, duration: 2.5, header: '02. TOP INTERFACE: 2–3 LỚP', subHeader: 'ĐỢI NGUỘI HẲN MỚI GỠ', voiceText: 'Giữ 2 đến 3 lớp đệm, và nhớ đợi nguội hẳn.', zoomCrop: { x: 0, y: 0.24, w: 0.275, h: 0.44 }, highlightBox: { rx: 0.03, ry: 0.62, rw: 0.93, rh: 0.13 } },
      { type: 'real', src: 'raw/03_pass.mp4', start: 0, duration: 3.0, asmrGain: 1.2, header: 'BẺ 1 TAY TÁCH SẠCH BÓNG', voiceText: 'Bẻ nhẹ một phát tách gọn sạch trơn!' },
      { type: 'compare-split', leftSrc: 'raw/01_fail.mp4', leftStart: 0.5, rightSrc: 'raw/03_pass.mp4', rightStart: 0.5, leftLabel: 'TRƯỚC · DÍNH RỖ', rightLabel: 'SAU · SẠCH MỊN', duration: 2.2, header: 'LƯU LẠI ĐỠ TỐN CÔNG MÀI', showCaptions: false, outroBadge: 'LƯU NGAY · THEO DÕI BASA3D' },
    ],
  },
  {
    presetId: 'real-03-ironing-mat-min',
    episode: 'REAL-03',
    slug: 'BASA3D-REAL-03-ironing-mat-tren-lang-min',
    title: 'Mặt trên toàn sọc nhựa? Bật Ironing láng mịn như ép khuôn!',
    propsHint: '2 tấm nắp phẳng 50×50×3 mm: Hồng (tắt Ironing, cào móng tay kêu) vs Xanh dương (bật Ironing láng mịn)',
    sources: ['https://wiki.bambulab.com/en/software/bambu-studio/parameter/ironing'],
    beats: [
      { type: 'real', src: 'raw/01_fail.mp4', start: 0, duration: 2.6, asmrGain: 1.0, header: 'MẶT TRÊN TOÀN VẾT SỌC?', voiceText: 'Mặt trên bản in cứ sần sùi, lộ rõ từng đường nhựa?' },
      { type: 'real', src: 'raw/01_fail.mp4', start: 2.6, duration: 2.4, asmrGain: 0.6, header: 'ĐẦU PHUN CHƯA LÀ PHẲNG', voiceText: 'Chỉ cần bật tính năng ủi phẳng Ironing là khác ngay.' },
      { type: 'slicer-split', src: 'raw/02_slicer.mp4', start: 0, duration: 2.3, header: 'QUALITY > IRONING', voiceText: 'Vào tab Quality, kéo xuống mục Ironing.', zoomCrop: { x: 0, y: 0.24, w: 0.275, h: 0.44 } },
      { type: 'slicer-split', src: 'raw/02_slicer.mp4', start: 2.3, duration: 2.8, header: '01. TYPE: TOP SURFACES', subHeader: 'SPEED 30 MM/S · SPACING 0,15', voiceText: 'Chọn Top surfaces, tốc độ 30, khoảng cách 0,15 mi li mét.', zoomCrop: { x: 0, y: 0.24, w: 0.275, h: 0.44 }, highlightBox: { rx: 0.03, ry: 0.45, rw: 0.93, rh: 0.14 } },
      { type: 'slicer-split', src: 'raw/02_slicer.mp4', start: 5.1, duration: 2.5, header: '02. IRONING FLOW: 15–20%', subHeader: 'TEST MẪU NHỎ TRƯỚC KHI IN LỚN', voiceText: 'Tăng Ironing Flow lên khoảng 15 đến 20 phần trăm.', zoomCrop: { x: 0, y: 0.24, w: 0.275, h: 0.44 }, highlightBox: { rx: 0.03, ry: 0.62, rw: 0.93, rh: 0.14 } },
      { type: 'real', src: 'raw/03_pass.mp4', start: 0, duration: 3.0, asmrGain: 1.15, header: 'LÁNG MỊN NHƯ NHỰA ÉP KHUÔN', voiceText: 'Nhìn nè, phẳng mịn như nhựa đúc, cào tay im ru!' },
      { type: 'compare-split', leftSrc: 'raw/01_fail.mp4', leftStart: 0.5, rightSrc: 'raw/03_pass.mp4', rightStart: 0.5, leftLabel: 'TRƯỚC · SẦN SỌC', rightLabel: 'SAU · PHẲNG MỊN', duration: 2.2, header: 'LƯU LẠI LÀM BIỂN TÊN & NẮP HỘP', showCaptions: false, outroBadge: 'LƯU NGAY · THEO DÕI BASA3D' },
    ],
  },
  {
    presetId: 'real-04-scarf-seam-mat-tru',
    episode: 'REAL-04',
    slug: 'BASA3D-REAL-04-giau-seo-scarf-seam',
    title: 'Mặt trụ in 3D nổi đường sẹo dọc? Giấu gần như biến mất!',
    propsHint: '2 ống trụ tròn Ø35mm: Hồng (Seam lộ gờ dọc) vs Xanh lá (Back + Scarf Seam Contour)',
    sources: ['https://wiki.bambulab.com/en/software/bambu-studio/Seam'],
    beats: [
      { type: 'real', src: 'raw/01_fail.mp4', start: 0, duration: 2.6, asmrGain: 0.8, header: 'MẶT TRỤ NỔI VỆT SẸO DỌC?', voiceText: 'In bình hay ống trụ cứ nổi nguyên đường sẹo dọc?' },
      { type: 'real', src: 'raw/01_fail.mp4', start: 2.6, duration: 2.4, asmrGain: 0.6, header: 'ĐÓ LÀ ĐƯỜNG NỐI Z-SEAM', voiceText: 'Đó là điểm nối đầu cuối mỗi lớp, gọi là Seam.' },
      { type: 'slicer-split', src: 'raw/02_slicer.mp4', start: 0, duration: 2.5, header: 'QUALITY > SEAM', voiceText: 'Vào mục Seam, đừng chọn Random kẻo nổi mụn li ti.', zoomCrop: { x: 0, y: 0.24, w: 0.275, h: 0.44 } },
      { type: 'slicer-split', src: 'raw/02_slicer.mp4', start: 2.5, duration: 2.7, header: '01. SEAM POSITION: BACK', subHeader: 'HOẶC VẼ BẰNG SEAM PAINTING', voiceText: 'Đưa Seam về Back hoặc tự vẽ chỗ khuất bằng Seam Painting.', zoomCrop: { x: 0, y: 0.24, w: 0.275, h: 0.44 }, highlightBox: { rx: 0.03, ry: 0.44, rw: 0.93, rh: 0.14 } },
      { type: 'slicer-split', src: 'raw/02_slicer.mp4', start: 5.2, duration: 2.8, header: '02. SCARF SEAM: CONTOUR', subHeader: 'START HEIGHT 10% · GAP 15%', voiceText: 'Rồi bật Scarf Seam dạng Contour để vát xéo nối mượt lớp.', zoomCrop: { x: 0, y: 0.24, w: 0.275, h: 0.44 }, highlightBox: { rx: 0.03, ry: 0.60, rw: 0.93, rh: 0.14 } },
      { type: 'real', src: 'raw/03_pass.mp4', start: 0, duration: 2.8, asmrGain: 1.0, header: 'MẶT CONG MỊN ĐỀU 360 ĐỘ', voiceText: 'Xoay cả vòng gần như không còn thấy vết sẹo nữa!' },
      { type: 'compare-split', leftSrc: 'raw/01_fail.mp4', leftStart: 0.5, rightSrc: 'raw/03_pass.mp4', rightStart: 0.5, leftLabel: 'TRƯỚC · LỘ SẸO', rightLabel: 'SAU · MỊN 360°', duration: 2.2, header: 'LƯU LẠI KHI IN BÌNH & TƯỢNG', showCaptions: false, outroBadge: 'LƯU NGAY · THEO DÕI BASA3D' },
    ],
  },
  {
    presetId: 'real-05-chan-voi-elephant-foot',
    episode: 'REAL-05',
    slug: 'BASA3D-REAL-05-sua-loi-chan-voi',
    title: 'Đáy bản in bị phình mép (Chân Voi)? Chỉnh 1 dòng là khít rịt!',
    propsHint: 'Bộ 2 khớp trượt dovetail: Hồng (Elephant foot=0 cấn mép) vs Xanh lá (0,15 mm trượt êm)',
    sources: ['https://wiki.bambulab.com/en/software/bambu-studio/parameter/elephant-foot-compensation'],
    beats: [
      { type: 'real', src: 'raw/01_fail.mp4', start: 0, duration: 2.5, asmrGain: 0.9, header: 'KHỚP LẮP BỊ CẤN Ở MÉP ĐÁY?', voiceText: 'Đồ in 3D lắp khớp trượt cứ bị cấn ngay mép đáy?' },
      { type: 'real', src: 'raw/01_fail.mp4', start: 2.5, duration: 2.5, asmrGain: 0.6, header: 'LỖI CHÂN VOI (ELEPHANT FOOT)', voiceText: 'Lớp đầu ép nhiệt bị phình mép ra gọi là chân voi.' },
      { type: 'slicer-split', src: 'raw/02_slicer.mp4', start: 0, duration: 2.3, header: 'QUALITY > PRECISION', voiceText: 'Vào Quality, kéo xuống mục Precision.', zoomCrop: { x: 0, y: 0.28, w: 0.275, h: 0.42 } },
      { type: 'slicer-split', src: 'raw/02_slicer.mp4', start: 2.3, duration: 3.1, header: 'ELEPHANT FOOT: 0,15 MM', subHeader: 'THU GỌN VIỀN LỚP ĐÁY', voiceText: 'Chỉnh Elephant Foot Compensation lên 0,15 đến 0,2 mi li mét.', zoomCrop: { x: 0, y: 0.28, w: 0.275, h: 0.42 }, highlightBox: { rx: 0.03, ry: 0.72, rw: 0.93, rh: 0.14 } },
      { type: 'real', src: 'raw/03_pass.mp4', start: 0, duration: 3.2, asmrGain: 1.15, header: 'TRƯỢT VÀO KHỚP ÊM RU', voiceText: 'Mép đáy sắc nét, đẩy nhẹ một ngón tay là khít rịt!' },
      { type: 'compare-split', leftSrc: 'raw/01_fail.mp4', leftStart: 0.5, rightSrc: 'raw/03_pass.mp4', rightStart: 0.5, leftLabel: 'TRƯỚC · PHÌNH ĐÁY', rightLabel: 'SAU · KHÍT RỊT', duration: 2.3, header: 'LƯU LẠI CHO MẪU LẮP GHÉP', showCaptions: false, outroBadge: 'LƯU NGAY · THEO DÕI BASA3D' },
    ],
  },
  {
    presetId: 'real-06-tang-vo-vs-infill',
    episode: 'REAL-06',
    slug: 'BASA3D-REAL-06-tang-vo-cung-gap-doi',
    title: 'Muốn bản in CỨNG GẤP ĐÔI? Đừng kéo Infill lên 80%!',
    propsHint: '2 thanh móc chữ C ~12g: Hồng (2 vỏ + 50% Grid → bẻ gãy) vs Xanh lá (4 vỏ + 15% Gyroid → không gãy)',
    sources: ['https://wiki.bambulab.com/en/software/bambu-studio/strength'],
    beats: [
      { type: 'real', src: 'raw/01_fail.mp4', start: 0, duration: 2.4, asmrGain: 1.2, header: 'INFILL 50% VẪN GÃY ĐÔI?', voiceText: 'Kéo Infill tới 50 phần trăm mà bẻ vẫn gãy?' },
      { type: 'real', src: 'raw/01_fail.mp4', start: 2.4, duration: 2.4, asmrGain: 0.7, header: 'ĐỘ CỨNG NẰM Ở LỚP VỎ', voiceText: 'Vỏ quá mỏng thì nhồi ruột đặc cũng tốn nhựa vô ích.' },
      { type: 'slicer-split', src: 'raw/02_slicer.mp4', start: 0, duration: 2.4, header: 'STRENGTH > WALLS & INFILL', voiceText: 'Vào tab Strength trong Bambu Studio chỉnh 2 chỗ.', zoomCrop: { x: 0, y: 0.24, w: 0.275, h: 0.44 } },
      { type: 'slicer-split', src: 'raw/02_slicer.mp4', start: 2.4, duration: 2.8, header: '01. WALL LOOPS: 4 LỚP', subHeader: 'TĂNG VỎ BỀN HƠN NHỒI RUỘT', voiceText: 'Tăng Wall loops từ 2 lên 3 hoặc 4 lớp vỏ.', zoomCrop: { x: 0, y: 0.24, w: 0.275, h: 0.44 }, highlightBox: { rx: 0.03, ry: 0.42, rw: 0.93, rh: 0.14 } },
      { type: 'slicer-split', src: 'raw/02_slicer.mp4', start: 5.2, duration: 2.7, header: '02. INFILL: GYROID 15%', subHeader: 'KHÔNG CẮT NHAU · BỀN ĐỀU MỌI HƯỚNG', voiceText: 'Đổi Grid sang Gyroid 15 phần trăm, in êm mà cứng đều.', zoomCrop: { x: 0, y: 0.24, w: 0.275, h: 0.44 }, highlightBox: { rx: 0.03, ry: 0.62, rw: 0.93, rh: 0.14 } },
      { type: 'real', src: 'raw/03_pass.mp4', start: 0, duration: 3.0, asmrGain: 1.0, header: 'CÙNG LƯỢNG NHỰA · BẺ KHÔNG GÃY', voiceText: 'Cùng lượng nhựa mà bẻ cỡ nào cũng không gãy nổi!' },
      { type: 'compare-split', leftSrc: 'raw/01_fail.mp4', leftStart: 0.5, rightSrc: 'raw/03_pass.mp4', rightStart: 0.5, leftLabel: '2 VỎ · GÃY ĐÔI', rightLabel: '4 VỎ · SIÊU CỨNG', duration: 2.2, header: 'LƯU LẠI ĐỠ PHÍ NHỰA', showCaptions: false, outroBadge: 'LƯU NGAY · THEO DÕI BASA3D' },
    ],
  },
  {
    presetId: 'real-07-fuzzy-skin-giau-van',
    episode: 'REAL-07',
    slug: 'BASA3D-REAL-07-fuzzy-skin-giau-van-lop',
    title: 'Giấu sạch 100% vân lớp, cầm nhám như đồ hãng? Bật Fuzzy Skin!',
    propsHint: '2 tay cầm / cốc mini: Hồng (in thường lộ vân) vs Xanh lá/Đen (Fuzzy Skin: Contour nhám sần)',
    sources: ['https://wiki.bambulab.com/en/software/bambu-studio/fuzzy-skin'],
    beats: [
      { type: 'real', src: 'raw/01_fail.mp4', start: 0, duration: 2.5, asmrGain: 0.7, header: 'CHÁN VÂN LỚP IN 3D RỒI?', voiceText: 'Nhìn đồ in 3D cứ lộ sọc lớp kém sang?' },
      { type: 'real', src: 'raw/01_fail.mp4', start: 2.5, duration: 2.3, asmrGain: 0.6, header: '1 NÚT BẤM BIẾN THÀNH NHÁM MỜ', voiceText: 'Bật đúng một tính năng là giấu sạch vân lớp ngay.' },
      { type: 'slicer-split', src: 'raw/02_slicer.mp4', start: 0, duration: 2.5, header: 'OTHERS > SPECIAL MODE', voiceText: 'Vào tab Others, kéo xuống mục Special Mode.', zoomCrop: { x: 0, y: 0.24, w: 0.275, h: 0.44 } },
      { type: 'slicer-split', src: 'raw/02_slicer.mp4', start: 2.5, duration: 3.3, header: 'FUZZY SKIN: CONTOUR', subHeader: 'HOẶC TÔ VÙNG CẦM BẰNG FUZZY PAINT', voiceText: 'Chọn Fuzzy Skin dạng Contour cho viền ngoài, hoặc tô đúng chỗ cầm.', zoomCrop: { x: 0, y: 0.24, w: 0.275, h: 0.44 }, highlightBox: { rx: 0.03, ry: 0.54, rw: 0.93, rh: 0.14 } },
      { type: 'real', src: 'raw/03_pass.mp4', start: 0, duration: 3.5, asmrGain: 1.15, header: 'SẦN NHÁM SANG NHƯ ĐỒ HÃNG', voiceText: 'Cầm bám tay, giấu luôn cả đường nối Seam, nhìn như hàng đúc!' },
      { type: 'compare-split', leftSrc: 'raw/01_fail.mp4', leftStart: 0.5, rightSrc: 'raw/03_pass.mp4', rightStart: 0.5, leftLabel: 'TRƯỚC · LỘ VÂN', rightLabel: 'SAU · NHÁM SANG', duration: 2.4, header: 'LƯU LẠI LÀM TAY CẦM & VỎ HỘP', showCaptions: false, outroBadge: 'LƯU NGAY · THEO DÕI BASA3D' },
    ],
  },
  {
    presetId: 'real-08-say-nhua-het-keo-to',
    episode: 'REAL-08',
    slug: 'BASA3D-REAL-08-say-nhua-het-keo-to',
    title: 'Bản in kéo tơ mạng nhện? Kiểm tra sấy nhựa trước!',
    propsHint: '2 tháp test 2 trụ cùng 1 file G-code: Hồng (nhựa ẩm đầy tơ) vs Xanh lá (đã sấy sạch bong)',
    sources: [
      'https://wiki.bambulab.com/en/filament-acc/filament/dry-filament',
      'https://wiki.bambulab.com/en/filament-acc/filament/print-quality/stringing-oozing',
    ],
    beats: [
      { type: 'real', src: 'raw/01_fail.mp4', start: 0, duration: 2.5, asmrGain: 0.8, header: 'BẢN IN KÉO TƠ MẠNG NHỆN?', voiceText: 'In ra mà tơ nhựa giăng kín như mạng nhện?' },
      { type: 'real', src: 'raw/01_fail.mp4', start: 2.5, duration: 2.5, asmrGain: 0.7, header: '90% DO NHỰA HÚT ẨM', voiceText: 'Đừng vội chỉnh lung tung, thủ phạm thường là nhựa ẩm.' },
      { type: 'real', src: 'raw/02_slicer.mp4', start: 0, duration: 2.8, asmrGain: 0.6, header: '01. SẤY NHỰA ĐÚNG NHIỆT', subHeader: 'PLA 50–55°C · PETG 65°C (8 GIỜ)', voiceText: 'Sấy PLA 50 đến 55 độ, PETG 65 độ trong 8 tiếng.' },
      { type: 'real', src: 'raw/02_slicer.mp4', start: 2.8, duration: 2.8, asmrGain: 0.6, header: '02. CẤT HỘP KÍN < 20% ẨM', subHeader: 'TRÁNH ĐỂ TRẦN NGOÀI TRỜI NỒM', voiceText: 'In xong cất ngay hộp kín có hạt hút ẩm dưới 20 phần trăm.' },
      { type: 'real', src: 'raw/03_pass.mp4', start: 0, duration: 3.4, asmrGain: 0.9, header: 'CÙNG 1 FILE · SẠCH KHÔNG 1 SỢI TƠ', voiceText: 'In lại đúng file cũ, sạch tinh tươm không một sợi tơ!' },
      { type: 'compare-split', leftSrc: 'raw/01_fail.mp4', leftStart: 0.5, rightSrc: 'raw/03_pass.mp4', rightStart: 0.5, leftLabel: 'NHỰA ẨM · ĐẦY TƠ', rightLabel: 'ĐÃ SẤY · SẠCH BONG', duration: 2.5, header: 'LƯU BẢNG NHIỆT SẤY LẠI NHÉ', showCaptions: false, outroBadge: 'LƯU NGAY · THEO DÕI BASA3D' },
    ],
  },
  {
    presetId: 'real-09-chong-cong-goc-warping',
    episode: 'REAL-09',
    slug: 'BASA3D-REAL-09-chong-cong-goc-phang-li',
    title: 'Bản in cong góc bập bênh? 2 chỉnh nhỏ giữ phẳng lì!',
    propsHint: '2 hộp chữ nhật góc 90°: Hồng (cong góc ấn kêu cộp cộp) vs Xanh lá (tắt quạt 3 lớp + Brim, phẳng lì)',
    sources: ['https://wiki.bambulab.com/en/knowledge-sharing/printed-model-warping'],
    beats: [
      { type: 'real', src: 'raw/01_fail.mp4', start: 0, duration: 2.5, asmrGain: 1.15, header: 'BẢN IN CONG GÓC BẬP BÊNH?', voiceText: 'In hộp vuông cứ bị vênh góc, đặt xuống là bập bênh?' },
      { type: 'real', src: 'raw/01_fail.mp4', start: 2.5, duration: 2.5, asmrGain: 0.7, header: 'NHỰA NGUỘI QUÁ NHANH KÉO CO', voiceText: 'Quạt thổi sớm làm lớp dưới nguội nhanh và kéo co góc.' },
      { type: 'slicer-split', src: 'raw/02_slicer.mp4', start: 0, duration: 2.4, header: 'FILAMENT > COOLING', voiceText: 'Chỉnh đúng hai chỗ này trong Bambu Studio.', zoomCrop: { x: 0, y: 0.24, w: 0.275, h: 0.44 } },
      { type: 'slicer-split', src: 'raw/02_slicer.mp4', start: 2.4, duration: 2.8, header: '01. TẮT QUẠT 3 LỚP ĐẦU', subHeader: 'NO COOLING FOR FIRST: 3 LAYERS', voiceText: 'Một là tắt quạt làm mát trong 3 lớp đầu tiên.', zoomCrop: { x: 0, y: 0.24, w: 0.275, h: 0.44 }, highlightBox: { rx: 0.03, ry: 0.44, rw: 0.93, rh: 0.14 } },
      { type: 'slicer-split', src: 'raw/02_slicer.mp4', start: 5.2, duration: 2.6, header: '02. BẬT OUTER BRIM', subHeader: 'KÈM RỬA SẠCH TẤM PEI BẰNG NƯỚC RỬA CHÉN', voiceText: 'Hai là thêm viền Brim ngoài để ghìm chặt bốn góc.', zoomCrop: { x: 0, y: 0.24, w: 0.275, h: 0.44 }, highlightBox: { rx: 0.03, ry: 0.62, rw: 0.93, rh: 0.14 } },
      { type: 'real', src: 'raw/03_pass.mp4', start: 0, duration: 3.0, asmrGain: 1.0, header: 'PHẲNG LÌ KHÔNG MỘT KHE HỞ', voiceText: 'In xong đặt xuống bàn phẳng lì như thước!' },
      { type: 'compare-split', leftSrc: 'raw/01_fail.mp4', leftStart: 0.5, rightSrc: 'raw/03_pass.mp4', rightStart: 0.5, leftLabel: 'TRƯỚC · CONG VÊNH', rightLabel: 'SAU · PHẲNG LÌ', duration: 2.2, header: 'LƯU LẠI KHI IN HỘP GÓC VUÔNG', showCaptions: false, outroBadge: 'LƯU NGAY · THEO DÕI BASA3D' },
    ],
  },
  {
    presetId: 'real-10-giam-rac-nhua-ams',
    episode: 'REAL-10',
    slug: 'BASA3D-REAL-10-giam-rac-nhua-ams',
    title: 'In nhiều màu AMS rác nhựa nặng hơn mẫu? Chỉnh 2 chỗ giảm ngay!',
    propsHint: '1 mẫu 2 màu + 2 đống nhựa xả (poop): Mặc định 1,0 (đống to) vs Tối ưu 0,8 + Flush infill (đống nhỏ)',
    sources: ['https://wiki.bambulab.com/en/software/bambu-studio/reduce-wasting-during-filament-change'],
    beats: [
      { type: 'real', src: 'raw/01_fail.mp4', start: 0, duration: 2.6, asmrGain: 1.1, header: 'RÁC NHỰA AMS NẶNG HƠN MẪU?', voiceText: 'In nhiều màu AMS mà đống nhựa xả còn to hơn cả mẫu?' },
      { type: 'real', src: 'raw/01_fail.mp4', start: 2.6, duration: 2.4, asmrGain: 0.7, header: 'ĐỪNG ĐỂ MẶC ĐỊNH 1,0', voiceText: 'Đừng để mặc định nữa, chỉnh nhanh hai chỗ này.' },
      { type: 'slicer-split', src: 'raw/02_slicer.mp4', start: 0, duration: 2.6, header: 'FLUSHING VOLUMES', voiceText: 'Mở bảng Flushing Volumes trên thanh công cụ.', zoomCrop: { x: 0, y: 0.24, w: 0.275, h: 0.44 } },
      { type: 'slicer-split', src: 'raw/02_slicer.mp4', start: 2.6, duration: 2.8, header: '01. MULTIPLIER: 0,8 – 0,9', subHeader: 'GIẢM NGAY 10–20% NHỰA XẢ', voiceText: 'Hạ hệ số xả Multiplier từ 1 xuống 0,8 hoặc 0,9.', zoomCrop: { x: 0, y: 0.24, w: 0.275, h: 0.44 }, highlightBox: { rx: 0.03, ry: 0.46, rw: 0.93, rh: 0.14 } },
      { type: 'slicer-split', src: 'raw/02_slicer.mp4', start: 5.4, duration: 2.9, header: '02. FLUSH INTO INFILL', subHeader: 'XOAY VÙNG ĐỔI MÀU THẤP (-40% THÁP MỒI)', voiceText: 'Bật xả vào lõi Infill, và xoay vùng đổi màu xuống thấp.', zoomCrop: { x: 0, y: 0.24, w: 0.275, h: 0.44 }, highlightBox: { rx: 0.03, ry: 0.62, rw: 0.93, rh: 0.14 } },
      { type: 'real', src: 'raw/03_pass.mp4', start: 0, duration: 2.9, asmrGain: 1.0, header: 'TIẾT KIỆM NHỰA THẤY RÕ', voiceText: 'Cùng một mẫu mà lượng rác nhựa giảm đi cả khúc!' },
      { type: 'compare-split', leftSrc: 'raw/01_fail.mp4', leftStart: 0.5, rightSrc: 'raw/03_pass.mp4', rightStart: 0.5, leftLabel: 'MẶC ĐỊNH · TỐN NHỰA', rightLabel: 'TỐI ƯU · TIẾT KIỆM', duration: 2.3, header: 'LƯU LẠI TRƯỚC KHI IN AMS', showCaptions: false, outroBadge: 'LƯU NGAY · THEO DÕI BASA3D' },
    ],
  },
];

function computeTotalDuration(beats) {
  return Number((beats || []).reduce((acc, b) => acc + Math.max(0.5, Number(b.duration || 2.5)), 0).toFixed(1));
}

function listRawFiles(projDir) {
  const rawDir = path.join(projDir, 'raw');
  if (!fs.existsSync(rawDir)) return [];
  return fs
    .readdirSync(rawDir)
    .filter((f) => !f.startsWith('.') && VALID_RAW_EXTS.has(path.extname(f).toLowerCase()))
    .sort()
    .map((name) => {
      const full = path.join(rawDir, name);
      const st = fs.statSync(full);
      return {
        name,
        relPath: `raw/${name}`,
        size: st.size,
        updatedAt: st.mtime.toISOString(),
      };
    });
}

function findRendersForProject(slug, paths) {
  const renders = {};
  for (const fmt of ['tiktok', 'reels', 'shorts', 'universal', 'full']) {
    const mp4 = path.join(paths.videosRealDir, fmt, `${slug}-${fmt}.mp4`);
    const preview = path.join(paths.videosRealDir, fmt, `${slug}-${fmt}-preview-grid.png`);
    if (fs.existsSync(mp4)) {
      const st = fs.statSync(mp4);
      renders[fmt] = {
        format: fmt,
        mp4Path: mp4,
        previewPath: fs.existsSync(preview) ? preview : null,
        size: st.size,
        updatedAt: st.mtime.toISOString(),
      };
    }
  }
  return renders;
}

function summarizeProject(id, paths) {
  const projDir = path.join(paths.projectsDir, id);
  const manifestPath = path.join(projDir, 'reel.json');
  const cfg = readJsonSafe(manifestPath);
  if (!cfg) return null;

  const slug = cfg.slug || id;
  const rawFiles = listRawFiles(projDir);
  const rawSet = new Set(rawFiles.map((r) => r.relPath));
  const requiredSrcs = new Set();
  for (const b of cfg.beats || []) {
    if (b.src) requiredSrcs.add(b.src);
    if (b.leftSrc) requiredSrcs.add(b.leftSrc);
    if (b.rightSrc) requiredSrcs.add(b.rightSrc);
  }
  const missingFiles = [...requiredSrcs].filter((s) => !rawSet.has(s));
  const renders = findRendersForProject(slug, paths);
  const preferredFmt = cfg.safeZone && renders[cfg.safeZone]
    ? cfg.safeZone
    : Object.keys(renders)[0] || cfg.safeZone || 'tiktok';
  const activeRender = renders[preferredFmt] || null;
  const publishStatus = VALID_STATUSES.has(cfg.publishStatus)
    ? cfg.publishStatus
    : activeRender
      ? 'pending-check'
      : 'unpublished';

  const encId = encodeURIComponent(id);
  const vStamp = activeRender ? new Date(activeRender.updatedAt).getTime() : Date.now();

  return {
    id,
    slug,
    title: cfg.title || id,
    safeZone: cfg.safeZone || 'tiktok',
    publishStatus,
    beatCount: (cfg.beats || []).length,
    durationS: computeTotalDuration(cfg.beats),
    rawCount: rawFiles.length,
    missingFiles,
    readyToRender: missingFiles.length === 0 && (cfg.beats || []).length > 0,
    hasMp4: Boolean(activeRender),
    activeFormat: preferredFmt,
    availableFormats: Object.keys(renders),
    mp4Url: activeRender ? `/api/real-videos/${encId}/media/mp4?format=${encodeURIComponent(preferredFmt)}&v=${vStamp}` : null,
    previewUrl: activeRender?.previewPath
      ? `/api/real-videos/${encId}/media/preview.png?format=${encodeURIComponent(preferredFmt)}&v=${vStamp}`
      : null,
  };
}

export function listRealVideos(opts = {}) {
  const paths = resolvePaths(opts);
  fs.mkdirSync(paths.projectsDir, { recursive: true });
  const entries = fs
    .readdirSync(paths.projectsDir)
    .filter((name) => !name.startsWith('.') && fs.statSync(path.join(paths.projectsDir, name)).isDirectory())
    .sort();

  const projects = entries.map((id) => summarizeProject(id, paths)).filter(Boolean);
  return {
    projects,
    presets: REAL_VIDEO_PRESETS.map((p) => ({
      presetId: p.presetId,
      episode: p.episode,
      title: p.title,
      propsHint: p.propsHint,
      exists: projects.some((x) => x.id === p.presetId),
    })),
    safeZones: Object.entries(SAFE_ZONES).map(([id, z]) => ({ id, label: z.label })),
  };
}

export function getRealVideoDetail(id, opts = {}) {
  const cleanId = sanitizeRealId(id);
  const paths = resolvePaths(opts);
  const projDir = path.join(paths.projectsDir, cleanId);
  const manifestPath = path.join(projDir, 'reel.json');
  const cfg = readJsonSafe(manifestPath);
  if (!cfg) return null;

  const summary = summarizeProject(cleanId, paths);
  const rawFiles = listRawFiles(projDir);
  const preset = REAL_VIDEO_PRESETS.find((p) => p.presetId === cleanId);

  return {
    ...summary,
    projectDir: path.relative(paths.root, projDir),
    propsHint: cfg.propsHint || preset?.propsHint || '',
    config: cfg,
    rawFiles,
  };
}

export function createRealVideoProject(body = {}, opts = {}) {
  const paths = resolvePaths(opts);
  fs.mkdirSync(paths.projectsDir, { recursive: true });

  const preset = body.presetId ? REAL_VIDEO_PRESETS.find((p) => p.presetId === body.presetId) : null;
  const rawId = body.id || preset?.presetId || `real-${Date.now().toString().slice(-5)}`;
  const id = sanitizeRealId(rawId);
  const projDir = path.join(paths.projectsDir, id);
  const rawDir = path.join(projDir, 'raw');

  if (fs.existsSync(path.join(projDir, 'reel.json')) && !body.overwrite) {
    const err = new Error(`Dự án "${id}" đã tồn tại`);
    err.status = 409;
    throw err;
  }

  fs.mkdirSync(rawDir, { recursive: true });

  const manifest = {
    id,
    slug: body.slug || preset?.slug || `BASA3D-${id.toUpperCase()}`,
    title: body.title || preset?.title || 'Tập Video Thật BASA3D mới',
    propsHint: body.propsHint || preset?.propsHint || 'Đạo cụ 2 màu: Màu nóng (lỗi) vs Màu mát (chuẩn)',
    safeZone: VALID_FORMATS.has(body.safeZone) ? body.safeZone : 'tiktok',
    publishStatus: 'unpublished',
    autoTiming: true,
    typography: { fontName: 'Arial' },
    brand: { watermark: 'BASA3D' },
    audio: {
      voiceMode: 'tts',
      engine: 'vieneu',
      voice: 'Hải Đăng',
      speed: 1.08,
      keepClipAudio: true,
      clipAudioGain: 0.65,
      loudnorm: true,
    },
    sources: preset?.sources || ['https://wiki.bambulab.com/'],
    beats: preset?.beats ? JSON.parse(JSON.stringify(preset.beats)) : JSON.parse(JSON.stringify(REAL_VIDEO_PRESETS[0].beats)),
  };

  fs.writeFileSync(path.join(projDir, 'reel.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  return getRealVideoDetail(id, opts);
}

export function updateRealVideoProject(id, patch = {}, opts = {}) {
  const cleanId = sanitizeRealId(id);
  const paths = resolvePaths(opts);
  const projDir = path.join(paths.projectsDir, cleanId);
  const manifestPath = path.join(projDir, 'reel.json');
  const existing = readJsonSafe(manifestPath);
  if (!existing) {
    const err = new Error(`Không tìm thấy dự án "${cleanId}"`);
    err.status = 404;
    throw err;
  }

  // Sao lưu nhẹ .bak trước khi ghi đè
  try {
    fs.copyFileSync(manifestPath, `${manifestPath}.bak`);
  } catch {}

  const next = {
    ...existing,
    ...(typeof patch.title === 'string' ? { title: patch.title.trim() || existing.title } : {}),
    ...(typeof patch.slug === 'string' && patch.slug.trim() ? { slug: patch.slug.trim() } : {}),
    ...(typeof patch.propsHint === 'string' ? { propsHint: patch.propsHint } : {}),
    ...(VALID_FORMATS.has(patch.safeZone) ? { safeZone: patch.safeZone } : {}),
    ...(VALID_STATUSES.has(patch.publishStatus) ? { publishStatus: patch.publishStatus } : {}),
    ...(patch.autoTiming !== undefined ? { autoTiming: Boolean(patch.autoTiming) } : {}),
    ...(patch.audio && typeof patch.audio === 'object' ? { audio: { ...(existing.audio || {}), ...patch.audio } } : {}),
    ...(patch.brand && typeof patch.brand === 'object' ? { brand: { ...(existing.brand || {}), ...patch.brand } } : {}),
    ...(Array.isArray(patch.sources) ? { sources: patch.sources } : {}),
    ...(Array.isArray(patch.beats) ? { beats: patch.beats } : {}),
  };

  fs.writeFileSync(manifestPath, JSON.stringify(next, null, 2) + '\n', 'utf8');
  return getRealVideoDetail(cleanId, opts);
}

export function deleteRealVideoProject(id, opts = {}) {
  const cleanId = sanitizeRealId(id);
  const paths = resolvePaths(opts);
  const projDir = path.join(paths.projectsDir, cleanId);
  if (!fs.existsSync(projDir)) {
    const err = new Error(`Không tìm thấy dự án "${cleanId}"`);
    err.status = 404;
    throw err;
  }
  fs.rmSync(projDir, { recursive: true, force: true });
  return { ok: true, id: cleanId };
}

export function saveRealVideoRawBuffer(id, filename, buffer, opts = {}) {
  const cleanId = sanitizeRealId(id);
  const cleanFile = sanitizeRawFilename(filename);
  const paths = resolvePaths(opts);
  const projDir = path.join(paths.projectsDir, cleanId);
  if (!fs.existsSync(path.join(projDir, 'reel.json'))) {
    const err = new Error(`Không tìm thấy dự án "${cleanId}"`);
    err.status = 404;
    throw err;
  }
  const rawDir = path.join(projDir, 'raw');
  fs.mkdirSync(rawDir, { recursive: true });
  const target = path.join(rawDir, cleanFile);
  fs.writeFileSync(target, buffer);
  return getRealVideoDetail(cleanId, opts);
}

export function deleteRealVideoRawFile(id, filename, opts = {}) {
  const cleanId = sanitizeRealId(id);
  const cleanFile = sanitizeRawFilename(filename);
  const paths = resolvePaths(opts);
  const target = path.join(paths.projectsDir, cleanId, 'raw', cleanFile);
  if (!fs.existsSync(target)) {
    const err = new Error(`Không tìm thấy tệp "${cleanFile}"`);
    err.status = 404;
    throw err;
  }
  fs.unlinkSync(target);
  return getRealVideoDetail(cleanId, opts);
}

export function resolveRealVideoRawFile(id, filename, opts = {}) {
  const cleanId = sanitizeRealId(id);
  const cleanFile = sanitizeRawFilename(filename);
  const paths = resolvePaths(opts);
  const target = path.join(paths.projectsDir, cleanId, 'raw', cleanFile);
  return fs.existsSync(target) ? target : null;
}

export function resolveRealVideoOutputFile(id, kind = 'mp4', format = null, opts = {}) {
  const cleanId = sanitizeRealId(id);
  const paths = resolvePaths(opts);
  const cfg = readJsonSafe(path.join(paths.projectsDir, cleanId, 'reel.json'));
  if (!cfg) return null;
  const slug = cfg.slug || cleanId;
  const renders = findRendersForProject(slug, paths);
  const targetFmt = format && renders[format]
    ? format
    : cfg.safeZone && renders[cfg.safeZone]
      ? cfg.safeZone
      : Object.keys(renders)[0];
  if (!targetFmt || !renders[targetFmt]) return null;
  return kind === 'preview' ? renders[targetFmt].previewPath : renders[targetFmt].mp4Path;
}

/**
 * Sao chép (hoặc tạo nếu chưa có) bộ clip mẫu giả lập vào raw/ của dự án để test-render ngay trong Web Studio.
 */
export async function fillDemoClipsIntoProject(id, opts = {}) {
  const cleanId = sanitizeRealId(id);
  const paths = resolvePaths(opts);
  const projDir = path.join(paths.projectsDir, cleanId);
  if (!fs.existsSync(path.join(projDir, 'reel.json'))) {
    const err = new Error(`Không tìm thấy dự án "${cleanId}"`);
    err.status = 404;
    throw err;
  }
  const demoRaw = path.join(paths.demoDir, 'raw');
  if (!fs.existsSync(path.join(demoRaw, '01_fail.mp4'))) {
    await new Promise((resolve, reject) => {
      const child = spawn(process.execPath, [paths.builderScript, '--init-demo'], { cwd: paths.root });
      let stderr = '';
      child.stderr.on('data', (d) => { stderr += d.toString(); });
      child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(stderr || `init-demo exit ${code}`))));
    });
  }
  const dstRaw = path.join(projDir, 'raw');
  fs.mkdirSync(dstRaw, { recursive: true });
  for (const f of ['01_fail.mp4', '02_slicer.mp4', '03_pass.mp4']) {
    const src = path.join(demoRaw, f);
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(dstRaw, f));
  }
  return getRealVideoDetail(cleanId, opts);
}

/**
 * Chạy scripts/build-real-reel.mjs trong tiến trình con để dựng MP4 9:16 + ảnh lưới 8 khung mà không chặn HTTP server.
 */
export function renderRealVideoProject(id, options = {}, storeOpts = {}) {
  const cleanId = sanitizeRealId(id);
  const paths = resolvePaths(storeOpts);
  const manifestPath = path.join(paths.projectsDir, cleanId, 'reel.json');
  const cfg = readJsonSafe(manifestPath);
  if (!cfg) {
    const err = new Error(`Không tìm thấy dự án "${cleanId}"`);
    err.status = 404;
    throw err;
  }

  const format = VALID_FORMATS.has(options.format) ? options.format : (cfg.safeZone || 'tiktok');
  const voiceMode = options.voiceMode || cfg.audio?.voiceMode || 'tts';
  const safeGuide = Boolean(options.safeGuide);
  const allFormats = Boolean(options.allFormats);

  const cliArgs = [paths.builderScript, manifestPath, '--preview'];
  if (allFormats) cliArgs.push('--all-formats');
  else cliArgs.push('--format', format);
  if (voiceMode) cliArgs.push('--voice', voiceMode);
  if (safeGuide) cliArgs.push('--safe-guide');

  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, cliArgs, {
      cwd: paths.root,
      env: process.env,
    });

    let errTail = '';
    const totalBeats = Math.max(1, (cfg.beats || []).length);
    let beatsDone = 0;

    const handleLines = (chunk, isErr = false) => {
      const text = chunk.toString();
      if (isErr) errTail = (errTail + text).slice(-1500);
      for (const rawLine of text.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line) continue;
        let pct;
        if (line.includes('Đang tạo giọng đọc')) pct = 15;
        else if (line.includes('Beat #')) {
          beatsDone += 1;
          pct = Math.min(82, 20 + Math.round((beatsDone / (allFormats ? totalBeats * 4 : totalBeats)) * 62));
        } else if (line.includes('Xuất thành công')) pct = allFormats ? 90 : 94;
        else if (line.includes('Lưới kiểm hình')) pct = 98;
        options.onProgress?.({ msg: line, pct });
      }
    };

    child.stdout.on('data', (d) => handleLines(d, false));
    child.stderr.on('data', (d) => handleLines(d, true));
    child.on('error', reject);
    child.on('close', (code) => {
      if (code !== 0) {
        return reject(new Error(errTail.trim() || `build-real-reel thoát với mã ${code}`));
      }
      const slug = cfg.slug || cleanId;
      const mp4Path = path.join(paths.videosRealDir, format, `${slug}-${format}.mp4`);
      const previewPath = path.join(paths.videosRealDir, format, `${slug}-${format}-preview-grid.png`);
      resolve({
        id: cleanId,
        format,
        mp4Path: fs.existsSync(mp4Path) ? mp4Path : null,
        previewPath: fs.existsSync(previewPath) ? previewPath : null,
      });
    });
  });
}
