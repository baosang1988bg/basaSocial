# Tech Dễ Hiểu (`tech-de-hieu`) — Global Brand: *Tech Made Simple*

- **Giai đoạn:** Active (ưu tiên chạy đều ngay — render trực tiếp trên Mac vì không cần giọng đọc)
- **Thị trường & Ngôn ngữ:** **100% English (Global US/UK)** — YouTube Shorts · TikTok · Instagram Reels · Facebook Reels
- **Phong cách:** **Faceless · No Voice (`voice: "none"`) · Dark-Mode Motion Graphics** — lấy cảm hứng từ bố cục code & bảng dữ liệu trực quan của `thachdv.it`, nhưng đơn giản hóa bằng **ví dụ đời thường** để người **non-tech** xem 20–22 giây là hiểu ngay bản chất.
- **Mẫu LumReels nền:** `009` (tùy biến scene HTML/CSS/SVG dark-mode visual explainer)
- **Thời lượng chuẩn:** 22 giây · Tỉ lệ 9:16 (1080×1920, 30fps) · Nhạc: `chill` + SFX UI (`click`, `pop`, `swoosh`, `typing`, `notification`, `success`)
- **Bio gợi ý (Global EN):** *"Tech explained without the jargon ⚡ Everyday analogies in 20 seconds · No voice needed — just watch."*
- **Hashtags chuẩn:** `#techmadesimple #howtechworks #codingforbeginners #explained #techtips #shorts #visuallearning`
- **Skill sản xuất chuẩn (đã lưu):** `.agents/skills/tech-faceless-video/SKILL.md` (và `.claude/skills/tech-faceless-video/SKILL.md`)
- **Cảnh mẫu chuẩn (Golden Master):** `clips/261210090122-009-282a/scene/index.html` + `clips/261210090122-009-282a/scene/audio.json`

---

## Hệ thống hình ảnh (Visual Blueprint — 4 tầng + Safe Zone Đa Nền Tảng)

Mọi tập đều giữ **1 ngôn ngữ thiết kế nhất quán** và bọc toàn bộ nội dung chính trong `<div id="safeStage">` theo bảng `SAFE_PRESETS` chuẩn của `content/social-safe-zones.md` (mặc định `data-safe-zone="universal"`: `translate(135px, 178px) scale(0.75)`, hỗ trợ chuyển nhanh qua `?safe=tiktok|reels|shorts|universal|full`):

1. **Nền & Thanh tiến độ (full-bleed ngoài `#safeStage`):**
   - Nền tối obsidian `#090C14` với lưới mảnh `rgba(148,163,184,0.055)` + glow `radial-gradient` dịu theo chủ đề.
   - Thanh progress mảnh (`8px`) chạy mượt dọc mép trên màn hình (`#F5B942 → #38BDF8 → #34D399`).
2. **Tầng 1 — Header (bên trong `#safeStage`, `y: 106..308px`):**
   - Tiêu đề 2 phần (`92px`): Từ khóa IT nổi bật bằng **vàng amber** (`API`, `Cookie`, `Cloud`, `HTTPS`...) + phần mở rộng trắng sáng (`Explained`).
   - Dòng phụ uppercase (`38px`) nêu ngay ví dụ đời thường (`COFFEE SHOP ANALOGY`).
3. **Tầng 2 — Visual Stage Card (`y: 330..988px`):**
   - Thẻ tối bo góc `#111728`, viền sáng tinh tế, badge trạng thái góc phải (`COFFEE SHOP`, `STEP 1/4`... `COMPLETE`).
   - Diễn hoạt trực quan bằng ẩn dụ đời sống (nhân vật/biểu tượng SVG sắc nét, mũi tên chuyển động, gói dữ liệu bay từ điểm A → B, dải chốt cuối nền tối đặc `#221B11`).
4. **Tầng 3 — Dòng dẫn giải 1 câu (`y: 1004..1128px`):**
   - **Thay thế hoàn toàn giọng đọc:** mỗi bước chỉ **1 câu cực ngắn (6–9 từ)** (`46px` + dòng phụ `38px`), đánh số vòng tròn màu (`1` cyan, `2` amber, `3` purple, `4` emerald).
