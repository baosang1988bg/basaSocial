# Việc: dựng 1 cảnh video từ mẫu 009 "Bảng terminal xanh lãi kép"

Mày là AI dựng cảnh. Thư mục làm việc hiện tại là thư mục job `261210090122-009-282a`.
Đầu ra: `brief.json`, `scene/index.html` (1080×1920, 22s, 30fps) và `scene/audio.json` (nhạc + tiếng động), cùng phong cách mẫu, nội dung của người dùng.

## Nội dung người dùng (nguyên văn)
"""
What is an API? Explained in 20 seconds (Coffee Shop Analogy — Zero Jargon)
Hook: You use APIs 100 times a day. Think of a coffee shop.
Step 1 (REQUEST): You (The App) tap "Order Iced Latte". You don't walk into the kitchen.
Step 2 (API = WAITER): The Waiter (API) takes your order to the kitchen.
Step 3 (SERVER = KITCHEN): The Kitchen (Server) makes your drink behind the scenes.
Step 4 (RESPONSE): The Waiter brings it back: 200 OK — Iced Latte ready!
Finale: An API is just the messenger between your app and the server. Save & Follow!
"""

## Ngôn ngữ chữ trên màn: TIẾNG ANH (luật này thắng mọi chỗ khác trong đề)
- Nội dung người dùng viết bằng tiếng Anh → MỌI chữ trên màn hình viết bằng TIẾNG ANH tự nhiên, kiểu người bản xứ: giá trị các ô §3, nhãn cố định (đếm ngược, huy hiệu, nút, chú thích, đơn vị), chữ vẽ trong canvas/SVG/3D. KHÔNG dịch sang tiếng Việt, không để sót chữ Việt nào.
- Giá trị ô trong `brief.json` cũng bằng tiếng Anh; tên ô (key) giữ đúng như §3. Tên thương hiệu, tiền tệ và cách viết số giữ như người dùng viết (`$59`, `€20`, `40%`), không đổi sang "K"/"đ".

## Các bước (làm đúng thứ tự)
1. Đọc kỹ GUIDANCE (dưới) và AUTHORING (dưới).
2. Rút "ô nội dung" theo §3 của guidance từ nội dung người dùng. Viết TIẾNG ANH (xem mục "Ngôn ngữ chữ trên màn"). Ô nào cần số thì TÍNH THẬT (ghi công thức + giả định). Ghi `brief.json`:
   `{ "templateId": "009", "durationS": 22, "slots": { <tên ô>: <giá trị> }, "calc": { "formula": "...", "assumptions": "...", "checks": "..." }, "notes": "chỗ phải rút gọn/đoán" }`
   Nội dung thiếu ô bắt buộc thì tự đặt hợp lý và ghi vào notes. Không bịa số liệu thực tế (giá, lãi suất thật) — dùng đúng số người dùng đưa, còn lại ghi "giả định".
3. Viết `scene/index.html` theo AUTHORING (khung bắt buộc, mọi khung là hàm của t, chỉ dùng ./lib, không gọi mạng) và GUIDANCE §4–§8. Thời lượng 22 giây (guidance viết cho 8 giây): nếu 22 < 8 thì co các mốc §6 theo tỉ lệ 22/8; nếu 22 > 8 thì làm theo §10 "Khi nội dung dài hơn 8 giây".
4. Chạy bằng Bash (không dùng PowerShell): `node ../../engine/preview.mjs scene -o preview.jpg`
5. Mở `preview.jpg` (mẫu này không kèm ảnh tham chiếu: đối chiếu với mô tả §4–§7 của guidance). Trả lời từng câu §12 "Tự kiểm" (có/không) + soát: mọi chữ trên màn là TIẾNG ANH (không còn chữ tiếng Việt nào, kể cả nhãn cố định), không bị cắt, số liệu khớp brief, không phần tử tràn khung, không chép chữ ví dụ của §3 vào video.
6. Câu nào "không" thì sửa rồi chạy lại bước 4. Tối đa 1 vòng sửa.
7. Không cần render MP4 (hệ thống tự render sau khi mày xong). Kết thúc bằng 5–8 dòng: kết quả Tự kiểm vòng cuối, chỗ còn lệch.

## Làm gọn (mỗi lượt gọi công cụ tốn token: càng ít lượt càng tốt)
- Mọi thứ cần đã có trong đề này. KHÔNG ls / cat / glob / đọc file khác (scene.js, job.json, log…).
- Ghi `brief.json`, `scene/index.html`, `scene/audio.json` bằng 3 lệnh Write gửi CÙNG MỘT lượt.
- Sửa: gom MỌI chỗ sửa vào một lượt (nhiều Edit gửi cùng lúc; sửa quá 6 chỗ thì Write lại cả file), rồi preview lại 1 lần. Không chụp thêm khung lẻ trừ khi phải soát chữ nhỏ.
- Không viết lời giải thích dài giữa các bước.


