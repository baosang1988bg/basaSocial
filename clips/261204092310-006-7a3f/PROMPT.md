# Việc: dựng 1 cảnh video từ mẫu 006 "Bản đồ giấy da, chibi đối đầu"

Mày là AI dựng cảnh. Thư mục làm việc hiện tại là thư mục job `261204092310-006-7a3f`.
Đầu ra: `brief.json`, `scene/index.html` (1080×1920, 25s, 30fps) và `scene/audio.json` (nhạc + tiếng động), cùng phong cách mẫu, nội dung của người dùng.

## Nội dung người dùng (nguyên văn)
"""
NĂM 938 · TRẬN BẠCH ĐẰNG
NGÔ QUYỀN vs QUÂN NAM HÁN
Lưu Hoằng Tháo đưa chiến thuyền lớn vượt biển vào cửa sông Bạch Đằng.
Ngô Quyền cho đóng hàng nghìn cọc gỗ bịt sắt nhọn cắm ngầm dưới lòng sông.
Lúc triều lên, thuyền nhỏ Đại Việt giả thua nhử quân địch vào sâu trận địa.
Khi nước rút, cọc nhọn đâm thủng chiến thuyền, quân Nam Hán tan tác hoàn toàn.
Bạn có biết cách người xưa đóng cọc dưới sông sâu? Xem Phần 2!
"""

## Các bước (làm đúng thứ tự)
1. Đọc kỹ GUIDANCE (dưới) và AUTHORING (dưới).
2. Rút "ô nội dung" theo §3 của guidance từ nội dung người dùng. Viết tiếng Việt đủ dấu. Ô nào cần số thì TÍNH THẬT (ghi công thức + giả định). Ghi `brief.json`:
   `{ "templateId": "006", "durationS": 25, "slots": { <tên ô>: <giá trị> }, "calc": { "formula": "...", "assumptions": "...", "checks": "..." }, "notes": "chỗ phải rút gọn/đoán" }`
   Nội dung thiếu ô bắt buộc thì tự đặt hợp lý và ghi vào notes. Không bịa số liệu thực tế (giá, lãi suất thật) — dùng đúng số người dùng đưa, còn lại ghi "giả định".
3. Viết `scene/index.html` theo AUTHORING (khung bắt buộc, mọi khung là hàm của t, chỉ dùng ./lib, không gọi mạng) và GUIDANCE §4–§8. Thời lượng 25 giây (guidance viết cho 8 giây): nếu 25 < 8 thì co các mốc §6 theo tỉ lệ 25/8; nếu 25 > 8 thì làm theo §10 "Khi nội dung dài hơn 8 giây".
4. Chạy bằng Bash (không dùng PowerShell): `node ../../engine/preview.mjs scene -o preview.jpg`
5. Mở `preview.jpg` (mẫu này không kèm ảnh tham chiếu: đối chiếu với mô tả §4–§7 của guidance). Trả lời từng câu §12 "Tự kiểm" (có/không) + soát: chữ tiếng Việt đủ dấu không bị cắt, số liệu khớp brief, không phần tử tràn khung, không chép chữ ví dụ của §3 vào video.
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
  - Người dùng đã chọn âm thanh: KHÔNG lời đọc: `"voice": null` (kể cả mẫu có narration).

Chỉ được: đọc/ghi/sửa file TRONG thư mục job này (đường dẫn tương đối `./…`), chạy đúng lệnh preview ở bước 4 (đối số chỉ trỏ vào `scene` và file trong thư mục job). Không đọc file ngoài thư mục job, không cài gì, không gọi mạng.

## Video dài 25 giây (25s): nhiều cảnh nối nhau
Guidance viết cho 1 màn 8 giây. Với 25 giây, làm theo §10 "Khi nội dung dài hơn 8 giây" của guidance:
- Chia nội dung thành khoảng 3 cảnh nối nhau, mỗi cảnh 6–10 giây (không cảnh nào < 5s hay > 12s). Ghi danh sách cảnh vào `brief.json` trường `scenes`: `[{ "from": 0, "to": 8, "y": "ý chính", "slots": {…} }, …]`; mỗi cảnh có ô nội dung riêng theo §3.
- Giữ phần tử xuyên suốt §10 nêu (khung nền, nhãn kênh, băng chạy…) trôi liên tục qua mọi cảnh; chỉ phần nội dung đổi. Chuyển cảnh theo cách §10 mô tả (nếu §10 không nói thì quét/xoá ≤ 0,5s, cùng chất mẫu). CTA/thẻ kết chỉ ở cảnh cuối.
- Mỗi khung là HÀM THUẦN của t: tính cảnh hiện tại bằng `i = cảnh chứa t`, `p = (t − from_i)/(to_i − from_i)`; dựng lại trạng thái từ đầu theo t, KHÔNG cộng dồn biến qua các khung, không phụ thuộc khung trước (engine seek nhảy cóc).
- Hiệu năng: mỗi lần `render(t)` phải xong < 1 giây kể cả ở giây cuối. Không tạo phần tử DOM/mesh mới trong render(t) (dựng sẵn 1 lần, chỉ đổi thuộc tính), không vòng lặp tỉ lệ với t, ẩn (display:none / visible=false) phần tử của cảnh không hiện.
- Âm thanh: sfx khoảng 1 cái mỗi 1–1,5 giây theo đúng mốc chuyển động; nhạc nền phủ đủ 25 giây.

