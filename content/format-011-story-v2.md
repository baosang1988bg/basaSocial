# Format `011-story-v2` — BASA3D Storytelling 48s (Issue & Blueprint)

**Trạng thái:** Đã duyệt bởi chủ shop (10/12/2026)  
**Cảnh tham khảo chuẩn (Golden Reference):** `clips/261210080308-011-1913/scene/index.html` (`videos/BASA3D-07-v2-tang-vo-hay-infill-48s.mp4`)  
**Dùng cho:** Các tập mẹo in 3D phá ngộ nhận, giải thích nguyên lý kỹ thuật hoặc xử lý lỗi phổ biến (ưu tiên tối đa **lượt xem hết** và **lượt Lưu / Save** trên TikTok & Facebook Reels).

---

## 1. Kiến trúc Kịch bản 8 Hồi (`48 giây` · 12–13 câu thoại)

| Hồi | Mốc thời gian | Vai trò giữ chân | Yêu cầu hình ảnh & âm thanh |
|---|---|---|---|
| **1. Hook Issue thực tế** | `0,0 – 3,5s` | Chặn cú lướt bằng **lỗi thật xảy ra ngay 00:01** + câu hỏi đối lập A hay B. | Banner cam hiện sẵn từ `t = 0,0s` (làm thumbnail). Vật thật bị gãy/bong/hỏng ngay `0,9s` kèm SFX va chạm mạnh (`punch`/`thud`/`error`). |
| **2. Phản xạ sai & Cái giá** | `3,5 – 9,4s` | Gọi tên cách sửa bản năng ai cũng từng làm và lượng hóa cái giá phải trả. | Minh họa trực quan (kéo slider, xếp chồng cuộn nhựa, lỗi nặng thêm) + Badge dữ liệu trắng nổi ở đỉnh khung. |
| **3. Cơ chế "TẠI SAO?" (Blueprint)** | `9,4 – 17,5s` | **Pattern Interrupt** phá nhịp: giải thích nguyên lý vật lý/nhiệt/cơ khí trong 8s. | **Chuyển toàn khung 1080×1920 sang nền Blueprint xanh (`#10356B → #1D55A3`)** có lưới mảnh + sơ đồ chuyển động thật + nhãn vàng cam nổi bật. |
| **4. Ẩn dụ đời thực** | `17,5 – 21,9s` | Kéo kiến thức kỹ thuật về hình ảnh đời thường để người xem "À há!" ngay lập tức. | Quay về nền vở giấy cắt dán sáng. So sánh trực quan 2 thẻ: Đúng (xanh ngọc `✓`) vs Sai (đỏ `✕`). |
| **5. Giải pháp + Bambu Studio UI** | `21,9 – 30,0s` | Chỉ đúng nút bấm & thông số thực tế trên Bambu Studio (100% có nguồn Wiki). | Chia 2 cột Hero: Trái = kết quả/ảnh thật; Phải = **Thẻ Bambu Studio UI 1:1** có con trỏ chuột click + vòng ripple xanh lá `#00AE42` + giá trị bật cam `#E86A17`. |
| **6. Ngoại lệ "Nhưng khoan!"** | `30,0 – 38,2s` | Tạo cú lật thông minh ở 2/3 clip để có chiều sâu chuyên môn, tránh cực đoan 1 chiều. | Nêu trường hợp ngoại lệ / bẫy cần tránh + kèm **Ảnh thật Polaroid** từ `content/assets/3d-photos/` + thao tác bổ sung trên Bambu Studio. |
| **7. Bảng tổng kết 3 dòng** | `38,2 – 44,7s` | **Cheat-sheet dễ chụp màn hình / kích nút Save.** | Bảng Navy đậm 3 hàng sáng dần theo nhịp đọc (`scale 1,03×` + viền vàng `#FFB830`) + **ghim giấy Bookmark** nhỏ gọn ở góc trên-phải. |
| **8. Outro gọn + Sunburst** | `44,7 – 48,0s` | Chào kết nhận diện thương hiệu nhanh gọn (~3,3s, không kéo dài gây rớt retention). | Dải vàng `"Lưu lại cho mẻ in tới!"` + `"theo dõi BASA3D nhé!"` + BASA Mascot phóng to (`1,06×`) nháy mắt ôm bảng `BASA — 3D —` trên nền vòng tia nắng xoay nhẹ. |

---

## 2. Quy chuẩn Hình ảnh & Bố cục Bắt buộc