## Luật chung (áp cho mọi mẫu)
- **Không chép ví dụ**: cột ví dụ ở §3 của guidance chỉ cho biết dạng ô. Mọi chữ, tên, số trên video lấy từ nội dung người dùng; thiếu thì tự đặt theo nội dung đó, không dùng chữ ví dụ.
- **Thẻ kết thương hiệu**: nội dung có tên thương hiệu/kênh hoặc CTA mà §3 của guidance không có ô cho nó → đặt 1 dòng nhỏ trong ~1,5 giây cuối, dùng đúng kiểu chữ và bảng màu của mẫu, ở chỗ trống không che phần tử chính, không phá bố cục. Có ô sẵn (nhan_kenh, cta…) thì dùng ô đó, không thêm dòng.
- **Đổi chủ thể**: người dùng có thể đổi nhân vật/đồ vật của mẫu (cây → heo đất, mèo → chó…). Giữ nguyên chất liệu, bảng màu nền, bố cục, nhịp và SỐ trạng thái của chủ thể như mẫu. Màu riêng của chủ thể được đổi cho hợp, nhưng độ tương phản giữa các trạng thái (vd khoẻ/héo, đầy/rỗng) phải rõ như mẫu.
- **Đúng kỹ thuật**: frontmatter `technique` của guidance có `three` hoặc `webgl-shader` thì PHẢI dựng phần đó bằng Three.js / shader WebGL thật (./lib/vendor/three.module.js), không hạ xuống 2D phẳng. Chỉ được đổi nếu ghi rõ lý do trong brief.json (trường `technique_note`).
- Font: chỉ dùng font trong AUTHORING §4, theo bảng ánh xạ ở đó.
- **Âm thanh (bắt buộc)**: ghi kèm `scene/audio.json` theo AUTHORING §9 — thiếu file này video ra không tiếng. Chọn `music.style` hợp §9 "Âm thanh" của guidance; 6–15 sfx cho 8 giây (video dài hơn thì tăng theo tỉ lệ) đặt `t` đúng các mốc chuyển động mày vừa viết trong `render(t)`; `voice` chỉ khi frontmatter guidance có `narration: true`, mỗi câu ngắn, đọc xong trước mốc câu sau. Hệ thống tự trộn và ghép lúc render.
  - Người dùng đã chọn âm thanh: nhạc nền dùng đúng `"style": "chill"`; KHÔNG lời đọc: `"voice": null` (kể cả mẫu có narration).

Chỉ được: đọc/ghi/sửa file TRONG thư mục job này (đường dẫn tương đối `./…`), chạy đúng lệnh preview ở bước 4 (đối số chỉ trỏ vào `scene` và file trong thư mục job). Không đọc file ngoài thư mục job, không cài gì, không gọi mạng.

## Video dài 22 giây (22s): nhiều cảnh nối nhau
Guidance viết cho 1 màn 8 giây. Với 22 giây, làm theo §10 "Khi nội dung dài hơn 8 giây" của guidance:
- Chia nội dung thành khoảng 3 cảnh nối nhau, mỗi cảnh 6–10 giây (không cảnh nào < 5s hay > 12s). Ghi danh sách cảnh vào `brief.json` trường `scenes`: `[{ "from": 0, "to": 8, "y": "ý chính", "slots": {…} }, …]`; mỗi cảnh có ô nội dung riêng theo §3.
- Giữ phần tử xuyên suốt §10 nêu (khung nền, nhãn kênh, băng chạy…) trôi liên tục qua mọi cảnh; chỉ phần nội dung đổi. Chuyển cảnh theo cách §10 mô tả (nếu §10 không nói thì quét/xoá ≤ 0,5s, cùng chất mẫu). CTA/thẻ kết chỉ ở cảnh cuối.
- Mỗi khung là HÀM THUẦN của t: tính cảnh hiện tại bằng `i = cảnh chứa t`, `p = (t − from_i)/(to_i − from_i)`; dựng lại trạng thái từ đầu theo t, KHÔNG cộng dồn biến qua các khung, không phụ thuộc khung trước (engine seek nhảy cóc).
- Hiệu năng: mỗi lần `render(t)` phải xong < 1 giây kể cả ở giây cuối. Không tạo phần tử DOM/mesh mới trong render(t) (dựng sẵn 1 lần, chỉ đổi thuộc tính), không vòng lặp tỉ lệ với t, ẩn (display:none / visible=false) phần tử của cảnh không hiện.
- Âm thanh: sfx khoảng 1 cái mỗi 1–1,5 giây theo đúng mốc chuyển động; nhạc nền phủ đủ 22 giây.

---
# GUIDANCE mẫu 009
---
id: "009"
title: Green terminal board, compound interest
category: faceless
genre: personal finance
technique: [svg, dom]
difficulty: 2
aspect: "9:16"
duration_s: 8
narration: false
---

## 1. One line
A black-and-green financial dashboard tells one calculation through running numbers: the title types out phrase by phrase, the big number counts up, the curve draws itself, and then a comparison bar closes with "the part you put in" versus "the part interest did for you". Viewers stop because a big number is climbing right before their eyes.

## 3. Content slots
Examples only show the slot format; do not copy the examples into the video.
| Slot | Required | Limit | Example (neutral) |
|---|---|---|---|
| nhan_kenh | yes | ≤ 14 chars, uppercase | <CHANNEL NAME> |
| nhan_phu | no | 2 short words, uppercase | COMPOUND · CALC |
| tieu_de_dong_1 | yes | ≤ 14 chars; 1 numeric phrase in green | $100/MONTH |
| tieu_de_dong_2 | yes | ≤ 14 chars; 1 phrase in yellow | FOR 25 YEARS |
| nhan_so_lon | yes | ≤ 16 chars | TOTAL ASSETS |
| chuoi_gia_tri | yes | an array of numbers per milestone (year 0…N), actually computed by formula | 0 → $95,000 |
| chuoi_nen | yes | an array of numbers of the same length, linear | principal 0 → $30,000 |
| don_vi_moc | yes | text + the final milestone number | YEAR 25 |
| nhan_truc_y | yes | 3 round milestones | $25K, $50K, $75K |
| dong_lenh | no | ≤ 34 chars, lowercase | > 300 deposits · monthly interest |
| ket_trai / ket_phai | yes | label ≤ 22 chars + number | YOU PUT IN $30,000 / INTEREST ADDED $65,000 |
| chu_thich_gia_dinh | required if there is an assumption | ≤ 30 chars | * assumes 8%/year |
| cta | yes | ≤ 28 chars, uppercase | FOLLOW FOR MORE |
| bang_chay | no | 5–7 short items with up/down triangle arrows (drawn in SVG, since the mono font has no ▲▼) | COFFEE -$2, AUTO-SEND ON, 6-MONTH RESERVE FUND |