---
# GUIDANCE mẫu 006
---
id: "006"
title: Bản đồ giấy da, chibi đối đầu
category: faceless
genre: lịch sử / chiến tranh cổ đại
technique: [canvas2d, svg, dom]
difficulty: 4
aspect: "9:16"
duration_s: 8
narration: true
---

## 1. Một câu
Lịch sử "tóm tắt 60 giây": trên tấm bản đồ cổ giấy da vẽ tay, dấu sáp đỏ ghi năm đóng xuống, hai nhân vật chibi kiểu đồ chơi (một vị tướng trẻ và một vị vua) đứng trên lãnh thổ của mình, lãnh thổ bên kia bừng màu, đường hành quân nét đứt đỏ chạy qua, hai bên đụng nhau dưới cặp kiếm chéo, kết bằng dải ruy băng câu hỏi + "Phần n". Người xem dừng lại vì dấu sáp đập xuống và tiêu đề đối đầu 2 dòng (tieu_de_1 + tieu_de_2).

## 3. Ô nội dung
Ví dụ chỉ để hiểu định dạng ô; không chép ví dụ vào video.
| Ô | Bắt buộc | Giới hạn | Ví dụ (trung tính) |
|---|---|---|---|
| moc_thoi_gian | có | ≤ 4 ký tự số + ≤ 3 ký tự dòng dưới | 218 / TCN |
| vung_ban_do | có | 1 khu vực địa lý thật | Bán đảo Iberia – Bắc Phi |
| phe_a | có | nhân vật chibi + nhãn ≤ 12 ký tự | <vị tướng> / <xứ A> |
| phe_b | có | nhân vật chibi + nhãn ≤ 12 ký tự | <vị vua> / <xứ B> |
| nhan_series | có | ≤ 16 ký tự in hoa | SỬ NHANH |
| tieu_de_1 | có | ≤ 16 ký tự serif, 1 cụm số tô đỏ | Tướng 29 tuổi |
| tieu_de_2 | có | ≤ 34 ký tự viết tay, 1 cụm tô đỏ gạch chân | đấu đế chế mạnh nhất vùng |
| bieu_tuong_dung_do | có | 1 icon | 2 thanh kiếm chéo |
| cta_ruy_bang | có | câu hỏi ≤ 10 ký tự + "Phần n" + mũi tên | Ai thắng? Phần 2 + mũi tên vẽ bằng SVG |

## 4. Phong cách hình
- Bản đồ cổ: giấy da vàng nâu `#D9B98A` → mép cháy tối `#7A5A35` (vignette nâu mạnh ở 4 góc), vết ố loang `#B58B57`, nếp gấp mờ. Biển xanh lơ xám `#5E8C99` với nét sóng gạch mảnh; núi vẽ nét mực nâu đậm `#4A3520` kiểu khắc gỗ; cây cọ nhỏ dọc sông; hoa hồng la bàn nét mực góc trái dưới.
- Lãnh thổ phe B khi bừng: phủ cam đất `#D98B4B` 35% + gạch chéo mảnh đỏ nâu; viền lãnh thổ nét đứt đỏ `#B3262E`. Phe A: phủ xanh rêu `#9AA34A` 30%.
- Nhân vật chibi: tỉ lệ đầu ≈ 1/2 thân, mắt to, kiểu đồ chơi vinyl bóng (có highlight trắng, đổ bóng mềm). Phe A: mũ giáp vàng đồng `#D4A23C` chùm lông đỏ, áo choàng đỏ `#B3262E`. Phe B: vương miện vàng, râu đen xoăn, áo tím `#5B2A86` viền vàng.
- Nhãn địa danh: thẻ giấy trắng ngà `#F4EEDF`, viền nâu mảnh, chữ viết tay nghiêng nâu đen ('Patrick Hand' 400), xoay −3° đến 3°.
- Dấu sáp: tròn méo, đỏ son `#A51E2A` có rìa sáp chảy, số năm serif đậm trắng ngà dập nổi, dòng dưới (TCN/SCN) nhỏ giãn chữ.
- Hộp tiêu đề: nền ngà `#F3ECDD`, viền vàng đồng 2px, 4 đinh tán kim cương vàng ở góc, đổ bóng mềm; nhãn series là viên nâu đen `#3A2A1C` chữ ngà in hoa giãn chữ + 2 hoa thị 4 cánh vàng (vẽ bằng SVG). Dòng 1 serif đậm ('Playfair Display' 700), nâu đen `#2B1D14`, số đỏ `#B3262E`. Dòng 2 viết tay ('Patrick Hand' 400, làm dày bằng viền cùng màu `paint-order: stroke fill`) nâu, cụm nhấn đỏ có gạch chân bút lông đỏ.
- Ruy băng CTA: đỏ `#A51E2A` hai đuôi cắt chữ V, đường khâu nét đứt vàng nhạt ở trong mép; câu hỏi serif đậm ngà, "Phần 2" viết tay vàng `#F2C46B` + mũi tên vẽ SVG.

