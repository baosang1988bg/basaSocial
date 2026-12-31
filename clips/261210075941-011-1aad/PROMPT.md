# Việc: dựng 1 cảnh video từ mẫu 011 "Giấy cắt dán giải thích"

Mày là AI dựng cảnh. Thư mục làm việc hiện tại là thư mục job `261210075941-011-1aad`.
Đầu ra: `brief.json`, `scene/index.html` (1080×1920, 25s, 30fps) và `scene/audio.json` (nhạc + tiếng động), cùng phong cách mẫu, nội dung của người dùng.

## Nội dung người dùng (nguyên văn)
"""
DEMO BLUEPRINT V2 — VÌ SAO LỖ ỐC IN 3D LUÔN BỊ CHẬT?
1) Hook: Thiết kế lỗ 5.0 mm nhưng in ra chỉ còn 4.6 mm, ốc M5 không đút lọt.
2) Nguyên nhân 1 (Bẫy #1): File STL biến đường tròn thành đa giác dây cung ăn lẹm vào trong.
3) Nguyên nhân 2 (Bẫy #2): Đầu phun 200°C đi vòng hẹp kéo sợi nhựa nóng co về tâm.
4) Giải pháp: Bật X-Y Hole Compensation +0.20 mm trong Bambu Studio — chỉ nới lỗ trong, giữ nguyên kích thước ngoài 20.0 mm.
5) Tóm tắt 3 quy tắc + chào kết BASA 3D.
"""

## Các bước (làm đúng thứ tự)
1. Đọc kỹ GUIDANCE (dưới) và AUTHORING (dưới).
2. Rút "ô nội dung" theo §3 của guidance từ nội dung người dùng. Viết tiếng Việt đủ dấu. Ô nào cần số thì TÍNH THẬT (ghi công thức + giả định). Ghi `brief.json`:
   `{ "templateId": "011", "durationS": 25, "slots": { <tên ô>: <giá trị> }, "calc": { "formula": "...", "assumptions": "...", "checks": "..." }, "notes": "chỗ phải rút gọn/đoán" }`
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
  - Người dùng đã chọn âm thanh: KHÔNG nhạc nền: `"music": null`; KHÔNG lời đọc: `"voice": null` (kể cả mẫu có narration).

Chỉ được: đọc/ghi/sửa file TRONG thư mục job này (đường dẫn tương đối `./…`), chạy đúng lệnh preview ở bước 4 (đối số chỉ trỏ vào `scene` và file trong thư mục job). Không đọc file ngoài thư mục job, không cài gì, không gọi mạng.

## Video dài 25 giây (25s): nhiều cảnh nối nhau
Guidance viết cho 1 màn 8 giây. Với 25 giây, làm theo §10 "Khi nội dung dài hơn 8 giây" của guidance:
- Chia nội dung thành khoảng 3 cảnh nối nhau, mỗi cảnh 6–10 giây (không cảnh nào < 5s hay > 12s). Ghi danh sách cảnh vào `brief.json` trường `scenes`: `[{ "from": 0, "to": 8, "y": "ý chính", "slots": {…} }, …]`; mỗi cảnh có ô nội dung riêng theo §3.
- Giữ phần tử xuyên suốt §10 nêu (khung nền, nhãn kênh, băng chạy…) trôi liên tục qua mọi cảnh; chỉ phần nội dung đổi. Chuyển cảnh theo cách §10 mô tả (nếu §10 không nói thì quét/xoá ≤ 0,5s, cùng chất mẫu). CTA/thẻ kết chỉ ở cảnh cuối.
- Mỗi khung là HÀM THUẦN của t: tính cảnh hiện tại bằng `i = cảnh chứa t`, `p = (t − from_i)/(to_i − from_i)`; dựng lại trạng thái từ đầu theo t, KHÔNG cộng dồn biến qua các khung, không phụ thuộc khung trước (engine seek nhảy cóc).
- Hiệu năng: mỗi lần `render(t)` phải xong < 1 giây kể cả ở giây cuối. Không tạo phần tử DOM/mesh mới trong render(t) (dựng sẵn 1 lần, chỉ đổi thuộc tính), không vòng lặp tỉ lệ với t, ẩn (display:none / visible=false) phần tử của cảnh không hiện.
- Âm thanh: sfx khoảng 1 cái mỗi 1–1,5 giây theo đúng mốc chuyển động; nhạc nền phủ đủ 25 giây.

