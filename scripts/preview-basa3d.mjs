#!/usr/bin/env node
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const VIDEOS_DIR = path.join(ROOT, 'videos');
const HTML_PATH = path.join(ROOT, 'web', 'basa3d-preview.html');
const STATE_PATH = path.join(VIDEOS_DIR, '.basa3d-preview-state.json');

const portArgIdx = process.argv.indexOf('--port');
const PORT = Number(
  (portArgIdx !== -1 && process.argv[portArgIdx + 1]) ||
    process.env.PORT ||
    4321
);

const CLIPS = [
  // === 11 clips: 011-story-v2 (48s) ===
  {
    id: '07-v2',
    ep: '07-v2',
    group: 'v2',
    duration: '48s',
    voice: 'Hải Đăng',
    title: 'Tăng Infill hay Tăng Vỏ cho bản in cứng?',
    file: 'BASA3D-07-v2-tang-vo-hay-infill-48s.mp4',
    golden: true,
    defaultApproved: true,
    superseded: false,
    caption: `Đồ in 3D cứ gãy là bạn kéo Infill lên 100%? Khoan đã — tốn gần 3× nhựa mà chỗ chịu uốn vẫn dễ gãy 👇
📌 Lưu ngay công thức chỉnh trong Bambu Studio:
• Chịu uốn / móc treo / giá đỡ → tăng Wall loops lên 3–4 lớp
• Chịu kẹp nén / bắt vít trực tiếp → tăng % Infill + Gyroid (bền đều mọi hướng, không va đầu phun)
• In đặc 100% → hiếm khi cần!
#in3d #basa3d #meoin3d #bambustudio #3dprinting`,
  },
  {
    id: '02-v2',
    ep: '02-v2',
    group: 'v2',
    duration: '48s',
    voice: 'Trúc Ly',
    title: 'Bản in cong góc (Warping)',
    file: 'BASA3D-02-v2-chong-cong-venh-warping-48s.mp4',
    golden: false,
    defaultApproved: false,
    superseded: false,
    caption: `Bản in 3D bị cong vểnh góc bật khỏi bàn? Đừng kéo nhiệt bàn PLA lên 80°C kẻo đáy chảy bè chân voi mà góc vẫn bung 👇
📌 Lưu ngay 3 bước chống Warping trong Bambu Studio:
1️⃣ Tắt quạt làm mát 3 lớp đầu (No cooling: 3 layers) để lớp trên không co rút quá gấp
2️⃣ Giữ nhiệt bàn PEI nhám chuẩn 55–65°C cho PLA
3️⃣ Bật Outer Brim ôm chặt góc nhọn & nhớ chắn gió lùa máy lạnh (in ABS/ASA nhớ đóng kín cửa)!
#in3d #basa3d #warping #meoin3d #bambustudio`,
  },
  {
    id: '03-v2',
    ep: '03-v2',
    group: 'v2',
    duration: '48s',
    voice: 'Hải Đăng',
    title: 'Bản in kéo sợi tơ nhện (Stringing)',
    file: 'BASA3D-03-v2-nhua-am-keo-soi-stringing-48s.mp4',
    golden: false,
    defaultApproved: false,
    superseded: false,
    caption: `Bản in 3D xong phủ đầy mạng nhện tơ nhựa? Khoan hãy kéo Retraction quá dài kẻo hút khí gây tắc đầu phun 👇
📌 Thủ phạm số 1 là nhựa bị ẩm (hạt nước sôi ở 210°C đẩy nhựa rỉ ra thành tơ):
1️⃣ Sấy khô nhựa trước khi in (PLA: 50–55°C trong 8 giờ, PETG: 65°C / 8 giờ)
2️⃣ Bảo quản cuộn đã mở trong hộp kín hút ẩm dưới 20%
3️⃣ Khô rồi vẫn còn ít tơ nhẹ → hạ nhiệt đầu phun 5–10°C & bật Wipe while retracting!
#in3d #basa3d #stringing #saynhua #meoin3d`,
  },
  {
    id: '04-v2',
    ep: '04-v2',
    group: 'v2',
    duration: '48s',
    voice: 'Hải Đăng',
    title: 'Lớp đầu không bám bàn in PEI',
    file: 'BASA3D-04-v2-lop-dau-khong-bam-pei-48s.mp4',
    golden: false,
    defaultApproved: false,
    superseded: false,
    caption: `Lớp đầu cứ bung mì tôm khỏi bàn PEI? Đừng chỉ xịt cồn lau qua loa — cồn chỉ dàn mỏng dầu tay ra khắp rãnh nhám thôi 👇
📌 Cách xử lý chuẩn Bambu Lab Wiki:
1️⃣ Rửa tấm PEI bằng nước ấm + nước rửa chén thường (tránh loại có lotion dưỡng da)
2️⃣ Test nước: nước trải màng đều là sạch, còn đọng giọt là còn dầu tay
3️⃣ Chọn đúng Textured PEI Plate trong slicer (máy tự bù -0,04 mm) & tuyệt đối cấm Acetone!
#in3d #basa3d #meoin3d #pei #bambulab`,
  },
  {
    id: '13-v2',
    ep: '13-v2',
    group: 'v2',
    duration: '48s',
    voice: 'Trúc Ly',
    title: 'Lỗ vít in 3D lắp bị chật (XY Hole)',
    file: 'BASA3D-13-v2-lo-vit-chat-xy-hole-48s.mp4',
    golden: false,
    defaultApproved: false,
    superseded: false,
    caption: `In lỗ ốc vít 3D ra mà dí mãi không lọt? Đừng vội lấy giũa mài tay hay mở file CAD sửa từng lỗ 👇
📌 Lưu ngay quy tắc bù kích thước trong Bambu Studio (Quality → Precision):
1️⃣ Lỗ ốc/chốt lắp bị chật → chỉnh X-Y hole compensation (chỉ nới riêng lỗ bên trong)
2️⃣ Viền ngoài/nắp hộp bị chật → chỉnh X-Y contour compensation
3️⃣ Đo thước kẹp rồi nhập đúng 1/2 độ lệch (vì nới mỗi mép X thì đường kính tăng gấp đôi 2X) & lưu Preset dùng lại!
#in3d #basa3d #xyhole #meoin3d #bambustudio`,
  },
  {
    id: '15-v2',
    ep: '15-v2',
    group: 'v2',
    duration: '48s',
    voice: 'Hải Đăng',
    title: 'Mặt trụ nổi vệt sẹo dọc (Z-Seam & Scarf Seam)',
    file: 'BASA3D-15-v2-giau-seo-scarf-seam-48s.mp4',
    golden: false,
    defaultApproved: false,
    superseded: false,
    caption: `Bình trụ in 3D nổi nguyên một đường sẹo dọc mặt trước? Đừng vội bấm Seam position: Random kẻo nổi mụn rỗ khắp thân 👇
📌 Chỉnh 3 chỗ này trong Bambu Studio (Quality → Seam) là bề mặt mịn ngay:
1️⃣ Mẫu trụ tròn / bình hoa → bật Scarf joint seam: Contour (Start height: 10%) để vát xéo mối nối phẳng lì
2️⃣ Mẫu hộp có góc sắc → đổi Seam position: Back hoặc tô Seam Painting giấu vào góc khuất
3️⃣ Bỏ Random và giữ Seam gap mặc định 15% để mép nối không đùn cộm!
#in3d #basa3d #scarfseam #zseam #meoin3d`,
  },
  {
    id: '17-v2',
    ep: '17-v2',
    group: 'v2',
    duration: '48s',
    voice: 'Hải Đăng',
    title: 'Hướng đặt mẫu in 3D (Layer Orientation)',
    file: 'BASA3D-17-v2-huong-dat-mau-layer-48s.mp4',
    golden: false,
    defaultApproved: false,
    superseded: false,
    caption: `Chốt gài hay móc treo in 3D vừa bấm nhẹ đã gãy tách đôi? Đừng vội tăng Infill — kiểm tra lại hướng đặt mẫu ngay 👇
📌 Đồ in 3D giống hệt thớ gỗ: sợi nhựa chạy dọc (XY) cực khỏe, còn mối dán giữa các lớp (Z) là điểm yếu nhất!
1️⃣ Bấm phím F (Lay on Face) đặt mẫu nằm ngang theo chiều chịu uốn — bền hơn hẳn mà không tốn thêm gam nhựa nào
2️⃣ Nếu đặt ngang tốn quá nhiều support → xoay nghiêng 45° để cân bằng giữa độ bền và mặt đẹp!
#in3d #basa3d #meoin3d #bambustudio #3dprinting`,
  },
  {
    id: '18-v2',
    ep: '18-v2',
    group: 'v2',
    duration: '48s',
    voice: 'Trúc Ly',
    title: 'Góc nhô Overhang & Cầu ngang Bridging bị chảy xệ',
    file: 'BASA3D-18-v2-goc-nho-overhang-bridge-48s.mp4',
    golden: false,
    defaultApproved: false,
    superseded: false,
    caption: `In gầm cầu ngang hay góc nhô bị võng xệ lởm chởm? Đừng tăng tốc độ qua cho nhanh kẻo càng rũ hơn 👇
📌 Lưu ngay 3 chỉnh chuẩn Bambu Lab Wiki:
1️⃣ Giữ Wall order: Inner/Outer (tường trong in trước làm điểm tựa cho tường ngoài bám vào)
2️⃣ Bật Slow down for overhangs + giữ quạt làm mát 100% để sợi nhựa đông cứng tức thì
3️⃣ Góc nhô gắt trên 50° → hạ chiều cao lớp 0,16 mm hoặc bật Tree Support đỡ gầm!
#in3d #basa3d #overhang #meoin3d #bambustudio`,
  },
  {
    id: '19-v2',
    ep: '19-v2',
    group: 'v2',
    duration: '48s',
    voice: 'Hải Đăng',
    title: 'Mặt trên bị rỗ lỗ lộ lưới Infill (Pillowing)',
    file: 'BASA3D-19-v2-mat-tren-ro-lo-pillowing-48s.mp4',
    golden: false,
    defaultApproved: false,
    superseded: false,
    caption: `Mặt trên bản in 3D bị thủng lỗ rỗ (Pillowing) lộ cả ô lưới bên dưới? Đừng kéo Infill lên 60% vừa tốn nhựa vừa in siêu lâu 👇
📌 Sửa gọn trong Bambu Studio (Strength):
1️⃣ Tăng Top shell layers lên 4–5 lớp (độ dày đỉnh tối thiểu 0,8–1,0 mm)
2️⃣ Giữ Infill nhẹ 15–20% kiểu Gyroid để đỡ đều mặt trên
3️⃣ Muốn láng mịn như nhựa ép khuôn → bật thêm Ironing (Top surfaces) sau khi đã đủ lớp đỉnh!
#in3d #basa3d #pillowing #ironing #meoin3d`,
  },
  {
    id: '20-v2',
    ep: '20-v2',
    group: 'v2',
    duration: '48s',
    voice: 'Trúc Ly',
    title: 'Mặt ngoài gợn sóng mờ (Ghosting / Ringing)',
    file: 'BASA3D-20-v2-gon-song-ghosting-ringing-48s.mp4',
    golden: false,
    defaultApproved: false,
    superseded: false,
    caption: `Cạnh chữ nổi hay góc vuông bản in hiện hàng loạt vân gợn sóng mờ (Ringing/Ghosting)? Đừng đổ lỗi nhựa hay hạ lớp 0,08 mm cho lâu 👇
📌 Triệt sạch sóng rung theo chuẩn Bambu Lab Wiki:
1️⃣ Đặt máy trên bàn thật vững + kiểm tra căng dây đai XY
2️⃣ Chạy lại Vibration Calibration (Input Shaper) sau mỗi lần di chuyển máy
3️⃣ Chỉ hạ riêng Outer wall speed (60–100 mm/s), giữ lõi Infill tốc độ cao để mặt bóng đẹp mà không tăng nhiều giờ in!
#in3d #basa3d #ringing #ghosting #bambulab`,
  },
  {
    id: '21-v2',
    ep: '21-v2',
    group: 'v2',
    duration: '48s',
    voice: 'Hải Đăng',
    title: 'Bản in cao mảnh bị đầu phun quẹt đổ (Z-hop)',
    file: 'BASA3D-21-v2-mau-cao-bi-quet-do-zhop-48s.mp4',
    golden: false,
    defaultApproved: false,
    superseded: false,
    caption: `In mẫu cao mảnh tới 80% thì bị đầu phun quẹt đổ mất sạch 3 tiếng in? Bôi thêm keo dán bàn vẫn đổ nếu không chặn va từ trên đỉnh 👇
📌 Lưu ngay combo chống đổ cho mẫu cao mảnh:
1️⃣ Đổi Infill từ Grid sang Gyroid (hết gờ chồng cạ đầu phun) + bật Z-hop 0,4 mm nhấc mũi né đỉnh
2️⃣ Thêm Outer Brim 5–8 mm bám chắc lên tấm PEI sạch
3️⃣ Dùng máy bàn trượt (Bambu A1 / A1 mini) nhớ xoay chiều dài đế song song trục Y để chống rung lật!
#in3d #basa3d #zhop #bambulab #meoin3d`,
  },

  // === 10 unique 25s TikTok clips (no v2 yet) ===
  {
    id: '01-tk',
    ep: '01',
    group: 'tiktok',
    duration: '25s',
    voice: 'Hải Đăng',
    title: 'Đầu in 3D chảy nhựa sao? + mở nắp khi in PLA',
    file: 'tiktok/BASA3D-01-dau-in-3D-tiktok.mp4',
    golden: false,
    defaultApproved: true,
    superseded: false,
    caption: `Sợi nhựa đi qua 4 "trạm" trước khi thành món đồ in 3D 🔥
Mẹo: in PLA trên máy kín (P1S, X1C…) thì mở nắp hoặc cửa. PLA mềm từ khoảng 45°C, buồng in nóng quá dễ làm tắc đầu in!
#in3d #basa3d #3dprinting #meoin3d #bambulab`,
  },
  {
    id: '05-tk',
    ep: '05',
    group: 'tiktok',
    duration: '25s',
    voice: 'Trúc Ly',
    title: 'Chọn nhựa PLA, PETG hay TPU?',
    file: 'tiktok/BASA3D-05-chon-pla-petg-tpu-tiktok.mp4',
    golden: false,
    defaultApproved: false,
    superseded: false,
    caption: `Mới chơi in 3D hay muốn đặt in mà phân vân PLA, PETG, TPU? Lưu ngay bảng chọn nhanh 👇
• PLA: dễ in, đẹp → đồ trưng bày trong nhà (mềm 54–57°C)
• PETG: dai, chịu nhiệt ~68–71°C → đồ dùng hằng ngày
• TPU: dẻo chống sốc (nhớ sấy 70°C / 8 giờ trước khi in, đừng sấy chung PLA!)
#in3d #basa3d #pla #petg #tpu #meoin3d`,
  },
  {
    id: '06-tk',
    ep: '06',
    group: 'tiktok',
    duration: '25s',
    voice: 'Hải Đăng',
    title: 'Tắc đầu phun: xử lý thế nào?',
    file: 'tiktok/BASA3D-06-tac-dau-phun-tiktok.mp4',
    golden: false,
    defaultApproved: false,
    superseded: false,
    caption: `Đầu phun tắc đột ngột đừng vội tháo tung máy! Thử theo 2 bước chuẩn hãng trước 👇
1️⃣ Tắc nhẹ: nung ~220°C (PLA) rồi dùng kim thông đầu phun
2️⃣ Tắc sâu / cặn cháy: làm Cold Pull (kéo lạnh ~70–100°C) để kéo sạch cặn ra ngoài
⚠️ Nhớ tắt nguồn rút điện trước khi tháo dây hay cụm đùn bằng lục giác H2.0 / H1.5!
#in3d #basa3d #meoin3d #tacdauphun #bambulab`,
  },
  {
    id: '08-tk',
    ep: '08',
    group: 'tiktok',
    duration: '25s',
    voice: 'Hải Đăng',
    title: 'Gỡ support sạch đẹp không sẹo',
    file: 'tiktok/BASA3D-08-go-support-sach-tiktok.mp4',
    golden: false,
    defaultApproved: false,
    superseded: false,
    caption: `Gỡ support cứ dính chặt, để lại sẹo lởm chởm? Chỉnh nhẹ 3 chỗ này là tách cực đã 👇
1️⃣ Dùng Tree (auto) cho mẫu nhiều góc nhô
2️⃣ Tăng Top Z distance lên ~0,24–0,25 mm + 2–3 lớp Top interface
3️⃣ Đợi bản in nguội hẳn rồi mới bẻ support!
#in3d #basa3d #support #meoin3d #3dprinting`,
  },
  {
    id: '09-tk',
    ep: '09',
    group: 'tiktok',
    duration: '25s',
    voice: 'Trúc Ly',
    title: 'Vì sao 1 món đồ in 3D mất tới vài tiếng?',
    file: 'tiktok/BASA3D-09-sao-in-3d-lau-tiktok.mp4',
    golden: false,
    defaultApproved: false,
    superseded: false,
    caption: `Nhiều bạn đặt in hay bất ngờ: sao 1 bức tượng nhỏ xíu mà in mất 4–5 tiếng? ⏳
Vì máy đắp từng lớp siêu mỏng từ 0,08 mm đến 0,28 mm (đầu phun 0,4 mm) — lớp càng mỏng càng mịn nhưng số lớp tăng gấp đôi, gấp ba!
#in3d #basa3d #basain3d #3dprinting #kienthucin3d`,
  },
  {
    id: '10-tk',
    ep: '10',
    group: 'tiktok',
    duration: '25s',
    voice: 'Hải Đăng',
    title: 'Đừng để đồ in 3D PLA trong ô tô nắng!',
    file: 'tiktok/BASA3D-10-pla-trong-oto-nang-tiktok.mp4',
    golden: false,
    defaultApproved: false,
    superseded: false,
    caption: `Đừng để đồ in 3D bằng nhựa PLA trong ô tô đỗ trời nắng nhé! ☀️
PLA bắt đầu biến dạng từ ~54°C và mềm ở 57–60°C. Nếu làm phụ kiện xe hơi hoặc để ngoài trời, hãy chọn PETG (68–71°C) hoặc ABS/ASA cho bền!
Nhắn BASA3D nếu cần tư vấn chọn đúng nhựa cho món đồ của bạn nhé 👇
#in3d #basa3d #basain3d #pla #petg #oto`,
  },
  {
    id: '11-tk',
    ep: '11',
    group: 'tiktok',
    duration: '25s',
    voice: 'Trúc Ly',
    title: 'Sơn đồ in 3D hết vân lớp sao?',
    file: 'tiktok/BASA3D-11-son-do-in-3d-tiktok.mp4',
    golden: false,
    defaultApproved: false,
    superseded: false,
    caption: `Muốn mô hình in 3D hết vân lớp, sơn lên mượt như hàng sưu tầm? Nhớ đúng 3 bước:
1️⃣ Chà nhám ướt (từ thô tới mịn, có nước để nhựa PLA không bị nóng chảy)
2️⃣ Xịt sơn lót lấp khe (Filler Primer)
3️⃣ Sơn màu Acrylic + xịt lớp phủ bảo vệ bóng hoặc mờ
#in3d #basa3d #basain3d #sondoin3d #diy`,
  },
  {
    id: '12-tk',
    ep: '12',
    group: 'tiktok',
    duration: '25s',
    voice: 'Hải Đăng',
    title: 'Đặt in 3D làm quà tặng cần chuẩn bị gì?',
    file: 'tiktok/BASA3D-12-dat-in-qua-tang-tiktok.mp4',
    golden: false,
    defaultApproved: false,
    superseded: false,
    caption: `Muốn đặt in 3D làm quà tặng hay phụ kiện theo ý riêng mà chưa biết bắt đầu từ đâu? Chỉ cần gửi cho BASA IN3D 3 thông tin:
1️⃣ File STL/3MF (hoặc link/ảnh mẫu bạn thích)
2️⃣ Kích thước & mục đích sử dụng để shop chọn đúng nhựa
3️⃣ Màu sắc & ngày cần nhận
Nhắn tin cho BASA3D để được tư vấn miễn phí nhé! 🎁
#in3d #basa3d #basain3d #quatangin3d #datin3d`,
  },
  {
    id: '14-tk',
    ep: '14',
    group: 'tiktok',
    duration: '25s',
    voice: 'Hải Đăng',
    title: 'In nhiều màu AMS tốn nhựa thừa (Poop)?',
    file: 'tiktok/BASA3D-14-giam-rac-nhua-ams-tiktok.mp4',
    golden: false,
    defaultApproved: false,
    superseded: false,
    caption: `In nhiều màu bằng AMS mà đống nhựa xả (poop) còn nặng hơn cả mẫu? Lưu ngay 3 mẹo từ Bambu Lab Wiki 👇
1️⃣ Hạ Flushing Volumes Multiplier từ 1,00 xuống 0,8–0,9 (giảm 10–20% nhựa xả, nhớ in thử kẻo lem màu)
2️⃣ Bật Flush into objects' infill hoặc Flush into object (tránh vỏ mỏng / màu sáng kẻo lộ màu, giữ Prime Tower)
3️⃣ Xoay vùng đổi màu xuống thấp (giảm tới ~40% nhựa tháp mồi) hoặc in gộp nhiều bản trên 1 bàn!
#in3d #basa3d #bambulab #ams #meoin3d`,
  },
  {
    id: '16-tk',
    ep: '16',
    group: 'tiktok',
    duration: '25s',
    voice: 'Hải Đăng',
    title: 'Chọn đầu phun 0,2 · 0,4 hay 0,6 mm & thép tôi?',
    file: 'tiktok/BASA3D-16-chon-co-dau-phun-thep-toi-tiktok.mp4',
    golden: false,
    defaultApproved: false,
    superseded: false,
    caption: `Dùng nhựa sợi Carbon (PLA-CF, PETG-CF) hay nhựa phát quang Glow mà lắp nhầm đầu phun là mòn & tắc ngay ⚠️
• 0,2 mm (thép thường): siêu chi tiết cho PLA/ABS — KHÔNG in nhựa CF, gỗ, Glow
• 0,4 mm Thép tôi (Hardened Steel): lựa chọn chuẩn cho PLA-CF, PETG-CF, PLA Glow (210–240°C)
• 0,6 mm Thép tôi: khuyên dùng cho nhựa kỹ thuật PA-CF, PET-CF để giảm tối đa nguy cơ tắc!
#in3d #basa3d #bambulab #nozzle #meoin3d`,
  },

  // === 6 superseded 25s TikTok clips (already have v2 48s) ===
  {
    id: '02-tk',
    ep: '02',
    group: 'tiktok',
    duration: '25s',
    voice: 'Hải Đăng',
    title: 'Bản in bị cong góc (bản cũ 25s · đã có 02-v2)',
    file: 'tiktok/BASA3D-02-chong-cong-venh-tiktok.mp4',
    golden: false,
    defaultApproved: true,
    superseded: true,
    caption: `Góc bản in cứ cong lên? Lưu lại 3 mẹo này 👇
1️⃣ Lau sạch bàn in trước mỗi lần in
2️⃣ Tắt quạt làm mát ở 3 lớp đầu
3️⃣ PLA trên tấm PEI nhám: bàn 55–65°C
Bonus: phòng lạnh dưới 20°C thì tăng nhiệt bàn khoảng 10°C
#in3d #basa3d #3dprinting #congvenh #bambulab`,
  },
  {
    id: '03-tk',
    ep: '03',
    group: 'tiktok',
    duration: '25s',
    voice: 'Trúc Ly',
    title: 'Vì sao nhựa bị kéo sợi (bản cũ 25s · đã có 03-v2)',
    file: 'tiktok/BASA3D-03-nhua-am-keo-soi-tiktok.mp4',
    golden: false,
    defaultApproved: true,
    superseded: true,
    caption: `Nhựa in 3D "uống nước" nhanh hơn bạn nghĩ 💧 Phòng ẩm ~55% là chỉ vài giờ đã ngấm.
Dấu hiệu: kéo sợi, bọt khí, mặt sần. Cách xử lý: sấy rồi cất hộp kín có gói hút ẩm.
#in3d #basa3d #filament #3dprinting #meoin3d`,
  },
  {
    id: '04-tk',
    ep: '04',
    group: 'tiktok',
    duration: '25s',
    voice: 'Hải Đăng',
    title: 'Lớp đầu không bám bàn in (bản cũ 25s · đã có 04-v2)',
    file: 'tiktok/BASA3D-04-lop-dau-khong-bam-tiktok.mp4',
    golden: false,
    defaultApproved: false,
    superseded: true,
    caption: `In lớp đầu cứ tuột khỏi bàn? Đừng chỉ xịt cồn lên tấm PEI nhám 👇
1️⃣ Rửa bằng nước ấm + nước rửa chén thường (không lotion)
2️⃣ Test nước: trải màng đều là sạch, còn đọng giọt là còn dầu tay
3️⃣ Chọn đúng Textured PEI trong slicer (máy tự bù 0,04 mm) & tuyệt đối không dùng Acetone!
#in3d #basa3d #3dprinting #meoin3d #bambulab`,
  },
  {
    id: '07-tk',
    ep: '07',
    group: 'tiktok',
    duration: '25s',
    voice: 'Trúc Ly',
    title: 'Tăng vỏ hay tăng Infill (bản cũ 25s · đã có 07-v2)',
    file: 'tiktok/BASA3D-07-tang-vo-hay-infill-tiktok.mp4',
    golden: false,
    defaultApproved: false,
    superseded: true,
    caption: `Muốn đồ in 3D cứng cáp mà vẫn tiết kiệm nhựa & thời gian? Đừng chỉ kéo % Infill!
✅ Tăng vỏ (Wall loops) từ 2 lên 3–4 lớp chịu lực tốt hơn hẳn
✅ Đổi Infill từ Grid sang Gyroid để đầu phun không bị va gờ chồng nhau ở tốc độ cao
#in3d #basa3d #infill #gyroid #meoin3d`,
  },
  {
    id: '13-tk',
    ep: '13',
    group: 'tiktok',
    duration: '25s',
    voice: 'Trúc Ly',
    title: 'Lỗ vít in 3D lắp bị chật (bản cũ 25s · đã có 13-v2)',
    file: 'tiktok/BASA3D-13-bu-kich-thuoc-xy-tiktok.mp4',
    golden: false,
    defaultApproved: false,
    superseded: true,
    caption: `In lỗ bắt ốc M3/M6 hay chốt lắp ghép cứ bị chật? Đừng vội mài tay hay sửa file 3D 👇
1️⃣ Vào Quality → Precision → chỉnh XY Hole Compensation (chỉ nới lỗ bên trong, giữ nguyên viền ngoài)
2️⃣ Chỉnh XY Contour Compensation nếu cần sửa kích thước viền ngoài
3️⃣ Đo thước kẹp rồi nhập đúng 1/2 độ lệch (vì đường kính tăng gấp đôi giá trị bù) và lưu preset dùng lại!
#in3d #basa3d #3dprinting #meoin3d #bambulab`,
  },
  {
    id: '15-tk',
    ep: '15',
    group: 'tiktok',
    duration: '25s',
    voice: 'Trúc Ly',
    title: 'Mặt trụ có vệt sẹo dọc (bản cũ 25s · đã có 15-v2)',
    file: 'tiktok/BASA3D-15-giau-seam-scarf-seam-tiktok.mp4',
    golden: false,
    defaultApproved: false,
    superseded: true,
    caption: `In hình trụ hay bình hoa cứ nổi một đường sẹo dọc mặt trước? Chỉnh ngay 3 chỗ này trong Bambu Studio 👇
1️⃣ Đổi Seam Position sang Back hoặc tự vẽ chỗ giấu bằng Seam Painting (tránh Random vì dễ nổi mụn chấm li ti)
2️⃣ Bật Scarf Joint Seam (Contour, start height 10%) để vát xéo đầu–cuối lớp giúp mặt cong phẳng mịn
3️⃣ Giữ Seam Gap mặc định 15% đường kính đầu phun để nhựa dư không đùn cộm mép!
#in3d #basa3d #scarfseam #meoin3d #bambulab`,
  },
];