## 5. Bố cục
| Vùng (từ trên) | Chiếm | Nội dung |
|---|---|---|
| 8–20% | dấu sáp | góc phải trên, tâm ~88% ngang, 13% dọc, đường kính ~18% rộng khung |
| 8–48% | nhân vật + nhãn | phe A tâm ~50% ngang / 28% dọc (lúc đầu ở góc trái trên ~18% ngang); phe B tâm ~80% ngang / 38% dọc; nhãn đặt dưới chân mỗi nhân vật |
| 56–58% | nhãn series | canh giữa, đè lên mép trên hộp |
| 57–71% | hộp tiêu đề | rộng 85% khung, canh giữa |
| 80–87% | ruy băng CTA | rộng ~80%, canh giữa |
| 88–100% | bản đồ trống | la bàn góc trái dưới |
Bản đồ phủ toàn khung, tràn lề.

## 6. Dòng thời gian
| Giây | Chuyện xảy ra | Chuyển động |
|---|---|---|
| 0,0–0,5 | Hook: dấu sáp đập xuống (khung 0 dấu còn to, mờ, xoay); phe A đã đứng trên lãnh thổ của mình | dấu scale 1,6→1, xoay −20°→−8°, alpha 0,4→1, 250ms, nảy nhẹ cuối |
| 0,5–1,0 | Bản đồ trôi chậm; camera bắt đầu pan lên/đẩy vào | pan liên tục |
| 1,0–2,0 | Hộp tiêu đề bật lên; dòng 1 (tieu_de_1) hiện, dòng 2 viết tay chạy ra từng chữ | hộp scale 0,9→1 + mờ→rõ 250ms; viết tay lộ trái→phải ~1s |
| 2,0–2,5 | Gạch chân đỏ vẽ dưới cụm nhấn; lãnh thổ phe B bừng cam + viền nét đứt; phe B trượt vào từ phải | gạch chân vẽ 300ms; phe B trượt 25% khung, ease-out |
| 2,5–4,0 | Phe B giật mình: dấu "!" đỏ bật trên đầu + vạch hoảng; nhãn phe B hiện; mũi tên đường hành quân đỏ nét đứt chạy từ lãnh thổ A vào lãnh thổ B | "!" pop + lắc; nét đứt vẽ dần |
| 4,0–5,0 | Phe A tiến theo đường hành quân tới sát phe B; camera đẩy vào vùng giáp ranh | phe A nhún nhảy bước đi, dịch ~30% khung |
| 5,0–5,5 | Cao trào: 2 thanh kiếm chéo bật lên giữa 2 nhân vật thay chỗ "!" | kiếm xoè từ 0° ra ±45° + scale, 200ms, có tia loé |
| 5,5–8,0 | Ruy băng CTA trượt lên từ đáy; giữ khung kết, 2 nhân vật thở nhẹ | ruy băng mở từ giữa ra 2 bên 350ms |

## 7. Luật chuyển động
- Camera luôn trôi trên bản đồ (pan + đẩy rất chậm, tổng ~15% khung trong 8s); không bao giờ đứng hẳn.
- Nhân vật luôn có chuyển động nhỏ: nhún 2–3px, chớp mắt, tay vung kiếm.
- Phần tử UI (dấu, hộp, ruy băng) vào bằng "đóng dấu"/"bật": scale lớn → 1 với overshoot nhẹ.
- Nhãn địa danh lắc nhẹ như giấy dán.
- Mỗi 0,5–1s có 1 sự kiện mới cho tới 5,5s.
- Không cắt cảnh.

