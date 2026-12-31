# Thư mục dự án Video Thật Tự Quay (`BASA3D real-video`)

Mỗi tập video quay thật nằm trong 1 thư mục con theo cấu trúc:
```text
projects/basa3d-real/
└── real-01-ren-oc-chat/
    ├── reel.json          # Cấu hình 7 nhịp, thoại, tọa độ zoom/highlight (được git theo dõi)
    └── raw/               # Thả clip quay điện thoại & quay màn hình vào đây (bị .gitignore)
        ├── 01_fail.mp4
        ├── 02_slicer.mp4
        └── 03_pass.mp4
```

## Chạy dựng sau khi thả clip thật vào `raw/`
```bash
# 1. Kiểm tra Safe Zone + căn khung highlight cam bằng lưới 8 khung hình
node scripts/build-real-reel.mjs projects/basa3d-real/real-01-ren-oc-chat/reel.json --format tiktok --safe-guide --preview

# 2. Xuất bản phát hành chính thức (TikTok hoặc cả 4 kênh)
node scripts/build-real-reel.mjs projects/basa3d-real/real-01-ren-oc-chat/reel.json --format tiktok --preview
node scripts/build-real-reel.mjs projects/basa3d-real/real-01-ren-oc-chat/reel.json --all-formats --preview
```