Numbers must be actually computed from the content's formula, and the two end parts must add up exactly to the big number.

## 4. Visual style
- Background: near-black with a green tint `#050B08`, with a very faint square grid `#0E1F16` (cells ~54px) and a faint green halo in the middle of the frame.
- Main green `#22E27A` (numbers, curve, bars), deep green `#0F6B3C` (the fill under the curve, unlit cells), yellow `#F2C94C` (the accent phrase in the title, the tail of the comparison bar, the axis label being reached), ivory white `#F2F7F3` (title text, the number being counted), red `#FF5A5A` used only for the down triangle (SVG) in the ticker.
- Fonts: the title is a bold, narrow, uppercase sans (Barlow Condensed 800 or Oswald 700); every number and small label is monospace (JetBrains Mono / IBM Plex Mono), small labels with a wide 0.12em letter-spacing.
- The big number and the curve have a green glow; when it locks in, the big number changes from white to green.
- Chart card: a 14px rounded frame, a 1px border `#143524`, a 6% translucent green background.
- No photos, no illustrative icons, no characters. The feel: a terminal + a stock price board.

## 5. Layout
| Zone (from top) | Span | Content |
|---|---|---|
| 0–8% | empty | top safe zone, only the grid background |
| 8–10% | label row | blinking green dot + nhan_kenh (left), nhan_phu (right) |
| 11–23% | title | 2 lines, left-aligned, each line ~6% of the frame tall |
| 25–74% | chart card | label + year marker (top row), the big number in the top 1/4 of the card, the line chart below, a BALANCE / PRINCIPAL legend |
| 76–83% | lower strip | at first: a row of tally-stroke columns counting deposits (1 column = 1 milestone, each column ~12 strokes stacked vertically); at the end: 2 numbers + a 2-color comparison bar with % |
| 85–88% | command line / CTA button | a terminal-style command line; at the end of the video a rounded green CTA button takes this spot |
| ~91% | ticker | text running horizontally and continuously, with lines above and below |
| 94–98% | candle strip | a row of tiny green and red candles in waves |
Left/right margins 5%. (Measurements re-checked against the original 720×1280 frame.)

## 6. Timeline
| Second | What happens | Motion |
|---|---|---|
| 0.0–0.4 | Only the channel label + the first numeric phrase of the title (e.g. "$100"), an empty chart card, a blinking cursor on the command line | the numeric phrase pops in, scale 0.9→1, 150ms |
| 0.4–1.3 | The title finishes appearing phrase by phrase; the axis and axis labels draw out; a vertical light bar sweeps the card from left to right; the command line types character by character | each phrase ~0.3s apart; the yellow phrase drops in slightly off then settles into place |
| 1.3–5.2 | Main phase: the year marker counts 00→N, the big number counts up, the curve draws gradually from the left, a glowing dot runs at the head of the line, the area under the line fills gradually, the dashed baseline runs along; the row of squares lights up cell by cell; the total-deposited number at the right of the lower strip increases with it | time is linear by year so the number rises slowly then surges; the big number's size grows from ~5% to ~9% of the card width; the axis label turns yellow when the line touches the milestone |
| 5.2–5.6 | Reaching the final milestone: the big number flashes then switches to green, a few light particles burst around the number | flash 120ms, particles fly 400ms |
| 5.6–6.6 | The lower strip changes: the row of squares collapses into a comparison bar; the left number appears first, the green-yellow part at the right stretches out, the right number counts up; the % appears in the bar; the assumption note appears under the chart | bar stretches ease-out 600ms |
| 6.6–7.2 | The CTA button rises in place of the command line | slides up 20px + faint→clear, 300ms |
| 7.2–8.0 | Hold the end frame; a light streak sweeps across the CTA button | light streak 600ms |

## 7. Motion rules
- In the first 5 seconds, every ≤ 0.5s something new appears or a number is changing.
- The ticker and the candle strip drift throughout the video, not stopping even on the end frame.
- Counting numbers use a monospace font so the width doesn't jitter; with comma thousands separators (English style).
- Camera is absolutely still. No scene changes, the whole video is one screen.
- Easing: entering elements use a short ease-out (150–300ms); the curve draws by data, no easing.

## 8. How to build in code
- Everything is DOM + SVG. The curve is a `<path>` built from `chuoi_gia_tri`, revealed gradually by a clip-path by progress; the fill area is the same path closed down to the axis with a vertical gradient.
- Main progress p = (t−1.3)/3.9; year marker = floor(p·N); the big number is interpolated between two adjacent milestones.
- Row of tally columns: N columns (1 column = 1 year milestone), each column 12 strokes; column i lights up gradually from the bottom up as progress passes milestone i.
- Vietnamese uppercase text with diacritics: title line-height ≥ 1.08 so the dot-below mark of the upper line doesn't overlap the line below.
- Background grid via `repeating-linear-gradient`; glow via 2-layer text-shadow for numbers, and for the curve 2 stacked paths (the lower path ×3 wider, alpha 0.25); do not use a `filter: drop-shadow` that changes over t (AUTHORING §10.2).
- Candle strip: generate ~120 candles from fixed-seed random numbers, shifting horizontally over t.

## 9. Sound (suggested)
Steady-beat, minimalist synth background music. Keyboard typing sounds as the title and the command line appear; a ticking that thickens as the number counts; a single "ding" + a short riser at 5.2s; a light whoosh as the comparison bar stretches out. The template has no narration; if narration is added, read exactly the title at 0–1.3s and the closing line at 5.6s.