## 8. Cách dựng bằng code
- Giấy da bằng canvas 2D (vẽ 1 lần, cache): nền màu `#D9B98A`; cộng `fbm` 2 tầng (tần số thấp cho vết ố, tần số cao cho thớ giấy) điều chỉnh sáng ±12%; vignette nâu radial; nếp gấp = vài đường thẳng sáng/tối mờ 1px.
- Bản đồ: đường bờ biển (path đơn giản hoá, làm gồ ghề bằng cách cộng nhiễu có seed vào toạ độ điểm) tô xanh biển; hoạ tiết núi = "^" nét mực lặp có biến thể (seed), cọ = symbol nhỏ; sóng = nét gạch ngắn lặp. Vẽ cả lớp bản đồ + mực 1 LẦN lên canvas cùng lớp giấy da, mực tô màu nâu trong suốt thay cho `mix-blend-mode`; camera pan chỉ dời/scale canvas đó (AUTHORING §10.8).
- Nhân vật chibi: SVG nhiều lớp với gradient radial để ra độ bóng đồ chơi (vùng sáng trên trái, rim tối dưới), highlight ellipse trắng 70% trên mũ/vương miện; (Mẫu tham chiếu nhiều khả năng dùng ảnh minh hoạ dựng sẵn — đoán; bản code dùng SVG gradient là đủ.)
- Dấu sáp: path tròn có bán kính r(θ) = R(1 + 0,05·noise(θ)) + vài giọt chảy; độ dập nổi = gradient radial sáng trên-trái/tối dưới-phải + viền trong tối; chữ khắc = chữ màu sáng lệch 2px trên chữ màu tối. Vẽ 1 lần lên canvas riêng, mỗi khung chỉ scale/xoay (không dùng `feSpecularLighting`/`feTurbulence` trên phần tử chuyển động).
- Đường hành quân: SVG path `stroke-dasharray` đỏ, lộ bằng `stroke-dashoffset`; đầu mũi tên tam giác đỏ.
- Hộp tiêu đề, ruy băng, nhãn: DOM; chữ viết tay lộ bằng clip-path chạy ngang.

## 9. Âm thanh (đề xuất)
Có lời đọc giọng nam kể chuyện, nhịp nhanh, hơi hài. Nhạc nền orchestral sử thi dạng nhẹ (trống trận + dây). "Thịch" sáp ở 0,0s; tiếng giấy sột soạt khi hộp bật; "huh?!" hoạt hình khi phe B giật mình; tiếng kèn + kiếm chạm "keng" ở 5,0s; trống dồn nhỏ khi ruy băng lên.

## 10. Khi nội dung dài hơn 8 giây
Giữ bản đồ, dấu sáp mốc thời gian, hộp tiêu đề và kiểu nhãn xuyên suốt. Mỗi giai đoạn lịch sử là 1 nhịp 4–6s: dấu sáp mới đóng đè (năm mới), camera bay trên bản đồ tới vùng mới, đường hành quân vẽ tiếp, lãnh thổ đổi màu. Nhân vật đi theo đường. Ruy băng "Phần n" chỉ ở cuối.

## 11. Đừng làm
- Đừng dùng bản đồ hiện đại phẳng hoặc màu sạch: phải là giấy da cũ, nét mực.
- Đừng dùng font sans hiện đại; chỉ serif cổ + viết tay.
- Đừng cho nhân vật kiểu người thật hay que vẽ; phải chibi đầu to.
- Đừng để quá 2 màu nhấn ngoài nền giấy (đỏ son là chính, vàng đồng phụ).
- Đừng đặt tiêu đề che mất cả 2 nhân vật.

## 12. Tự kiểm
- Khung 0s có dấu sáp đang đập xuống và 1 nhân vật trên bản đồ không?
- Nền có vignette nâu, vết ố, nét mực núi/sông không?
- Hộp tiêu đề có nhãn series, dòng serif có số đỏ, dòng viết tay có gạch chân đỏ không?
- Lãnh thổ phe B có phủ màu + viền nét đứt đỏ và có đường hành quân không?
- Ở ~5s có biểu tượng kiếm chéo giữa 2 nhân vật không?
- Khung kết có ruy băng đỏ "…? Phần n" không?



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
| Playfair Display (16), DM Serif Display (11), Abril Fatface, Bodoni Moda | `'Playfair Display'` (DM Serif → 700; Abril/Bodoni → 900) |
| Patrick Hand (3), Caveat (3), Kalam (2), Permanent Marker | `'Patrick Hand'` (Permanent Marker → `'Patrick Hand'` + `font-weight:400`, cỡ to) |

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


