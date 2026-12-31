# Chuẩn Safe Zone & Format Video Ngắn Đa Nền Tảng (1080×1920 · 9:16)

Cập nhật: 09/12/2026  
Ưu tiên giai đoạn hiện tại của **BASA3D**: **TikTok VN (#1)** → đăng chéo **Facebook Reels**, **YouTube Shorts**, **Instagram Reels**.

---

## 1. Bảng so sánh Safe Zone chuẩn (Khung 1080 × 1920 px)

| Nền tảng | Vùng che Trên (Top) | Vùng che Dưới (Bottom) | Vùng che Phải (Right) | Vùng che Trái (Left) | Vùng An Toàn Cốt Lõi (`x`, `y`) | Ghi chú UI cần tránh |
|---|---|---|---|---|---|---|
| **TikTok (Organic — Ưu tiên #1)** | **195 px** *(150–210 px)* | **420 px** *(320 px organic / ~420 px khi caption dài hoặc gắn giỏ hàng TikTok Shop)* | **175 px** *(120–180 px từ `y ≈ 820` trở xuống)* | **60 px** | `x: 60 → 905` (`845 px`)<br>`y: 195 → 1500` (`1305 px`) | Thanh *Đang follow / Dành cho bạn*, cột icon Avatar/Tim/Bình luận/Lưu/Chia sẻ/Đĩa nhạc bên phải, tên kênh + caption + thanh nhạc + giỏ hàng ở đáy. |
| **Facebook Reels (Meta)** | **269 px** (~14%) | **560–672 px** (~30–35%) | **150 px** | **65 px** | `x: 65 → 930` (`865 px`)<br>`y: 269 → 1360` (`1091 px`) | Nút Like/Comment/Share/More dọc bên phải; tên Fanpage, caption và nút CTA/Shop chiếm lớn ở đáy. |
| **Instagram Reels (Meta)** | **269 px** (~14%) | **560–672 px** (~30–35%) | **150 px** | **65 px** | `x: 65 → 930` (`865 px`)<br>`y: 269 → 1360` (`1091 px`) | Cùng hệ lưới Meta với Facebook Reels; tránh đặt chữ ở 1/3 dưới màn hình. |
| **YouTube Shorts** | **288 px** (~15%) | **560–672 px** (~30–35%) | **192 px** (~18%, rộng nhất) | **48 px** | `x: 48 → 888` (`840 px`)<br>`y: 288 → 1360` (`1072 px`) | Cột nút Like/Dislike/Comment/Share/Remix bên phải rộng nhất (192 px); góc dưới-trái có tên kênh + nút Subscribe + tiêu đề. |
| **Universal (1 file đăng cả 4 kênh)** | **240–270 px** | **480–560 px** | **180–192 px** | **60 px** | `x: 60 → 888` (`828 px`)<br>`y: 240 → 1380` (`1140 px`) | Dùng khi muốn 1 file MP4 duy nhất không bị che bất kỳ chữ hay thông số nào trên cả 4 nền tảng. |

---

## 2. Quy chuẩn bố cục BASA3D Mẫu `011` (Căn giữa đối xứng `cx = 540` · Ưu tiên TikTok + Đa Nền Tảng)

Toàn bộ nội dung trong `<g id="safeStage">` được thu phóng đồng nhất và **căn giữa tuyệt đối theo trục dọc (`tx = round(540 * (1 - sc))`, tâm `cx = 540 px`)** nên mọi mũi tên nối (`ar1`, `ar2`), tiêu đề, con dấu, thẻ MẸO, cụm Bambu Studio, BASA Mascot và bàn đều giữ đúng liên kết và đối xứng trên màn hình điện thoại:

| Preset (`?safe=...`) | Transform `<g id="safeStage">` | Vùng nội dung (`x`, `y`) | Lề trống thực tế (Top / Right / Bottom) | Mục đích |
|---|---|---|---|---|
| **`tiktok`** *(mặc định #1)* | `translate(119, 136) scale(0.78)` | `x: 119 → 961` (cụm chính `150 → 913`)<br>`y: 223 → 1458` | Top `223 px` · Right `167 px` · Bottom `462 px` | Ưu tiên đăng TikTok VN (sạch thanh *Xem trước / Đang follow*, cột icon phải và caption/giỏ hàng dưới). |
| **`reels`** | `translate(130, 176) scale(0.76)` | `y: 260 → 1465` | Top `260 px` · Right `175 px` · Bottom `455 px` | Facebook Reels & Instagram Reels (Meta). |
| **`shorts`** | `translate(140, 196) scale(0.74)` | `y: 278 → 1450` | Top `278 px` · Right `192 px` · Bottom `470 px` | YouTube Shorts (tránh cột nút phải 192 px). |
| **`universal`** | `translate(135, 178) scale(0.75)` | `y: 262 → 1450` | Top `262 px` · Right `182 px` · Bottom `470 px` | 1 file duy nhất đăng chéo cả 4 nền tảng. |
| **`full`** | `translate(0, 0) scale(1)` | Toàn khung `1080×1920` | Gốc chưa thu phóng | Bản gốc full-bleed (nếu cần). |

> **Lệnh xuất hàng loạt theo nền tảng:**  
> `node scripts/render-social.mjs --format tiktok|reels|shorts|universal --quality looks --all`  
> File xuất tự động lưu tại `videos/<format>/<slug>-<format>.mp4` và đồng bộ về `lumreels/jobs/<id>/out.mp4`.

---

## 3. Quy chuẩn Format xuất bản theo từng nền tảng (Social Formats)

| Nền tảng | Tỉ lệ & Codec | Thời lượng tối ưu | Tiêu đề / Caption & Hashtag | Lưu ý riêng khi đăng |
|---|---|---|---|---|
| **TikTok VN** *(Ưu tiên #1)* | `1080×1920` (9:16), H.264, 30 fps, AAC 192k, Loudness `-14 LUFS` | **20–30s** *(chuẩn BASA3D: 25s)* | Hook 1–2 dòng ngắn (< 150 ký tự hiển thị trước *Xem thêm*), 3–5 hashtag (`#in3d #basa3d #3dprinting #meoin3d #bambulab`). | Để trống `y > 1500` nếu gắn link sản phẩm TikTok Shop (giỏ hàng màu cam). Có thể tắt nhạc lofi trong studio để ghép nhạc trend TikTok ở mức 5–8%. |
| **Facebook Reels** | `1080×1920` (9:16), H.264, 30 fps, AAC 192k | **20–30s** | Caption dạng 3 gạch đầu dòng ngắn gọn + CTA nhắn tin / bình luận; 3–5 hashtag. | Bật đăng chéo kèm bình luận ghim chứa link nguồn Bambu Lab Wiki / link đặt in BASA IN3D. |
| **YouTube Shorts** | `1080×1920` (9:16), H.264, 30 fps, AAC 192k | **20–30s** | **Tiêu đề < 60 ký tự** chứa từ khóa tìm kiếm (*"Lỗ vít in 3D bị chật? Chỉnh XY Hole trong Bambu Studio"*), mô tả ngắn + `#Shorts #in3d #basa3d`. | Giữ chữ & thông số ở `x ≤ 888` để tránh cột nút phải 192 px của Shorts. |
| **Instagram Reels** | `1080×1920` (9:16), H.264, 30 fps, AAC 192k | **20–30s** | Caption thoáng dòng, mở bằng câu hỏi thực tế, 3–5 hashtag cuối bài. | Ảnh bìa (Cover) trên lưới trang cá nhân bị cắt vuông **1:1 (1080×1080)** ở giữa khung (`y = 420..1500`) — toàn bộ Thẻ MẸO + Cụm Bambu Studio + BASA Mascot đã nằm gọn trong khung giữa! |