## 10. When content runs longer than 8 seconds
Keep the background frame, channel label and ticker throughout. Each calculation is a 6–8s "screen" repeating the beat: a new title types out → the number counts → closes with the comparison bar. Between two screens, the chart card is wiped by a vertical sweeping bar (like at 0.4–1.3s). The CTA appears only on the last screen.

## 11. Don't
- Don't add colors outside the palette (green, yellow, white, a touch of red).
- Don't let the big number show its result up front: it must count up.
- Don't use icons, emoji, illustrative images or characters.
- Don't let the title run beyond 2 lines or be centered.
- Don't let the two end numbers fail to add up exactly to the big number.

## 12. Self-check
- Does the 0.0s frame already have big text (the first numeric phrase of the title)?
- Does the title have exactly 1 green phrase and 1 yellow phrase?
- At second 3, are the big number and year marker running, and is the curve half-drawn?
- Does the end frame have everything: a green big number, a comparison bar with %, an assumption note, a CTA button?
- Are the ticker and candle strip drifting in every frame?
- Is every number in monospace with comma thousands separators?



---
# AUTHORING
# AUTHORING — luật viết 1 cảnh video

Đọc hết trước khi viết. Cảnh = 1 thư mục có `index.html` tự chứa. Engine (HyperFrames + Chromium) mở trang, seek tới từng thời điểm t, chụp khung, ghép MP4 H.264 1080×1920 30fps.

## 1. Cấu trúc thư mục
```
<job>/scene/
  index.html        ← mày viết (1 file, CSS + JS nội tuyến)
  lib/              ← engine tự chép vào mỗi lần preview/render, KHÔNG sửa, KHÔNG tự tạo
    runtime/scene.js     (VideoScene: define, rng, ease, prog, lerp, clamp, fmtNum)
    vendor/gsap.min.js   (bắt buộc nạp: cầu nối seek của HyperFrames)
    vendor/three.module.js (+ three.core.js) — Three.js, nạp bằng ES module
    fonts/fonts.css      (5 họ font có đủ dấu tiếng Việt)
```
Được phép thêm file của riêng mày cạnh index.html (ảnh SVG tự vẽ, JSON dữ liệu). KHÔNG gọi mạng: cấm `http(s)://`, CDN, Google Fonts, `fetch` ra ngoài. Engine sẽ từ chối render.

## 2. Khung bắt buộc
```html
<!doctype html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1080, height=1920" />
<link rel="stylesheet" href="./lib/fonts/fonts.css" />
<script src="./lib/vendor/gsap.min.js"></script>
<script src="./lib/runtime/scene.js"></script>
<style>
  html, body { margin:0; width:1080px; height:1920px; overflow:hidden; background:#000; }
  #root { position:relative; width:1080px; height:1920px; overflow:hidden; }
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="8" data-fps="30" data-width="1080" data-height="1920">
  <!-- DOM / SVG / <canvas> của cảnh -->
</div>
<script>
  VideoScene.define({
    duration: 8, fps: 30, width: 1080, height: 1920,   // PHẢI khớp data-* của #root
    setup() { /* tuỳ chọn: dựng DOM/hình 1 lần, ĐỒNG BỘ (không await) */ },
    render(t) { /* vẽ TOÀN BỘ khung ở giây t */ },
  });
</script>
</body>
</html>
```
- Thời lượng/fps/kích thước khai ở 2 chỗ: `data-*` trên `#root` (engine đọc tĩnh) và `VideoScene.define` (chạy). Hai chỗ phải giống nhau.
- Dùng Three.js: `<script type="module"> import * as THREE from './lib/vendor/three.module.js'; ... VideoScene.define({...}) </script>`. `define` gọi trong module vẫn được.

## 3. Luật thời gian (quan trọng nhất)
- **Mọi khung là hàm thuần của t.** `render(t)` phải đặt lại mọi thứ nó đụng tới (style, text, transform, canvas) chỉ dựa vào t. Engine seek nhảy cóc, lùi, song song nhiều tab.
- Cấm: `Math.random()` (dùng `const r = VideoScene.rng(42)`, tạo mảng ngẫu nhiên MỘT lần ở ngoài render), `Date.now()`, `performance.now()`, `setTimeout/setInterval` để tạo chuyển động, `requestAnimationFrame` tự chạy vòng, CSS `animation`/`transition` (không seek được), `<video>` tự phát.
- Hiệu ứng tích luỹ (hạt bay, vệt mờ): tính lại từ t (vị trí = p0 + v·t), không cộng dồn qua khung.
- `VideoScene.rng(seed)` nhận 1 số nguyên, trả về **một hàm** `r()`; mỗi lần gọi `r()` ra số thực trong [0, 1), cùng seed thì luôn ra cùng chuỗi số. Gọi trong setup (hoặc ngoài render) để sinh dữ liệu cố định:
  ```js
  const r = VideoScene.rng(1234);
  const stars = Array.from({ length: 200 }, () => ({ x: r() * 1080, y: r() * 1920, s: 1 + r() * 3, ph: r() * Math.PI * 2 }));
  // trong render(t): nhấp nháy là hàm của t, không gọi r() nữa
  // const a = 0.5 + 0.5 * Math.sin(t * 3 + star.ph);
  ```
  Đừng gọi `r()` trong render(t): số ra sẽ phụ thuộc thứ tự seek.