function readState() {
  try {
    if (fs.existsSync(STATE_PATH)) {
      return JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'));
    }
  } catch {
    // ignore corrupted state file
  }
  return {};
}

function writeState(state) {
  fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2), 'utf8');
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function enrichClips() {
  return CLIPS.map((clip) => {
    const absPath = path.join(VIDEOS_DIR, clip.file);
    let exists = false;
    let sizeBytes = 0;
    try {
      const stat = fs.statSync(absPath);
      exists = stat.isFile();
      sizeBytes = stat.size;
    } catch {
      exists = false;
    }
    return {
      ...clip,
      exists,
      sizeBytes,
      sizeMB: exists ? Number((sizeBytes / (1024 * 1024)).toFixed(1)) : 0,
      videoUrl: `/media/${clip.file}`,
      relPath: `videos/${clip.file}`,
    };
  });
}

function serveMedia(req, res, relMediaPath) {
  const safePath = path.resolve(VIDEOS_DIR, relMediaPath);
  if (!safePath.startsWith(VIDEOS_DIR + path.sep)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  let stat;
  try {
    stat = fs.statSync(safePath);
    if (!stat.isFile()) throw new Error('Not a file');
  } catch {
    res.writeHead(404);
    res.end('Not Found');
    return;
  }

  const fileSize = stat.size;
  const range = req.headers.range;
  const ext = path.extname(safePath).toLowerCase();
  const contentType = ext === '.mp4' ? 'video/mp4' : 'application/octet-stream';

  if (range) {
    const match = /bytes=(\d*)-(\d*)/.exec(range);
    const start = match && match[1] ? parseInt(match[1], 10) : 0;
    const end = match && match[2] ? Math.min(parseInt(match[2], 10), fileSize - 1) : fileSize - 1;
    if (start >= fileSize || end >= fileSize || start > end) {
      res.writeHead(416, { 'Content-Range': `bytes */${fileSize}` });
      res.end();
      return;
    }
    const chunkSize = end - start + 1;
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunkSize,
      'Content-Type': contentType,
    });
    fs.createReadStream(safePath, { start, end }).pipe(res);
  } else {
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes',
    });
    fs.createReadStream(safePath).pipe(res);
  }
}