5. **Tầng 4 — Mini Live Trace Card kiểu macOS (`y: 1144..1574px`) + CTA Pill (`y: 1598..1674px`):**
   - Cửa sổ terminal/request tối giản có 3 nút đèn giao thông (`● ● ●`) + nhãn `UNDER THE HOOD`, 4 dòng log `38px` (`JetBrains Mono`), tick xanh SVG `✓` khi hoàn tất.
   - Sau khi thu tỷ lệ `universal (0.75×)`, toàn bộ nội dung (gồm cả CTA pill) nằm trọn trong vùng an toàn `Top ≥ 257px · Right ≥ 171px (chữ ≥ 195px) · Bottom ≥ 485px` — không bị che trên YouTube Shorts, TikTok, IG Reels hay FB Reels, đồng thời cỡ chữ thực tế sau scale vẫn `≥ 28.5px` (`FONT OK`).

## Nguyên tắc viết nội dung cho Non-Tech
- **Không thuật ngữ chưa giải thích:** Nếu buộc dùng từ kỹ thuật (`Request`, `Server`, `Cache`), phải gắn cặp ngay với hình ảnh đời thường (`Your Order`, `Kitchen`, `Front Counter`).
- **Hook 0–2s đánh vào điều ai cũng dùng:** Bắt đầu bằng một câu khiến người xem tự hỏi *"Ừ nhỉ, sao nó làm được vậy?"*.
- **Chốt "Aha!" ở giây 19–22:** Tóm gọn 1 câu dễ nhớ + lời mời lưu lại (`Save this for later · Follow for more`).

---

## Kế hoạch 12 tập mở đầu (100% English · No Voice)

| Tập | Chủ đề | Ví dụ đời thường (Analogy) | Hook 0–2s | Câu chốt "Aha!" |
|---|---|---|---|---|
| **01** | **What is an API?** | Coffee Shop: Customer ↔ Waiter ↔ Kitchen | *"You use APIs 100 times a day. Here's how they work."* | *"An API is just the waiter between your app and the server."* |
| **02** | **What is a Cookie?** | Amusement Park Wristband (shows you already paid) | *"Why does every website ask for Cookies?"* | *"A cookie is a digital wristband so sites remember you."* |
| **03** | **Where is "The Cloud"?** | Renting a locker in a giant secure warehouse | *"The Cloud isn't in the sky. Here's where your photos go."* | *"The Cloud is just someone else's super-powered computer."* |
| **04** | **HTTP vs HTTPS** | Postcard (anyone can read) vs Locked Briefcase | *"That tiny padlock in your browser saves your bank account."* | *"HTTPS locks your data in a box only the site can open."* |
| **05** | **What is Cache?** | Keeping your favorite mug on your desk instead of the attic | *"Why do websites load faster the second time?"* | *"Cache keeps frequent stuff close so you don't wait twice."* |
| **06** | **What is a Database?** | Giant organized library vs messy pile of sticky notes | *"How does Instagram find your photo among billions?"* | *"A database is a super-indexed filing cabinet."* |
| **07** | **What is DNS?** | Phone Contacts (tap "Mom" instead of memorizing 10 digits) | *"You type google.com — computers don't read words."* | *"DNS is the internet's phonebook."* |
| **08** | **What is a VPN?** | Secret underground tunnel + disguise mask | *"What does a VPN actually hide when you tap Connect?"* | *"A VPN wraps your internet traffic in a private tunnel."* |
| **09** | **Frontend vs Backend** | Restaurant Dining Room vs Busy Kitchen Behind the Door | *"What you see on an app is only 20% of the work."* | *"Frontend is the dining room. Backend is the kitchen."* |
| **10** | **What is an IP Address?** | Your home street address for internet mail | *"How does Wi-Fi know which phone asked for this video?"* | *"Every device needs an IP address to receive its packages."* |
| **11** | **SQL Execution Order** | Coffee shop order list filtered to top 2 VIPs | *"You write SELECT first — databases run it 5th."* | *"Filter first, group next, pick results last."* |
| **12** | **How AI Chatbots Work** | Super-powered autocomplete predicting the next word | *"AI doesn't 'think' like a human. Watch what it actually does."* | *"It predicts the best next word — billions of times per second."* |
