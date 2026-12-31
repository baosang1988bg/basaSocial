# Bộ Prompt Nghiên Cứu & Huấn Luyện Giọng AI Độc Quyền Cho BaSaTTS (BASA3D)

Tài liệu này chứa **bộ prompt hoàn chỉnh** để bạn mở trực tiếp cùng trợ lý AI trong thư mục mã nguồn **BaSaTTS** trên PC (có GPU) nhằm:
1. Nâng **chất lượng âm thanh / EQ / vocoder** để giọng đọc thoát hẳn tiếng "trong hộp", rõ chữ trên loa điện thoại (TikTok / Reels / Shorts).
2. Tích hợp **từ điển phát âm chuẩn ngành in 3D** (đồng bộ với [voice-lexicon.json](file:///Users/sangpls/Documents/AI00/BaSaSocial/content/voice-lexicon.json), ví dụ `PETG` → `pét gi`, `Seam` → `xim`).
3. **Fine-tune / LoRA** một giọng đọc thương hiệu riêng cho **BASA3D** (vui tươi, nhanh gọn kiểu TikTok 9:16, không bị vấp khi trộn từ tiếng Việt + thuật ngữ in 3D tiếng Anh).

---

## 1. Prompt chính — Copy nguyên khối này dán vào agent trong repo BaSaTTS

```markdown
Bạn là Kỹ sư TTS & Audio DSP. Nhiệm vụ của bạn là khảo sát toàn bộ codebase **BaSaTTS** trong workspace này và lập kế hoạch + triển khai nâng cấp toàn diện 3 trụ cột để tạo giọng đọc độc quyền cho kênh video ngắn **BASA3D (bán đồ & chia sẻ mẹo in 3D trên TikTok 9:16)**.

### Ngữ cảnh kết nối hiện tại với BaSaSocial
- BaSaSocial gọi BaSaTTS qua HTTP API tại `http://localhost:7860` (hoặc Cloudflare Tunnel):
  - `POST /tts` với JSON `{ "text": "...", "voice": "<tên giọng>", "speed": 1.02 }` → trả về audio WAV.
- Trong BaSaSocial đã có bước tiền xử lý từ điển `content/voice-lexicon.json` (ví dụ `PETG` → `pét gi`, `PLA` → `pê lờ a`, `Scarf Seam` → `xì cáp xim`), nhưng mình muốn **chính BaSaTTS cũng tự thông minh hơn ở tầng model, G2P và hậu kỳ EQ**.

---

### Yêu cầu nghiên cứu & thực hiện theo 4 bước

#### Bước 1: Khảo sát kiến trúc lõi của BaSaTTS
Hãy đọc mã nguồn và báo cáo ngắn gọn:
1. BaSaTTS đang dùng backbone TTS nào (VieNeu-TTS / Qwen / NeuCodec / F5-TTS / XTTS-v2 / CosyVoice / Fish Speech)? Sample rate đầu ra là bao nhiêu (24 kHz hay 48 kHz)?
2. Cơ chế **G2P / Phonemizer** hiện tại xử lý tiếng Việt + từ tiếng Anh / chữ viết tắt (`PETG`, `PLA-CF`, `Bambu Studio`, `0,04 mm`, `%`) ra sao? Chỗ nào đang đọc đánh vần máy móc (`bê e tê gờ`)?
3. BaSaTTS hiện có hỗ trợ **Zero-shot reference cloning**, **LoRA / Full fine-tuning**, và **Emotion cues** (kiểu `[cười]`, `[thở dài]`, nhấn trọng âm, ngắt hơi theo dấu phẩy) không?
4. Trong API `POST /tts`, luồng âm thanh trước khi trả WAV có đang chạy qua bộ lọc khử nhiễu, EQ hay loudness chưa?

#### Bước 2: Xây bộ Tiền Xử Lý & Từ Điển Thuật Ngữ (G2P / Text Normalizer) ngay trong BaSaTTS
- Thiết kế module `text_normalizer` (đọc từ file JSON cấu hình ngoài để dễ sửa) chạy trước khi G2P:
  - Bảo vệ nguyên vẹn các thẻ cảm xúc `[...]` (nếu model hỗ trợ).
  - Xử lý chính xác số thập phân tiếng Việt (`0,04 mm`, `0,15 mm` → không đọc nhầm thành `không phẩy bốn`), nhiệt độ (`190–230°C`), phần trăm (`15%`), tỷ lệ (`1/2`), kí hiệu model (`H2.0`, `P1S`, `A1 mini`).
  - Hỗ trợ nạp bộ từ điển phát âm kiểu **Việt hoá tự nhiên** (như `PETG → pét gi`, `Scarf Seam → xì cáp xim`, `Infill → in phiu`) hoặc **IPA/Phoneme song ngữ** nếu backbone G2P của BaSaTTS cho phép ghép âm Anh–Việt mượt mà.

#### Bước 3: Thiết kế quy trình Fine-tune / LoRA giọng thương hiệu BASA3D (trên GPU PC)
Dựa trên đúng kiến trúc BaSaTTS đang chạy:
1. **Yêu cầu phần cứng & môi trường**: GPU cần bao nhiêu VRAM (8GB / 12GB / 24GB), batch size, precision (`bf16`/`fp16`), thời gian train ước tính.
2. **Tiêu chuẩn dữ liệu thu âm (30–60 phút giọng thật)**:
   - Chuẩn phòng thu tại nhà: mic condenser/dynamic cách 15–20 cm, có pop filter, 48 kHz mono WAV, noise floor < `-55 dBFS`, không reverb phòng.
   - Viết cho mình **kịch bản thu âm chuẩn hoá** chia làm 2 phần: (a) 70% câu tiếng Việt tự nhiên đủ 6 thanh điệu + ngắt nhịp hook TikTok năng lượng cao; (b) 30% câu kỹ thuật in 3D trộn thuật ngữ (`PETG`, `PLA`, `TPU`, `ABS`, `ASA`, `PEI`, `AMS`, `Bambu Studio`, `Seam`, `Infill`, `Support`, `Nozzle`, `0,08 mm`...).
   - Script tự động cắt câu dài 3–10 giây bằng **Silero VAD**, chuẩn hoá độ lớn, chạy **Whisper** auto-transcribe + kiểm tra đối chiếu transcript để loại bỏ câu lệch âm.
3. **Hyperparameters Fine-tune đề xuất**:
   - Learning rate, số epoch/steps, tỷ lệ LoRA rank (`r`, `alpha`), chiến lược giữ nguyên năng lực tiếng Việt gốc mà không bị "méo giọng" hay quá khớp (overfitting), giữ lại speaker preset gốc và xuất thêm checkpoint giọng `BASA3D`.
4. **Chống lỗi hay gặp khi train TTS tiếng Việt**:
   - Đọc nuốt âm cuối, sai dấu hỏi/ngã, luyến âm cụt khi câu ngắn < 2 giây (thêm padding dấu chấm / hơi thở tự nhiên), hoặc bị rè ở tần số cao (high-frequency artifacts của neural vocoder).

#### Bước 4: Nâng cấp tầng Audio DSP / Post-EQ trong `POST /tts` + Bộ Test Tự Động
1. Đề xuất & viết hàm hậu kỳ DSP (FFmpeg / `pedalboard` / `scipy`) tuỳ chọn theo preset (`tiktok-bright` cho giọng nữ, `studio-warm` cho giọng nam):
   - High-pass `85–100 Hz` bỏ ù nền & tiếng bật hơi `p/b`.
   - Parametric cut **`-2.5 dB` tại `300–350 Hz` (`Q = 1.5`)** để triệt tiêu tiếng "bí / trong hộp" đặc trưng của vocoder AI.
   - Presence boost **`+2.2..+2.6 dB` tại `3.0–3.4 kHz`** để phụ âm tiếng Việt sắc nét trên loa iPhone.
   - De-esser / làm mềm vùng `6.5–7 kHz` (`-2.0 dB`) tránh chói âm *s/x/ch*.
   - Air shelf **`+1.8..+2.2 dB` tại `10.5–11 kHz`** giúp giọng thoáng như thu micro phòng thu.
   - Compressor nhẹ + True Peak Limiter (`-1.2 dBTP`) + trim im lặng đầu/cuối tự nhiên (`30 ms` pad).
2. Viết script **Golden Benchmark (`benchmark_tts.py`)**:
   - Tự tổng hợp **15 câu test thực tế của BASA3D** (có `PETG`, `PLA-CF`, `0,04 mm`, `XY Hole`, `Scarf Seam`, `[cười]`), chạy qua Whisper STT + đo SNR/LUFS/clipping để chấm điểm khách quan giữa **trước và sau khi train/EQ**.

Hãy bắt đầu bằng **Bước 1 (khảo sát repo)** rồi chốt lộ trình trước khi sửa code nhé.
```

---

## 2. Bộ 15 Câu Golden Test dùng để kiểm tra giọng BaSaTTS (trước & sau train)

Sau khi bạn chỉnh EQ hoặc train xong checkpoint mới trên BaSaTTS, hãy cho máy đọc đúng 15 câu này để nghe thử độ tự nhiên và độ chuẩn thuật ngữ:

1. `Chọn PLA, PETG hay TPU khi in đồ dùng hằng ngày?` *(kỳ vọng `PETG` đọc **"pét gi"**, `PLA` **"pê lờ a"**, `TPU` **"tê pê u"**)*
2. `Nhựa PETG dai, chịu nhiệt 68 đến 71 độ xê và ít giòn hơn PLA.`
3. `In PLA-CF hay Glow bắt buộc phải dùng đầu phun 0,4 mm thép tôi.`
4. `Muốn giấu vệt sẹo dọc, hãy bật Scarf Seam dạng Contour trong Bambu Studio.`
5. `Giữ Seam Gap ở mức 15% cỡ đầu phun để mép lớp mịn và kín hơn.`
6. `Lỗ vít lắp bị chật? Chỉnh ngay XY Hole Compensation lên +0,15 mm.`
7. `Rửa tấm PEI nhám bằng nước ấm và nước rửa chén, tuyệt đối không lau Acetone!`
8. `Chọn đúng mặt bàn PEI nhám để máy tự bù chiều cao lớp đầu 0,04 mm.`
9. `Đừng kéo Infill lên 80%, chỉ cần tăng thành vỏ từ 2 lên 4 lớp với kiểu Gyroid.`
10. `In nhiều màu bằng AMS bị tốn nhựa? Thử hạ hệ số Flush về 0,8 và xả vào lõi Infill.`
11. `Tắc đầu phun nhẹ thì nung 220 độ, tắc sâu có cặn cháy hãy kéo lạnh ở 70 đến 100 độ.`
12. `Tháo hotend bằng lục giác H2.0 nhưng nhớ tắt nguồn, rút điện trước khi làm nhé!`
13. `Đồ PLA để trong ô tô đỗ nắng trên 60 độ sẽ cong oằn ngay, hãy chuyển sang PETG hoặc ASA.`
14. `Gửi file STL hoặc 3MF kèm kích thước và màu sắc cho BASA IN3D để đặt in quà tặng riêng.`
15. `[cười] Chúc các bạn in thành công! Xem thêm nhiều mẹo hay tại BASA3D nhé!`

---

## 3. Checklist nhanh khi tự thu âm bộ mẫu train giọng (nếu làm giọng riêng)

- **Thiết bị & phòng**: Chọn góc phòng nhiều rèm/nệm (giảm dội âm), thu bằng micro rời hoặc tai nghe dây loại tốt ở định dạng **WAV 48 kHz · 16/24-bit · Mono** (tránh thu qua Bluetooth vì bị bóp băng thông micro 16 kHz, giọng train ra sẽ bị bí và méo âm *s/ch*).
- **Giữ đều năng lượng**: Giữ cùng 1 khoảng cách micro (khoảng 1 gang tay ~15–18 cm), nói nhịp nhanh vừa phải của video TikTok 25 giây — **đừng đọc đều đều kiểu đọc báo**, hãy nhấn nhẹ vào các từ khóa như *"mẹo một"*, *"tuyệt đối không"*, *"nhớ lưu lại"*.
- **Độ dài lý tưởng**:
  - Nếu dùng **Zero-shot clone** (như trong [voice-clone.mjs](file:///Users/sangpls/Documents/AI00/BaSaSocial/lumreels/engine/audio/voice-clone.mjs)): Chỉ cần **1 đoạn 10–12 giây** sạch nhất, không khoảng lặng dài, và tự gõ đúng `refText` từng dấu phẩy/chấm.
  - Nếu **Fine-tune / LoRA** trên BaSaTTS: Thu **30–45 phút** (~300–500 câu, mỗi câu 4–8 giây), trong đó có khoảng **80–100 câu đọc xen kẽ trực tiếp các từ tiếng Anh/thuật ngữ in 3D theo đúng khẩu âm bạn muốn**.