const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  const pathname = decodeURIComponent(urlObj.pathname);

  if (req.method === 'GET' && (pathname === '/' || pathname === '/index.html')) {
    try {
      const html = fs.readFileSync(HTML_PATH, 'utf8');
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(html);
    } catch (err) {
      res.writeHead(500);
      res.end(`Failed to load UI: ${err.message}`);
    }
    return;
  }

  if (req.method === 'GET' && pathname === '/api/clips') {
    sendJson(res, 200, { clips: enrichClips(), state: readState() });
    return;
  }

  if (req.method === 'POST' && pathname === '/api/state') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 512 * 1024) req.destroy();
    });
    req.on('end', () => {
      try {
        const parsed = JSON.parse(body || '{}');
        const current = readState();
        if (parsed.id) {
          current[parsed.id] = {
            ...(current[parsed.id] || {}),
            ...(parsed.patch || {}),
            updatedAt: new Date().toISOString(),
          };
          writeState(current);
          sendJson(res, 200, { ok: true, state: current });
        } else {
          sendJson(res, 400, { ok: false, error: 'Missing id' });
        }
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err.message });
      }
    });
    return;
  }

  if (req.method === 'GET' && pathname.startsWith('/media/')) {
    serveMedia(req, res, pathname.slice('/media/'.length));
    return;
  }

  res.writeHead(404);
  res.end('Not Found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`BASA3D Preview Gallery running at http://127.0.0.1:${PORT}`);
});