- Tiện ích: `VideoScene.prog(t, start, dur)` → 0..1; `VideoScene.ease.outCubic/inOutCubic/outBack/outExpo/linear`; `VideoScene.lerp(a,b,k)`; `VideoScene.fmtNum(n, '.')` → `1.234.567`.
- GSAP: được dùng timeline riêng nhưng phải `paused: true` và trong `render(t)` gọi `myTl.seek(t)`. Đơn giản nhất: tự tính trong render.
- Canvas: `clearRect` đầu mỗi render. WebGL/Three: `new THREE.WebGLRenderer({ canvas, antialias:true, preserveDrawingBuffer:true })`, gọi `renderer.render(scene, camera)` trong render(t).
- Shader: truyền `uTime = t` qua uniform, không dùng đồng hồ.

## 4. Font (đủ dấu tiếng Việt, OFL)
CHỈ dùng 25 họ font dưới đây (đều có subset `vietnamese` thật, nằm trong `./lib/fonts/fonts.css`). Engine **từ chối render** cảnh khai báo font ngoài danh sách (lỗi `Font ngoài danh sách: "<tên>"`), và khi preview/render sẽ in cảnh báo `FONT_FALLBACK` / `FONT_OUTSIDE` / `FONT_WEIGHT` / `FONT_DIGITS` / `FONT_SMALL` / `FONT_DONG` nếu chữ đang hiện bằng font hệ thống, thiếu glyph, sai độ đậm, hoặc số viết bằng font script/viết tay. Luôn ghi fallback chung (`sans-serif`, `serif`, `monospace`) ở cuối, nhưng fallback không được là font chính.

| Loại | font-family | weight có sẵn | dùng cho |
|---|---|---|---|
| sans đậm hẹp | `'Barlow Condensed'` | 500 600 700 800 | tiêu đề in hoa, số liệu hẹp |
| sans hẹp | `'Oswald'` | 400 500 600 700 | kiểu Oswald / Bebas |
| poster hẹp | `'Anton'` | 400 (đã rất đậm, đừng đặt 700/800) | poster, tít to |
| sans | `'Be Vietnam Pro'` | 400 500 600 700 800 | thân bài, phụ đề |
| sans hình học | `'Montserrat'` | 400–900 | tít đậm hình học, khối chữ đen |
| sans UI | `'Manrope'` | 400–800 | giao diện app, Inter/DM Sans/Outfit |
| grotesk | `'Space Grotesk'` | 400 500 700 | công nghệ, kỹ thuật |
| tròn | `'Nunito'` | 400 600 700 800 900 | thân thiện, giáo dục |
| tròn mập | `'Baloo 2'` | 500 600 700 800 | hoạt hình, trẻ em, sticker |
| serif tương phản | `'Playfair Display'` | 400 600 700 900, italic 400 700 | sang trọng, tít serif |
| serif đọc | `'Lora'` | 400 600 700, italic 400 700 | trích dẫn, đoạn văn |
| serif cổ điển | `'Cormorant Garamond'` | 400 500 600 700, italic 400 600 | CHỈ chữ không dấu/số trang trí — đặt dấu mũ tiếng Việt sai (xem §10.5); chữ Việt dùng `'Playfair Display'` |
| slab | `'Alfa Slab One'` | 400 | poster slab, viễn tây |
| display khối | `'Bungee'` | 400 | biển hiệu, retro, neon |
| truyện tranh | `'Bangers'` | 400 | comic, meme, "BÙM!" |
| viết tay dễ đọc | `'Patrick Hand'` | 400 | ghi chú, bảng phấn |
| viết tay tròn | `'Mali'` | 400 500 600 700 | sổ tay, nhật ký |
| script | `'Dancing Script'` | 400 700 | chữ ký (KHÔNG cho số) |
| script đậm | `'Lobster'` | 400 | logo, tít retro (KHÔNG cho số) |
| script tròn | `'Pacifico'` | 400 | vui, mùa hè (KHÔNG cho số) |
| mono | `'JetBrains Mono'` | 400 500 700 | số đếm, terminal (không có ▲▼★: vẽ bằng SVG/CSS) |
| mono kỹ thuật | `'IBM Plex Mono'` | 400 500 600 | hồ sơ, máy móc |
| mono retro | `'Space Mono'` | 400 700 | máy chữ, retro |
| pixel | `'VT323'` | 400 | pixel, CRT, game cũ |
| gothic | `'Grenze Gotisch'` | 400 500 600 700 800 | blackletter, bản thảo trung cổ, metal |

Đã loại vì **không có subset tiếng Việt** (đừng dùng, engine báo lỗi): Bebas Neue, Fredoka, Poppins, DM Serif Display, DM Sans, Outfit, Rubik, Abril Fatface, Cinzel, Bodoni Moda, Archivo Black, Caveat, Kalam, Permanent Marker, Press Start 2P, Silkscreen, Pixelify Sans, Special Elite, Chewy, Monoton, Righteous, Titan One, Luckiest Guy, Bowlby One, Share Tech Mono, Varela Round. Inter, Roboto Mono, Itim, Noto Serif có tiếng Việt nhưng không đưa vào (đã có font cùng loại).

### Guidance gọi X → dùng Y
Quét toàn bộ `templates/guidance/*.md` (lệnh `node scripts/scan-guidance-fonts.mjs`). Số trong ngoặc = số mẫu nhắc tới.
| Guidance ghi | Dùng |
|---|---|
| Inter (9), Manrope (5), DM Sans (4), Outfit (4) | `'Manrope'` cùng weight (thân bài dài → `'Be Vietnam Pro'`) |
| JetBrains Mono (8) | `'JetBrains Mono'` |
| IBM Plex Mono (6), Courier/Courier New (3), Share Tech Mono | `'IBM Plex Mono'` (Courier máy chữ → `'Space Mono'`) |
| Oswald (8), Bebas Neue (5) | `'Oswald'` (Bebas → 600–700, in hoa, letter-spacing 0.02em) |
| Barlow Condensed, Roboto/Saira Condensed, League Gothic, Teko | `'Barlow Condensed'` |

