# Template Dựng Tự Động Video Thật + Split-Screen Bambu Studio (`BASA3D Real-Reel`)

Bộ template này chuyển thẳng 3 clip quay tay bằng điện thoại + 1 clip quay màn hình Bambu Studio thành video ngắn **9:16 (1080×1920, 30fps, H.264 + AAC -14 LUFS)** chuẩn Safe Zone đa nền tảng (TikTok VN, Facebook Reels, YouTube Shorts, Instagram Reels).

## 1. Cấu trúc thư mục 1 tập video
```text
projects/real-01-ren-oc/
├── reel.json          # Copy từ reel.sample.json rồi sửa chữ & mốc giây
└── raw/
    ├── 01_fail.mp4    # Quay tay thao tác bản lỗi (nhựa màu nóng: hồng/đỏ/cam)
    ├── 02_slicer.mp4  # Quay màn hình Bambu Studio 16:9 (hoặc ảnh PNG nét)
    ├── 03_pass.mp4    # Quay tay bản đã sửa mượt mà (nhựa màu mát: xanh lá/xanh dương)
    └── 04_compare.mp4 # (Tùy chọn) Quay 2 tay cầm 2 bản song song; nếu bỏ trống dùng compare-split tự ghép!
```

## 2. Lệnh chạy nhanh

### Khởi tạo & chạy thử bằng clip giả lập (kiểm tra Safe Zone)
```bash
node scripts/build-real-reel.mjs --init-demo
node scripts/build-real-reel.mjs templates/basa3d-real-reel/demo/reel.json --format tiktok --voice none --safe-guide --preview
```

### Render bản thật (có giọng đọc VieNeu/Edge-TTS + tiếng ASMR thật)
```bash
# Ưu tiên TikTok VN
node scripts/build-real-reel.mjs path/to/reel.json --format tiktok --preview

# Xuất 1 file duy nhất đăng cả 4 kênh (TikTok + FB Reels + IG Reels + YT Shorts)
node scripts/build-real-reel.mjs path/to/reel.json --format universal --preview

# Hoặc xuất đồng thời 4 bản riêng tối ưu từng nền tảng
node scripts/build-real-reel.mjs path/to/reel.json --all-formats
```

### Dùng giọng thu thật của chủ shop thay vì TTS
Đặt trong `reel.json`:
```json
"audio": {
  "voiceMode": "file",
  "voiceFile": "raw/voiceover.m4a",
  "keepClipAudio": true,
  "clipAudioGain": 0.45,
  "loudnorm": true
}
```

## 3. Tinh chỉnh khung Zoom Bambu Studio (`zoomCrop` & `highlightBox`)
- `zoomCrop`: tọa độ chuẩn hóa `0..1` trên màn hình quay Bambu Studio 16:9. Mặc định `{ "x": 0.0, "y": 0.18, "w": 0.285, "h": 0.72 }` cắt đúng thanh cài đặt bên trái (`Process > Global > Quality/Strength/Support`).
- `highlightBox`: khung viền cam `#E86A17` nhấn mạnh đúng dòng thông số đang chỉnh bên trong thẻ Zoom (`rx, ry, rw, rh` từ `0..1`).
- Thêm cờ `--safe-guide --preview` để xuất lưới 8 khung hình kèm vùng đỏ báo UI nền tảng, đảm bảo 0 chữ bị đè trước khi xuất bản thật.