---
# GUIDANCE mẫu 011
---
id: "011"
title: Giấy cắt dán giải thích
category: faceless
genre: giải thích tâm lý / phát triển bản thân
technique: [svg, dom]
difficulty: 3
aspect: "9:16"
duration_s: 8
narration: true
---

## 1. Một câu
Video giải thích phong cách giấy cắt dán trên nền giấy vở kẻ dòng: băng tiêu đề giấy xanh than dán băng keo, cô gái giấy mắt thâm ngồi bàn lướt điện thoại, đồng hồ giấy và bong bóng suy nghĩ hiện ra, con dấu đỏ dạng công thức đóng xuống kèm dòng viết tay, rồi thẻ mẹo được tick và băng giấy vàng CTA ghim lại. Người xem dừng lại vì nhận ra mình trong nhân vật + chất liệu thủ công ấm.

## 3. Ô nội dung
Ví dụ chỉ để hiểu định dạng ô; không chép ví dụ vào video.
| Ô | Bắt buộc | Giới hạn | Ví dụ (trung tính) |
|---|---|---|---|
| tieu_de_nho | có | ≤ 10 ký tự in hoa | VÌ SAO TA |
| tieu_de_lon | có | ≤ 14 ký tự in hoa | NGẠI BẮT ĐẦU |
| nhan_vat | có | 1 người giấy trong tư thế thể hiện vấn đề | cô gái ngồi bàn, tay chống cằm, cầm điện thoại |
| dao_cu_1 | có | 1 đồ vật tượng trưng (việc phải làm) | đồng hồ báo thức giấy |
| dao_cu_2 | có | 1 thứ cám dỗ trong bong bóng nghĩ | điện thoại có tim |
| con_dau | có | ≤ 12 ký tự, dạng công thức | ÍT > KHÔNG |
| chu_viet_tay | có | ≤ 30 ký tự, cụm cuối đỏ | não sợ **bước đầu tiên** |
| nhan_meo | có | ≤ 4 ký tự in hoa | MẸO |
| meo | có | dòng nhỏ viết tay ≤ 10 ký tự + dòng đậm ≤ 18 ký tự | Chỉ cần / làm 5 phút đầu |
| cta | có | ≤ 20 ký tự | Lưu lại để thử |

## 4. Phong cách hình
- Nền giấy vở: kem `#F3ECDD` có dòng kẻ ngang xanh nhạt `#D8DCE3` cách ~3% chiều cao, lề đỏ dọc `#E59A9A` ở ~10% ngang, hàng lỗ bấm tròn xám nhạt `#E4DCCB` ở mép trái; thớ giấy lấm tấm.
- Mọi vật là giấy cắt: màu phẳng có thớ giấy nhẹ, mép hơi xơ không đều, đổ bóng mềm `rgba(60,40,20,.25)` dịch 4–6px xuống dưới như được dán nổi lên.
- Băng tiêu đề: giấy xanh than `#26315C`, xoay −1,5°, 2 miếng băng keo washi chéo ở 2 góc trên (hồng `#E8A3C0` trái, vàng mù tạt `#E3B94A` phải) trong mờ 70%. tieu_de_nho vàng `#E8B83A` sans/serif đậm nhỏ giãn chữ; tieu_de_lon serif đậm (`'Playfair Display'` 900) kem `#F3ECDD`.
- Nhân vật: tóc xanh đen `#1E2238` rối có búi, áo len đỏ cam `#D9483B`, quần jean `#2B3566`, dép hồng `#F29BB0`, quầng mắt tím `#7A5A8A`; bàn gỗ vàng nâu `#D79B47`, ghế xanh `#2E8B7A`, laptop xanh than, chồng sách nhiều màu, cốc bút.
- Đồng hồ: vành xanh ngọc `#2E9B8A`, mặt kem, kim đỏ và đen, 2 chuông vàng. Bong bóng nghĩ: mây trắng giấy với 3 chấm tròn nhỏ dẫn xuống đầu nhân vật.
- Con dấu: đỏ `#D9483B` chữ serif in hoa, viền chữ nhật đôi, nghiêng −4°, có texture mực đốm + chấm mực văng quanh. Chữ viết tay: font tay nghiêng (`'Patrick Hand'` 400) xanh than, cụm cuối đỏ, mũi tên vẽ tay cong.
- Thẻ mẹo: giấy trắng ngà `#F7F3EA` bo góc nhỏ, băng keo xanh ngọc góc phải, nhãn nhan_meo giấy vàng nhỏ ở góc trái trên, ô vuông xanh than với dấu tick đỏ vẽ tay. CTA: dải giấy vàng mù tạt `#E3B94A` chữ serif đậm xanh than, có đinh ghim đỏ.
- Đồ trang trí rải rác: chấm tròn xanh/hồng, sao vàng/đỏ, tam giác hồng, xoắn ốc xanh than — tất cả là giấy cắt nhỏ 2–4% rộng khung, đặt sát 2 mép.

