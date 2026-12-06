---
name: theme
description: "Thiết kế và tích hợp chủ đề giao diện mới cho Quay Tên, chẳng hạn chủ đề theo mùa, sự kiện, thương hiệu hoặc chế độ sáng/tối."
---

# Tạo chủ đề giao diện

## Chọn phương án trước khi sửa mã

Xem giao diện Mặc định và Tết để biết vòng quay, danh sách tên và nút Quay cần nổi bật thế nào. Dựa vào yêu cầu của người dùng, xác định một chi tiết gợi chủ đề rồi chọn nền, bảng màu, cỡ chữ và hiệu ứng hỗ trợ chi tiết đó.

- **Nền.** Dùng nền trơn hoặc chuyển sắc nhẹ khi vòng quay cần thu hút sự chú ý. Nếu ảnh phù hợp với chủ đề, đặt chi tiết chính ra ngoài vùng chữ, thử vùng cắt trên màn hình hẹp và đặt màu nền dự phòng.
- **Màu.** Chọn màu theo cặp chữ và bề mặt. Dùng các biến sẵn có như `--page`, `--card`, `--field`, `--text`, `--muted` và `--accent` để giữ quan hệ nhất quán giữa các thành phần. Kiểm tra cả chữ trên nút màu nhấn.
- **Chữ.** Lấy cỡ chữ hiện tại làm mốc rồi phân cấp tiêu đề, nhãn và chú thích bằng cỡ chữ, độ đậm và chiều cao dòng. Dùng phông hỗ trợ tiếng Việt và thử tên dài có dấu trên màn hình hẹp.
- **Hiệu ứng.** Chọn chuyển động phù hợp với chủ đề và đủ nhẹ để đọc tên khi đang quay. Xét `prefers-reduced-motion` khi chọn cường độ hoặc phương án tĩnh, theo yêu cầu của người dùng.

## Kiểm tra độ dễ đọc

Dùng WCAG AA làm mốc. Nhắm **4,5:1** cho chữ thông thường, **3:1** cho chữ lớn (từ 24 CSS px, hoặc khoảng 18,7 CSS px khi in đậm) và **3:1** với màu liền kề cho chi tiết đồ họa cần thiết để nhận biết điều khiển và trạng thái.

Kiểm tra màu hiển thị sau khi phối các lớp ảnh, chuyển sắc hoặc hiệu ứng. Đo vùng có tương phản thấp nhất dưới chữ ở mỗi bố cục đáng kể. Ví dụ, nếu chữ sáng đi qua mảng sáng của ảnh, dùng lớp phủ tối hoặc đặt chữ trên bề mặt đặc rồi đo lại. Kiểm tra chú thích, chữ trong hộp kết quả, trạng thái được chọn và dấu lấy nét khi dùng bàn phím.

## Tích hợp vào Quay Tên

- Thêm lựa chọn có tên tiếng Việt vào `#theme-select` trong `index.html`. Dùng cùng mã chủ đề cho tùy chọn, `data-theme` và đối tượng `themes` trong `app.js`. Khoanh vùng CSS theo chủ đề mới như trong `tet.css` hoặc `seasonal.css`.
- Cập nhật cả xử lý đổi chủ đề và khôi phục trong `readState()`. Dùng Mặc định làm phương án dự phòng cho mã chủ đề không còn hợp lệ. Tiếp tục đọc danh sách, lịch sử và cài đặt đã lưu qua `quay-ten.v1`.
- Kiểm tra màu tên trên từng ô của vòng quay. Nhãn được vẽ bằng canvas trong `drawLabels()`, nơi cỡ chữ và phông được đặt riêng.
- Khởi động hiệu ứng tự chạy khi chủ đề có hiệu lực và hủy vòng lặp hoặc bộ hẹn giờ khi rời chủ đề. Lớp trang trí phủ lên nội dung cần cho phép bấm xuyên qua bằng `pointer-events: none` và dùng `aria-hidden="true"` khi lớp đó chỉ mang tính trang trí.

## Xác minh trên trình duyệt

Thử chọn chủ đề mới, tải lại trang, rồi chuyển sang chủ đề khác. Kiểm tra trên màn hình rộng và hẹp với tên dài có dấu. Dùng phím Tab và nút Quay hoặc Space để thử khả năng thao tác, kiểm tra hộp kết quả và xác nhận hiệu ứng dừng khi đổi chủ đề. Chạy kiểm tra cú pháp theo `AGENTS.md` khi sửa JavaScript.