### Chờ font trước khi vẽ lên canvas / WebGL
Font CSS chỉ tải khi có phần tử DOM dùng nó. `VideoScene.define` tự chờ font của các phần tử DOM, nhưng chữ vẽ bằng `ctx.fillText` hay texture Three.js thì phải chờ bằng tay:
```js
// define gọi ĐỒNG BỘ ở đầu script (không có await nào đứng trước nó); chờ font TRONG setup async
VideoScene.define({
  duration: 8, fps: 30, width: 1080, height: 1920,
  async setup() {
    await VideoScene.fontsReady(["800 120px 'Barlow Condensed'", "700 64px 'Baloo 2'"]);
    // giờ ctx.font = "800 120px 'Barlow Condensed'"; ctx.fillText('ĐƯỢC', …) mới đúng font, đủ dấu
  },
  render(t) { /* ... */ },
});
```
Đừng viết `await VideoScene.fontsReady(...)` rồi mới gọi `define`: engine kiểm khung cảnh ngay lúc trang nạp (StaticGuard), `define` đến muộn thì cảnh bị coi là không hợp lệ. `setup` trả Promise thì runtime tự chờ nó xong mới vẽ khung.
`VideoScene.fontsReady()` không tham số = chờ mọi font mà các phần tử chữ trong DOM đang dùng. Texture chữ Three.js: vẽ canvas sau khi chờ, rồi `new THREE.CanvasTexture(canvas)`; đổi chữ theo t thì vẽ lại và đặt `texture.needsUpdate = true`.

## 5. Chữ tiếng Việt
- Viết đủ dấu, đúng chính tả. Kiểm chữ có dấu trên/dưới (Ữ, Ặ, Ỷ, Ệ, Ọ) không bị cắt hay đè dòng: tiêu đề in hoa nhiều dòng dùng `line-height ≥ 1.08` (dấu nặng của Ệ/Ọ dòng trên rơi đúng vào đầu chữ dòng dưới nếu dòng quá sát), chừa 0,15em trên dòng đầu. `overflow:hidden` trên khối chữ hay cắt mất dấu.
- Tiếng Việt dài hơn tiếng Anh ~20–30%: giới hạn ký tự trong guidance áp cho bản Việt; chữ không vừa thì rút gọn câu, không bóp font dưới 32px.
- Tiền: `3.000.000đ`, `3 triệu` hoặc `VNĐ` — KHÔNG dùng ký hiệu `₫` (nhiều font vẽ sai, engine cảnh báo `FONT_DONG`); số lớn tròn hợp lý (`2,07 tỷ`). Dấu ngăn nghìn là dấu chấm, thập phân là dấu phẩy. Số đếm đặt trong font mono để không giật bề ngang.
- Số liệu phải TÍNH THẬT theo công thức và ghi giả định; các phần cộng lại phải khớp tổng.
- **Cỡ chữ tối thiểu 28px** trên khung 1080 (chữ chính ≥ 40px), tính cả khi bị scale nhỏ; engine cảnh báo `FONT_SMALL`.
- **Con số không dùng font script/viết tay** (Dancing Script, Lobster, Pacifico, Patrick Hand, Mali): ngày tháng, giá, điểm số, đồng hồ → dùng sans/condensed/mono. Script chỉ cho chữ ký, tên, câu ngắn trang trí.
- **Chữ viền**: `-webkit-text-stroke` vẽ viền đè vào TRONG nét chữ (chữ mảnh đi, dấu tiếng Việt bị lấp). Luôn kèm `paint-order: stroke fill` và đặt độ dày gấp đôi độ viền muốn thấy:
  ```css
  .vien { color:#fff; -webkit-text-stroke: 12px #000; paint-order: stroke fill; }  /* thấy viền ~6px bên ngoài */
  ```
  Hoặc dùng `text-shadow` nhiều lớp (viền tròn, an toàn cho dấu): `text-shadow: 0 0 0 #000, 3px 0 #000, -3px 0 #000, 0 3px #000, 0 -3px #000, 2px 2px #000, -2px 2px #000, 2px -2px #000, -2px -2px #000;`. Canvas: `ctx.lineJoin='round'; ctx.strokeText(...)` TRƯỚC rồi `ctx.fillText(...)` sau.
- Ký hiệu ngoài chữ cái (▲ ▼ ★ ✓ → ♥) nhiều font không có: vẽ bằng SVG/CSS, đừng gõ ký tự (engine báo `FONT_FALLBACK … thiếu glyph`).

## 6. Khung 9:16 và vùng an toàn
- Khung 1080×1920. Lề trái/phải ≥ 54px (5%).
- Trên 0–8% (0–150px) và dưới 82–100% (từ ~1580px) là vùng app (TikTok/Reels/Shorts) có thể che bởi tên kênh, caption, nút. Chữ chính (tiêu đề, số chốt, CTA) nằm trong 8%–82%. Guidance của mẫu đặt thứ gì ở mép (băng chạy, nhãn kênh) thì giữ theo guidance, nhưng đừng để thông tin bắt buộc chỉ nằm ở đó.
- Cột phải 85–100% chiều ngang ở nửa dưới bị nút like/share che: tránh đặt số quan trọng ở đó.