1. **Không dùng que chỉ / sợi dây dài vắt ngang màn hình:** Dẫn mắt tự nhiên bằng hiệu ứng highlight/bump trực tiếp trên vật thể, con trỏ chuột click trên UI và ghim Bookmark ở góc bảng tổng kết.
2. **Safe Zone 4 cạnh chuẩn TikTok/Reels (không bị che nút phải & không trống đáy):**
   - `tiktok`: `translate(68, 118) scale(0.81)` (mặc định — Top trống `193 px`, Right trống `176–183 px` né sạch cột Tim/Comment/Save, Bottom trống `415 px` vừa khít caption, Left trống `107 px`).
   - `reels` / `universal`: `translate(76, 138) scale(0.79)`.
   - `shorts`: `translate(60, 148) scale(0.77)` (né cột phải `192 px` của YouTube Shorts).
3. **BASA Mascot Lơ Lửng — Không Bàn Gỗ (`mDesk` đã bỏ):**
   - Đứng cân đối ngay dưới thanh phụ đề (`subBar` ở `y = 1138..1246`), phóng lớn `0,94×` (`mY = +295`, đáy `y ≈ 1505 px` trên màn hình — hết trống đáy mà không đè caption; outro `1,12×`) với **bóng đổ bầu dục động** (`mShadow` tự co giãn theo độ cao nhảy).
   - **Bộ 8 biểu cảm giàu cảm xúc khớp kịch bản:**
     - `mSurprised` (Hốt hoảng `!!` + 2 vây giơ lên + giọt mồ hôi)
     - `mThinking` (Nghi hoặc 1 mày cau 1 mày nhướng + `?`)
     - `mDizzy` (Ngao ngán `> <` + má đỏ + lắc đầu)
     - `mGenius` (Giáo sư đeo **kính tròn vàng + bóng đèn sáng** khi giảng Blueprint)
     - `mWorking` (Quyết tâm tập trung + tia cam khi chỉnh Bambu Studio)
     - `mHappy` (Cười híp `^ ^` + nhảy nảy + vỗ vây)
     - `mExcited` (Mắt lấp lánh ngôi sao vàng ở bảng tổng kết)
     - `mWink` + `mSign` + `mSunburst` (Outro nháy mắt ôm bảng `BASA 3D`)
   - **Squash & Stretch + Beat Jump:** Bật nhảy đàn hồi đúng các mốc va chạm/chuyển ý (`beats`) và nhún nhẹ theo nhịp câu thoại.
4. **Phụ đề đồng bộ (`subBar`):** Đặt cố định tại `y = 1138..1246`, nền Navy mờ `rgba(26,35,66,.94)`, chữ `Be Vietnam Pro` 900 `41px`, tô màu nhấn theo ý (`#FFFFFF`, `#FFB830`, `#FFE082`, `#86EFAC`, `#FF9E96`).
5. **Kiểm soát chất lượng & chống tràn chữ bắt buộc:**
   - Mọi ký tự biểu tượng (`✓`, `✕`, `→`, sao, bookmark) phải **vẽ vector `<path>`**, tuyệt đối không dùng ký tự thiếu glyph.
   - **Chống tràn chữ tự động (`fitTextToMax` + `fitAllBoxesInSvg`):** Mọi `<text>` nằm trong hộp/pill/card/bảng đều phải được đo chiều rộng thực tế qua `getComputedTextLength()` sau `document.fonts.ready`; nếu vượt chiều rộng hộp thì tự hạ nhẹ cỡ chữ (vẫn giữ tối thiểu `28px` để đạt `fontcheck.mjs`) và ép `textLength` + `lengthAdjust="spacingAndGlyphs"` khi cần. Mọi phụ đề `subBar` tối đa `810 px`, mọi pill đầu khung có chiều rộng an toàn trong Safe Zone `x = 55..920`.
   - `fontcheck.mjs` bắt buộc đạt **`FONT OK` (0 lỗi)**, mọi chữ `≥ 28px`, và đo kiểm bounding box bằng trình duyệt thật cho ra **0 lỗi tràn khung**.
   - Âm thanh: **không nhạc nền (`music: "none"`)**, giọng đọc **VieNeu (`Hải Đăng` / `Trúc Ly`)** chuẩn phiên âm `voice-lexicon.json`, **0 cảnh báo chồng câu**, loudness **`-14 LUFS`**, kèm 25–32 điểm SFX khớp từng hành động.
