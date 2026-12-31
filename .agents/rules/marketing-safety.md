# Marketing Agent Safety & Approval Rules (BaSaSocial)

Áp dụng cho mọi tác vụ marketing sử dụng bộ skill trong `.agents/skills/` cùng các MCP server bên ngoài (**Postiz**, **Markifact**, **Meta Ads / Google Ads**).

## 1. Ngữ cảnh thương hiệu bắt buộc
- Trước khi lập kế hoạch marketing, viết caption, viết ad copy, hay audit chiến dịch cho dự án này, luôn đọc `.agents/product-marketing.md` và đối chiếu danh sách kênh tại `channels/registry.json`.
- Không tự ý bịa số liệu kỹ thuật, giá bán, hoặc chương trình khuyến mãi nếu không có trong nguồn đã xác nhận hoặc yêu cầu trực tiếp từ người dùng.

## 2. An toàn khi đăng bài mạng xã hội (Postiz MCP)
- **Mặc định chỉ tạo Draft (Bản nháp):** Khi sử dụng Postiz MCP để đẩy nội dung mới, ưu tiên tạo trạng thái `draft` hoặc hiển thị đầy đủ bản xem trước (kênh đăng, thời gian dự kiến, file media, caption, hashtag) để người dùng duyệt.
- **Không tự publish công khai:** Chỉ gọi thao tác đăng ngay (`publish now`) hoặc chốt lịch công khai (`schedule`) khi người dùng đã xác nhận rõ ràng trong phiên làm việc hiện tại.
- Không tự ý xóa bài đã đăng trên các kênh mạng xã hội nếu chưa có yêu cầu tường minh.

## 3. An toàn khi thao tác Quảng cáo (Markifact / Meta / Google Ads MCP)
- **Mặc định Read-Only:** Agent được chủ động đọc báo cáo, kiểm tra hiệu suất, phân tích CPA/ROAS, phát hiện *creative fatigue* và đề xuất chỉnh sửa.
- **Cổng duyệt tay bắt buộc (Human-in-the-Loop):** Tuyệt đối KHÔNG tự động thực hiện các thao tác ghi sau khi chưa có xác nhận rõ ràng từ người dùng:
  - Tăng/giảm ngân sách hoặc đổi giá thầu (bid).
  - Bật (activate), tạm dừng (pause) hoặc xóa campaign / ad set / ad.
  - Xuất bản quảng cáo mới ở trạng thái đang chạy (chỉ được tạo nháp/PAUSED nếu cần chuẩn bị).
  - Thay đổi cấu hình Pixel, Conversions API hoặc chuyển đổi tracking.
- Trước khi xin xác nhận thao tác ghi, luôn trình bày bảng tóm tắt ngắn gồm: **Tài khoản / ID chiến dịch**, **Hành động**, **Giá trị cũ → Giá trị mới**, và **Tác động chi phí dự kiến**.

## 4. Bảo mật thông tin xác thực (Secrets)
- Không ghi API key, Access Token (`META_ACCESS_TOKEN`, `POSTIZ_API_KEY`...) vào các file theo dõi bởi Git (`.mcp.json`, `.agents/`, `content/`).
- Chỉ lưu thông tin cấu hình cục bộ tại `~/.gemini/config/mcp_config.json` hoặc file `.env` (đã nằm trong `.gitignore`).