## 8. Lỗi hay gặp
- Khung 0,0s trống: phần tử đầu tiên phải hiện ở t=0 (hook), đừng để mọi thứ fade-in từ 0.
- Quên đặt lại style ở nhánh else → khi seek lùi phần tử vẫn còn trạng thái cũ.
- Đặt chuyển động bằng CSS transition/animation → render ra đứng im hoặc giật.
- Font chưa nạp: luôn dùng đúng tên họ trong bảng §4. Đừng đo kích thước chữ (offsetWidth) trong setup rồi giữ lại: font có thể nạp sau; đo lại trong render.
- `render` bị gọi trước khi setup xong → lỗi `null.setAttribute`: dựng mọi phần tử trong setup (đồng bộ) hoặc sẵn trong HTML.
- Canvas mờ: đặt thuộc tính `width/height` = kích thước px thật (1080×1920 hoặc kích thước vùng), không chỉ CSS.
- SVG `stroke-dashoffset` cần độ dài path: lấy `path.getTotalLength()` trong setup, không đoán.
- `text-shadow`/`filter: blur` lớn trên nhiều phần tử làm render chậm: giữ ≤ 20 phần tử có glow.
- Viết `NaN`/`undefined` ra màn hình khi t ngoài khoảng: luôn kẹp tiến độ bằng `prog()`.

## 9. Âm thanh (`scene/audio.json`)
Video không có file này thì ra **không tiếng**. Viết kèm `audio.json` cạnh `index.html`; engine tự tổng hợp nhạc + tiếng động (DSP thuần JS, không file tải về), đọc lời bằng VieNeu (tiếng Việt) hoặc Kokoro (tiếng Anh), dự phòng edge-tts, trộn, chuẩn hoá −14 LUFS, ghép AAC 192k vào MP4 lúc render. Đã render rồi thì chỉ cần `node cli.mjs audio <jobId>` (không render lại hình).
```json
{
  "music": { "style": "upbeat", "gain": -8 },
  "sfx": [
    { "t": 0.4, "name": "pop", "gain": -9 },
    { "t": 5.2, "name": "ding", "gain": -6 }
  ],
  "voice": null
}
```
- `t` = giây, **trùng mốc chuyển động thật trong `render(t)`** (lấy từ hằng số / `prog(t, start, …)` của cảnh: phần tử bật vào, số chốt, chuyển cảnh). Không rải sfx theo cảm tính.
- **6–15 sfx cho 8 giây.** Mỗi mốc chính 1 tiếng; không đặt 2 tiếng nổi bật cách nhau < 0,15s. Tiếng lặp (tick, pop) để gain thấp hơn tiếng chốt.
- `gain` (dB, tuỳ chọn): sfx mặc định −6 (tiếng nền nhỏ −12…−14, tiếng chốt −4…−6); nhạc 0 = ngang giọng đọc, mặc định −6 khi không lời, −12 khi có lời (nhạc còn tự hạ thêm lúc có giọng).
- `riser` dài 1,5s và dâng tới cuối: đặt `t` = mốc chốt − 1,5. `boom`/`impact`/`braam` có đuôi dài: tối đa 2–3 lần mỗi video.
- `seed` (tuỳ chọn) ở `music` đổi giai điệu; ở từng sfx đổi biến thể nhiễu.

**Tiếng động** (`name`): `whoosh` (gió lướt, quét trái→phải) · `swoosh` (lướt nhanh, sáng) · `swipe` (quẹt màn hình) · `pop` (pốp bong bóng chat) · `bubble` (bloop đi lên) · `water-drop` · `click` (nút bấm) · `tick` (đồng hồ/đếm số) · `typing` (gõ phím 7 nhịp, 0,75s) · `ding` (chuông trong) · `chime` (chuông 3 nốt) · `coin` · `notification` · `success` (hợp âm đi lên) · `error` · `riser` (dâng căng 1,5s) · `impact` (nổ trầm điện ảnh) · `boom` (dài, trầm hơn) · `thud` (rơi vật nặng) · `punch` · `stamp` (đóng dấu) · `glitch` · `sparkle` (lấp lánh) · `paper` · `page-flip` · `heartbeat` · `camera-shutter` · `zap` · `braam` (kèn trailer) · `hiss` (xì hơi) · `beep`. Nghe thử: `engine/audio/samples/sfx-all.wav` (mốc từng tiếng trong `sfx-all.txt`).

**Nhạc nền** (`music.style`), chọn theo §9 "Âm thanh" của guidance:
| style | hợp với |
|---|---|
| `chill` | lofi/piano ấm, chậm: chuyện đời thường, tin nhắn, cảm xúc nhẹ |
| `upbeat` | pop sáng 4 phách đều: số liệu, mẹo, sản phẩm, synth nhịp đều |
| `tense` | drone căng + nhịp tim: bí ẩn, cảnh báo, đếm ngược, true crime |
| `playful` | marimba tung tăng: hoạt hình, trẻ em, hài, sticker |
| `epic` | dàn dây + trống trận: trailer, ra mắt, chiến thắng |
| `retro-8bit` | game 8-bit: pixel, CRT, game cũ |
Guidance ghi "không nhạc" thì bỏ `music` (để `null`).

**Lời đọc** (`voice`): CHỈ viết khi frontmatter guidance có `narration: true` (hoặc người dùng yêu cầu); còn lại `"voice": null`.
```json
"voice": { "speaker": "Hải Đăng", "lines": [ { "t": 0.4, "text": "Giữa tháng, tiền bay mất." }, { "t": 6.0, "text": "Lumfin. Tải ngay." } ] }
```
- Mỗi dòng 1 câu ngắn, đọc bắt đầu đúng `t`. Ước lượng ~4,5 âm tiết/giây: câu phải đọc xong trước `t` của dòng sau và trước hết video (engine cảnh báo nếu lấn).
- Chữ viết bình thường (`Lumfin`, `5 triệu`); engine tự đổi cách đọc tên riêng ("Lum phin"). Cần đọc khác chữ thì thêm `"say": "..."`.
- `speaker` tiếng Việt (VieNeu): nam `Hải Đăng` (mặc định), `Thiện Minh` (kể chuyện, trầm), `Xuân Vĩnh`, `Quốc Tuấn`; nữ `Trúc Ly`, `Ngọc Huyền`, `Đoan Trang`, `Mai Anh` (tin tức). `"engine": "edge"` để dùng edge-tts (cần mạng).
- **Nội dung tiếng Anh** (không có chữ có dấu tiếng Việt): viết lời bằng tiếng Anh (~2,7 từ/giây), `speaker` tiếng Anh (Kokoro): nữ `af_heart` (US, mặc định), `af_bella` (US), `bf_emma` (UK); nam `am_michael` (US, trầm), `am_fenrir` (US, khoẻ), `bm_george` (UK, kể chuyện). Bỏ `speaker` thì engine tự chọn theo ngôn ngữ của lời. Số, `%`, `$`, năm viết bình thường (`$4.99`, `12%`, `2024`), engine tự đọc kiểu Anh. Cài: `pip install kokoro soundfile`; thiếu hoặc lỗi thì tự chuyển edge-tts tiếng Anh.

