# Mộc Lan Grand Hotel & Resort - Website Đặt Phòng Khách Sạn

Bài tập lớn môn Công nghệ phần mềm / Quản lý dự án phần mềm.

Ứng dụng web đặt phòng trực tuyến cho khách sạn Mộc Lan Grand Hotel & Resort (128 Trần Phú, Nha Trang), gồm phân hệ dành cho khách hàng (tìm phòng trống, lọc phòng, đặt phòng, áp mã giảm giá, theo dõi lịch sử, đánh giá) và phân hệ quản trị (thống kê doanh thu, quản lý phòng, đơn đặt phòng, khách hàng, mã giảm giá và đánh giá).

## Thành viên thực hiện

- Vũ Đình Tú
- Đỗ Nguyễn Gia Vũ
- Trần Văn Tuất

## Công nghệ sử dụng

- Frontend: React 18.3.1, React Router DOM 6.30.1, CSS thuần (responsive và hỗ trợ in xác nhận đặt phòng)
- Công cụ build/dev: Vite 6.0.5, `@vitejs/plugin-react` 4.3.4
- Giả lập backend REST API: `json-server` 0.17.4 (lưu dữ liệu trực tiếp trong `db.json`)

## Chức năng chính

**Phía khách hàng**
- Trang chủ: tìm phòng nhanh theo ngày nhận/trả, số lượng khách và hạng phòng; xem phòng nổi bật, tiện ích khách sạn, mã ưu đãi đang áp dụng và đánh giá khách hàng.
- Danh sách phòng (`/rooms`): tìm kiếm từ khóa, kiểm tra phòng trống theo ngày lưu trú, lọc theo hạng phòng, khoảng giá, sức chứa, tiện ích và sắp xếp kết quả.
- Chi tiết phòng (`/rooms/:id`): xem ảnh phóng to (lightbox), thông số, tiện ích, quy định nhận/trả phòng; chọn ngày kiểm tra trùng lịch, áp dụng mã giảm giá và gửi đánh giá (khi đã đăng nhập).
- Đặt phòng và xác nhận (`/checkout`, `/booking-success/:id`): hỗ trợ đặt phòng khi đã đăng nhập hoặc đặt với tư cách khách; chọn thanh toán tại quầy hoặc chuyển khoản ngân hàng; xem hóa đơn, tiến trình đơn và in phiếu xác nhận.
- Tài khoản (`/login`, `/register`, `/profile`): đăng ký, đăng nhập, xem lịch sử đặt phòng, hủy đơn ở trạng thái `Chờ xác nhận`, quản lý danh sách phòng yêu thích.

**Phía quản trị (`/admin`)**
- Tổng quan (`/admin`): thống kê tổng doanh thu, tổng đơn, phòng đang hoạt động/bảo trì, khách hàng; biểu đồ cột doanh thu 6 tháng gần nhất và tỷ trọng doanh thu theo hạng phòng.
- Quản lý phòng (`/admin/rooms`): thêm, sửa, đổi trạng thái `Hoạt động`/`Bảo trì`, xóa phòng (chặn xóa nếu đã có đơn đặt); chọn ảnh từ thư viện có sẵn hoặc tải ảnh từ máy tính.
- Quản lý đơn đặt phòng (`/admin/bookings`): lọc theo trạng thái đơn và thanh toán, tìm kiếm, cập nhật nhanh trạng thái đơn/thanh toán, hủy đơn kèm lý do và xem chi tiết đơn.
- Quản lý khách hàng (`/admin/customers`): xem số đơn, tổng chi tiêu, tìm kiếm, sắp xếp và khóa/mở khóa tài khoản.
- Quản lý mã giảm giá (`/admin/vouchers`): tạo, sửa, bật/tắt áp dụng, xóa mã (chặn xóa nếu mã đã có đơn dùng).
- Quản lý đánh giá (`/admin/reviews`): xem phân bố số sao, lọc theo sao, tìm kiếm và xóa đánh giá.

## Cấu trúc thư mục

```text
.
├── db.json                  # Dữ liệu mẫu (rooms, vouchers, users, bookings, reviews)
├── index.html
├── package.json
├── vite.config.js
├── public/
│   ├── favicon.svg
│   ├── fonts/               # Font cục bộ Be Vietnam Pro và Playfair Display
│   └── images/              # Ảnh banner và 30 ảnh phòng mẫu
└── src/
    ├── App.jsx              # Khai báo toàn bộ route client và admin
    ├── main.jsx             # Điểm khởi chạy ứng dụng và bọc Provider
    ├── components/          # Header, Footer, RoomCard, SearchBar, Modal, RouteGuards...
    ├── context/             # AuthContext (phiên đăng nhập), ToastContext (thông báo)
    ├── pages/               # Các trang phía khách hàng
    │   └── admin/           # Layout và 6 trang quản trị
    ├── services/
    │   └── api.js           # Các hàm gọi REST API tới json-server (cổng 3000)
    ├── styles/              # fonts.css, base.css, client.css, admin.css
    └── utils/               # Xử lý tính giá, kiểm tra trùng lịch/voucher, format tiền/ngày
```

## Hướng dẫn cài đặt và chạy dự án

Yêu cầu môi trường: Node.js phiên bản 18 trở lên và npm.

**Bước 1: Cài đặt thư viện**

```bash
npm install
```

**Bước 2: Chạy json-server (Terminal 1)**

Cần khởi động server dữ liệu trước để giao diện gọi được API tại `http://localhost:3000`.

```bash
npm run server
```

**Bước 3: Chạy giao diện frontend (Terminal 2)**

```bash
npm run dev
```

Mở trình duyệt tại địa chỉ `http://localhost:5173`.

**Các lệnh khác**
- Build bản production: `npm run build`
- Xem thử bản build (cổng 4173): `npm run preview`

## Tài khoản kiểm thử

Dữ liệu tài khoản có sẵn trong `db.json`:

| Vai trò | Email | Mật khẩu | Ghi chú |
| --- | --- | --- | --- |
| Quản trị viên | `admin@hotel.vn` | `admin123` | Truy cập trang quản trị `/admin` |
| Khách hàng | `khach@hotel.vn` | `123456` | Nguyễn Minh Anh, có sẵn đơn đặt và 3 phòng yêu thích |
| Khách hàng | `thuha@hotel.vn` | `123456` | Trần Thu Hà, có sẵn nhiều đơn lịch sử |
| Khách hàng (bị khóa) | `duchuy@hotel.vn` | `123456` | Dùng để kiểm thử chặn đăng nhập tài khoản bị khóa |

## Mã giảm giá kiểm thử

| Mã | Loại giảm | Điều kiện áp dụng | Hạn sử dụng |
| --- | --- | --- | --- |
| `WELCOME10` | Giảm 10%, tối đa 500.000 đ | Tiền phòng từ 2.000.000 đ | 30/06/2027 |
| `YEAREND500` | Giảm cố định 500.000 đ | Tiền phòng từ 3.000.000 đ | 31/01/2027 |
| `VIP15` | Giảm 15%, tối đa 1.200.000 đ | Tiền phòng từ 5.000.000 đ | 31/03/2027 |
