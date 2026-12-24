import { IconBuilding } from './Icons';
import { BANK_INFO, PAYMENT_METHODS, formatGuests, generateTransferCode, getStatusTone } from '../utils/booking';
import { formatCurrency, formatDate, formatDateTime } from '../utils/format';

export default function BookingDetail({ booking }) {
  const methodLabel = PAYMENT_METHODS.find((method) => method.id === booking.paymentMethod)?.label || 'Thanh toán tại quầy';
  const isBank = booking.paymentMethod === 'bank';
  const transferCode = booking.transferCode || generateTransferCode(booking.code);

  return (
    <div className="booking-detail">
      <div className="booking-detail__top">
        <div>
          <span>Mã đơn đặt phòng</span>
          <strong>{booking.code}</strong>
        </div>
        <div className="booking-detail__badges">
          <span className={`badge badge--${getStatusTone(booking.status)}`}>{booking.status}</span>
          <span className={`badge badge--${getStatusTone(booking.paymentStatus)}`}>{booking.paymentStatus}</span>
        </div>
      </div>

      <div className="booking-detail__room">
        <img src={booking.roomImage || '/images/banners/rooms-banner.jpg'} alt={booking.roomName} />
        <div>
          <span className="pill pill--gold">{booking.roomType}</span>
          <h3>{booking.roomName}</h3>
          <p>
            {formatDate(booking.checkIn)} – {formatDate(booking.checkOut)} • {booking.nights} đêm
          </p>
          <p>{formatGuests(booking.adults, booking.children)}</p>
        </div>
      </div>

      <div className="booking-detail__grid">
        <div>
          <small>Người đặt</small>
          <strong>{booking.guestName}</strong>
          <span>{booking.guestPhone}</span>
          <span>{booking.guestEmail}</span>
        </div>
        <div>
          <small>Thanh toán</small>
          <strong>{methodLabel}</strong>
          <span>{booking.paymentStatus}</span>
          <span>Ngày đặt: {formatDateTime(booking.createdAt)}</span>
        </div>
        {booking.note ? (
          <div className="booking-detail__note">
            <small>Yêu cầu đặc biệt</small>
            <span>{booking.note}</span>
          </div>
        ) : null}
      </div>

      <div className="price-breakdown">
        <div>
          <span>
            Tiền phòng ({formatCurrency(booking.roomPrice)} × {booking.nights} đêm)
          </span>
          <span>{formatCurrency(booking.subtotal)}</span>
        </div>
        {Number(booking.discount) > 0 ? (
          <div className="is-discount">
            <span>Giảm giá{booking.voucherCode ? ` (${booking.voucherCode})` : ''}</span>
            <span>−{formatCurrency(booking.discount)}</span>
          </div>
        ) : null}
        <div>
          <span>Thuế và phí (13%)</span>
          <span>{formatCurrency(booking.taxFee)}</span>
        </div>
        <div className="price-breakdown__total">
          <span>Tổng thanh toán</span>
          <span>{formatCurrency(booking.total)}</span>
        </div>
      </div>

      {isBank ? (
        <div className="booking-detail__bank">
          <h4>
            <IconBuilding size={17} /> Thông tin chuyển khoản
          </h4>
          <dl>
            <div>
              <dt>Ngân hàng</dt>
              <dd>{BANK_INFO.bankName}</dd>
            </div>
            <div>
              <dt>Số tài khoản</dt>
              <dd>{BANK_INFO.accountNumber}</dd>
            </div>
            <div>
              <dt>Chủ tài khoản</dt>
              <dd>{BANK_INFO.accountName}</dd>
            </div>
            <div>
              <dt>Nội dung chuyển khoản</dt>
              <dd>
                <strong>{transferCode}</strong>
              </dd>
            </div>
          </dl>
        </div>
      ) : null}

      <p className="booking-detail__updated">Cập nhật gần nhất: {formatDateTime(booking.updatedAt || booking.createdAt)}</p>
    </div>
  );
}