## 5. Bố cục
| Vùng (từ trên) | Chiếm | Nội dung |
|---|---|---|
| 6–21% | băng tiêu đề | rộng 86% khung, canh giữa |
| 23–37% | vùng thông điệp | con dấu (24–36%) rồi được thay bằng thẻ mẹo (23–36%) |
| 37–43% | dòng phụ | chữ viết tay + mũi tên / dải CTA vàng |
| 43–58% | đạo cụ ý | đồng hồ trái (8–26% ngang), bong bóng nghĩ phải (62–94% ngang) |
| 53–98% | nhân vật + bàn | canh giữa, rộng ~65% khung |
| mép 0–8% và 92–100% ngang | đồ trang trí | |

## 6. Dòng thời gian
| Giây | Chuyện xảy ra | Chuyển động |
|---|---|---|
| 0,0–0,5 | Hook: băng tiêu đề đã dán; nhân vật trồi lên từ đáy (khung 0 còn nhỏ, lệch trái dưới) | nhân vật bật lên + to ra, easeOutBack 400ms |
| 0,5–1,5 | Nhân vật ngồi giữa khung, mắt lờ đờ lướt điện thoại | thở nhẹ, đầu nghiêng |
| 1,5–2,0 | Đồng hồ giấy bật ra góc trái trên | pop + lắc chuông |
| 2,0–2,5 | Bong bóng nghĩ (điện thoại) nở ra bên phải, 3 chấm hiện lần lượt từ đầu nhân vật | mây scale 0→1 + overshoot |
| 2,5–3,0 | Một dải giấy (xanh than + đỏ) lướt ngang qua đáy khung — dấu sắp đến (đoán: chuyển cảnh trang trí) | trượt ngang nhanh 200ms |
| 3,0–3,5 | Con dấu (con_dau) đập xuống, mực văng | scale 1,5→1 + rung 2 nhịp, 150ms; chấm mực bật ra |
| 3,5–4,5 | Chữ viết tay (chu_viet_tay) chạy ra từng chữ, mũi tên cong vẽ ra trỏ vào bong bóng | lộ trái→phải ~0,8s; mũi tên vẽ nét 300ms |
| 4,5–5,0 | Con dấu + chữ tay biến mất; thẻ mẹo (ô vuông trống) trượt vào | thẻ rơi nhẹ từ trên + xoay về 0° |
| 5,0–5,5 | Dấu tick đỏ vẽ vào ô; nhãn nhan_meo + băng keo xanh hiện | tick vẽ nét 250ms |
| 6,0–6,5 | Dải vàng CTA trượt vào từ trái | trượt 300ms ease-out |
| 6,5–8,0 | Đinh ghim đỏ cắm vào góc dải; giữ khung kết | ghim rơi + nảy 150ms |

## 7. Luật chuyển động
- Mọi phần tử vào như giấy được đặt lên: pop có overshoot nhỏ, hơi xoay ±3° rồi về, bóng đổ to lên khi "nhấc" và nhỏ lại khi "dán".
- Đồng hồ: kim giây quay liên tục, chuông rung lặp; bong bóng nghĩ phồng xẹp nhẹ; điện thoại trong bong bóng có vạch rung.
- Nhân vật thở và chớp mắt; tóc rung nhẹ. Đồ trang trí lắc lư ±2° chậm.
- Nhịp: 0,5–1s có 1 phần tử mới; con dấu là cú mạnh duy nhất.
- Camera đứng yên, không cắt cảnh; vùng thông điệp thay nội dung tại chỗ.