## 10. Bài học từ 104 cảnh thử
Rút từ đợt dựng thử toàn bộ thư viện mẫu (mỗi mẫu 1 cảnh 8 giây, render trên máy không có GPU rời). Guidance của mẫu nào còn ghi khác mục này thì làm theo mục này.

### 10.5 Font
- **Cormorant Garamond đặt dấu sai**: dấu mũ của ê/ô/â (và dấu chồng ế, ộ, ẩ…) lệch hẳn lên cao. Chữ tiếng Việt dùng `'Playfair Display'` (400 thay Cormorant 300–500, 700 thay 600+). Playfair dùng số kiểu cổ: số liệu đặt `font-variant-numeric: lining-nums`.
- Playfair Display không có 900 italic: dùng italic 700. Be Vietnam Pro không có 900 và không có italic trong bộ: dùng `'Baloo 2'` 800 hoặc `transform: skewX(-10deg)`.
- VT323 là font pixel duy nhất (nét mảnh): làm đậm bằng `text-shadow: 2px 0 currentColor, 0 2px currentColor, 2px 2px currentColor`.
- Patrick Hand là font cọ/viết tay duy nhất (mảnh): làm dày bằng viền `paint-order: stroke fill` cùng màu chữ.
- Tít in hoa có dấu nhiều dòng (Á, Í, Ỗ, Ế): `line-height ≥ 1.05` với font hẹp, `≥ 1.12` với serif.
- Không có font CJK, không có font slab ngoài Alfa Slab One, không có glyph ▲▼★✓→¡ trong đa số font: vẽ bằng SVG.

### 10.6 Thứ tự khởi tạo
- `VideoScene.define({...})` gọi đồng bộ ở đầu script, không có `await` đứng trước. Mọi việc phải chờ (font cho canvas/texture, dựng texture chữ) đặt trong `async setup()` (xem §4).
- Vẽ WebGL rồi dùng lại làm ảnh cho canvas 2D/DOM: renderer bật `preserveDrawingBuffer:true` và `ctx.drawImage(glCanvas, …)` ngay trong render(t). Đừng dùng `toDataURL()` làm `background-image` (bất đồng bộ, hay chụp ra khung trống).
- Hiệu ứng "vệt tích luỹ" (vẽ đè nền alpha nhỏ qua nhiều khung) trái luật §3: tính lại vệt từ lịch sử quỹ đạo — vẽ N vị trí trước đó `p(t - k·dt)` với alpha giảm dần.

### 10.8 Ngân sách hiệu năng
Máy render là CPU (WebGL phần mềm). Mỗi khung phải chụp xong **dưới 1 giây ở 1080×1920**; cảnh 8 giây = 240 khung, render bị dừng ở 10 phút. Những thứ đã làm cảnh vượt giới hạn trong đợt thử:
| Đừng | Làm thay |
|---|---|
| `feTurbulence` / `feDisplacementMap` đổi tham số theo t | dựng 3–4 bản nhiễu/nét sôi tĩnh trong setup, mỗi khung chọn 1 bản (đổi 8–12 lần/giây) hoặc rung toạ độ |
| `<pattern>` SVG xoay/dời theo t, tram chấm bằng pattern SVG | canvas `createPattern` vẽ 1 lần, xoay bằng `ctx.rotate` |
| `mix-blend-mode`, `filter`, `backdrop-filter` trên lớp toàn khung | vẽ sẵn lớp texture/lão hoá lên canvas 1 lần; trộn màu bằng gradient thường hoặc trong shader |
| `filter: blur()`, `shadowBlur`, `text-shadow` lớn đổi theo t | bản mờ vẽ sẵn (§10.3), quầng chồng nét (§10.2), ≤ 20 phần tử có glow |
| Shadow map 2048 + `PCFSoftShadowMap`, `PointLight` đổ bóng cho từng đèn | shadow map 1024 + `PCFShadowMap`, tối đa 1 đèn đổ bóng; bóng tiếp đất = đĩa gradient tối dưới vật; đèn nhỏ thì nướng sáng vào vertex color/`MeshBasicMaterial` |
| Hàng chục lớp vỏ (lông, len) × nhiều vật | ≤ 18 lớp vỏ cho cả cảnh |
| Hàng nghìn nét canvas vẽ lại mỗi khung | vẽ phần đã xong lên canvas đệm 1 lần (cache theo mốc), mỗi khung chỉ vẽ phần đang mọc; hoặc 1 lệnh vẽ WebGL (`InstancedMesh`/`Points`) |
| Upload 2 canvas 1080×1920 vào texture mỗi khung | texture ½ độ phân giải, chỉ upload khi đổi |
Kiểm nhanh: `node ../../engine/preview.mjs scene --frame 4 -o k.jpg` — 1 khung mất quá vài giây là cảnh sẽ render quá giờ.