## 8. Cách dựng bằng code
- Toàn SVG/DOM. Chất liệu giấy làm thủ tục nhưng KHÔNG dùng filter SVG trên các mảnh đang chuyển động (mỗi khung lọc lại sẽ render quá giờ, AUTHORING §10.8):
  - Thớ giấy: trong setup vẽ 1 canvas 512×512 nhiễu hạt (±6% sáng, sinh từ `VideoScene.rng`), dùng làm `<pattern>` tĩnh (không xoay/dời) phủ alpha thấp lên mỗi mảnh, hoặc làm `background-image` cho mảnh DOM.
  - Mép xơ: dựng path của mảnh với mép răng cưa nhỏ không đều (cộng nhiễu có seed vào toạ độ điểm), làm 1 lần trong setup.
  - Bóng giấy: bản sao path dịch xuống 5px màu nâu `rgba(60,40,20,.25)` đặt dưới mảnh (thêm 1 bản dịch 8px alpha 0,1 cho mềm); không dùng `feGaussianBlur`.
- Nền vở: `repeating-linear-gradient` cho dòng kẻ + 1 đường lề đỏ + các tròn lỗ bấm; phủ cùng canvas thớ giấy (tĩnh).
- Băng keo washi: rect bán trong suốt với mép răng cưa nhỏ 2 đầu (path zigzag).
- Con dấu: vẽ 1 lần trong setup lên canvas (chữ đỏ + viền đôi, đốm thiếu mực xoá bằng `destination-out` với chấm sinh từ seed) + 10–15 chấm tròn đỏ ngẫu nhiên có seed quanh dấu; mỗi khung chỉ scale/rung canvas đó.
- Chữ viết tay + tick + mũi tên: path SVG lộ dần bằng `stroke-dashoffset` (chữ tay có thể dùng clip-path chạy ngang).
- Nhân vật: SVG nhiều mảnh giấy (mỗi mảnh một màu phẳng + thớ giấy pattern tĩnh + bóng bản sao), rig đơn giản cho đầu/mắt.

## 9. Âm thanh (đề xuất)
Có lời đọc giọng nữ trẻ, thân thiện, nhịp vừa. Nhạc nền acoustic/ukulele nhẹ. Tiếng giấy sột soạt khi phần tử vào; tích tắc đồng hồ ở 1,5s; "thịch" con dấu ở 3,0s; tiếng bút viết khi chữ tay chạy; "tick" khi đánh dấu; "ghim" bấm ở 6,5s.

## 10. Khi nội dung dài hơn 8 giây
Giữ nền vở, băng tiêu đề, nhân vật ở vùng dưới suốt video. Mỗi ý (nguyên nhân 1, nguyên nhân 2, mẹo 1, mẹo 2) là 1 nhịp 3–5s thay nội dung tại vùng thông điệp: dấu đỏ cho "sự thật", thẻ tick cho "mẹo". Đạo cụ ý (đồng hồ, bong bóng) có thể đổi theo ý. Nhân vật đổi tư thế/biểu cảm khi sang phần mẹo (tươi hơn). CTA dải vàng chỉ ở cuối.

## 11. Đừng làm
- Đừng dùng vector phẳng sạch không thớ giấy, không bóng: mất chất giấy cắt.
- Đừng dùng font sans hiện đại cho tiêu đề; serif đậm + viết tay.
- Đừng cho nền trắng tinh; phải giấy vở kem có dòng kẻ, lề đỏ.
- Đừng để vùng thông điệp chồng 2 thẻ cùng lúc; mỗi lúc 1 thông điệp.
- Đừng thêm màu neon; giữ xanh than, đỏ cam, vàng mù tạt, xanh ngọc, hồng phấn.

## 12. Tự kiểm
- Khung 0s có băng tiêu đề dán băng keo và nhân vật đang bật lên không?
- Nền có dòng kẻ, lề đỏ, lỗ bấm không?
- Mọi mảnh có thớ giấy, mép xơ và bóng đổ mềm không?
- Ở ~3s có con dấu đỏ nghiêng với mực văng không?
- Có thẻ mẹo với dấu tick đỏ vẽ tay và nhãn mẹo không?
- Khung kết có dải vàng CTA với đinh ghim đỏ không?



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


