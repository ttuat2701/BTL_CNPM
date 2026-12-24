import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../components/StateBlocks';
import {
  IconAlert,
  IconArrowRight,
  IconBuilding,
  IconCalendar,
  IconCheck,
  IconCopy,
  IconCreditCard,
  IconHome,
  IconMapPin,
  IconPrinter,
  IconUser,
  IconUsers
} from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import {
  BANK_INFO,
  PAYMENT_METHODS,
  formatGuests,
  generateTransferCode,
  getStatusTone
} from '../utils/booking';
import { formatCurrency, formatDate, formatDateTime } from '../utils/format';

export default function BookingSuccessPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { notify } = useToast();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);

  const loadBooking = useCallback(async () => {
    setLoading(true);
    setError('');
    setNotFound(false);
    try {
      const data = await api.getBooking(id);
      setBooking(data);
    } catch (loadError) {
      if (loadError.status === 404) {
        setNotFound(true);
      } else {
        setError(loadError.message || 'Không thể tải thông tin đơn đặt phòng.');
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  const copyText = async (text, successMessage) => {
    try {
      await navigator.clipboard.writeText(text);
      notify(successMessage, 'success');
    } catch (copyError) {
      notify(`Nội dung cần sao chép: ${text}`, 'info');
    }
  };

  if (loading) {
    return (
      <div className="container section">
        <LoadingState label="Đang tải xác nhận đặt phòng..." />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="container section">
        <EmptyState
          icon={<IconAlert size={30} />}
          title="Không tìm thấy đơn đặt phòng"
          description="Mã đơn không tồn tại hoặc đã bị xóa khỏi hệ thống. Vui lòng kiểm tra lại đường dẫn."
          action={
            <Link to="/" className="btn btn--primary">
              Về trang chủ
            </Link>
          }
        />
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="container section">
        <ErrorState message={error || 'Không thể tải thông tin đơn đặt phòng.'} onRetry={loadBooking} />
      </div>
    );
  }

  const transferCode = booking.transferCode || generateTransferCode(booking.code);
  const isBank = booking.paymentMethod === 'bank';
  const methodLabel = PAYMENT_METHODS.find((method) => method.id === booking.paymentMethod)?.label || 'Thanh toán tại quầy';
  const isCancelled = booking.status === 'Đã hủy';
  const timelineSteps = ['Chờ xác nhận', 'Đã xác nhận', 'Đã nhận phòng', 'Đã trả phòng'];
  const currentStep = timelineSteps.indexOf(booking.status);

  return (
    <div className="success-page">
      <section className="success-hero">
        <div className="container">
          <div className="success-check" aria-hidden="true">
            <IconCheck size={38} />
          </div>
          <span className="eyebrow">Đặt phòng thành công</span>
          <h1>Cảm ơn bạn, {booking.guestName}!</h1>
          <p>
            Yêu cầu đặt phòng của bạn đã được ghi nhận với mã đơn <strong>{booking.code}</strong>. Đội ngũ Mộc Lan Grand sẽ sớm
            liên hệ để xác nhận thông tin trước ngày nhận phòng.
          </p>
          <div className="success-hero__badges">
            <span className={`badge badge--${getStatusTone(booking.status)}`}>{booking.status}</span>
            <span className={`badge badge--${getStatusTone(booking.paymentStatus)}`}>{booking.paymentStatus}</span>
          </div>
        </div>
      </section>

      <section className="section success-section">
        <div className="container">
          <ol className="checkout-steps checkout-steps--done">
            <li className="is-done">
              <span>
                <IconCheck size={15} />
              </span>
              Chọn phòng
            </li>
            <li className="is-done">
              <span>
                <IconCheck size={15} />
              </span>
              Thông tin và thanh toán
            </li>
            <li className="is-done">
              <span>
                <IconCheck size={15} />
              </span>
              Hoàn tất
            </li>
          </ol>

          <div className="success-layout">
            <div className="success-main">
              <section className="success-card">
                <div className="success-card__head">
                  <div>
                    <span>Mã đơn đặt phòng</span>
                    <strong>{booking.code}</strong>
                  </div>
                  <span className="success-card__created">Tạo lúc {formatDateTime(booking.createdAt)}</span>
                </div>

                <div className="success-room">
                  <img src={booking.roomImage || '/images/banners/rooms-banner.jpg'} alt={booking.roomName} />
                  <div>
                    <span className="pill pill--gold">{booking.roomType}</span>
                    <h2>{booking.roomName}</h2>
                    <p>
                      <IconMapPin size={15} /> Mộc Lan Grand Hotel &amp; Resort, 128 Trần Phú, Nha Trang
                    </p>
                  </div>
                </div>

                <div className="success-info-grid">
                  <div>
                    <IconCalendar size={19} />
                    <small>Nhận phòng</small>
                    <strong>{formatDate(booking.checkIn)}</strong>
                    <span>Từ 14:00</span>
                  </div>
                  <div>
                    <IconCalendar size={19} />
                    <small>Trả phòng</small>
                    <strong>{formatDate(booking.checkOut)}</strong>
                    <span>Trước 12:00</span>
                  </div>
                  <div>
                    <IconUsers size={19} />
                    <small>Khách lưu trú</small>
                    <strong>{booking.nights} đêm</strong>
                    <span>{formatGuests(booking.adults, booking.children)}</span>
                  </div>
                </div>

                <div className="success-contact">
                  <h3>
                    <IconUser size={18} /> Thông tin người đặt
                  </h3>
                  <dl>
                    <div>
                      <dt>Họ và tên</dt>
                      <dd>{booking.guestName}</dd>
                    </div>
                    <div>
                      <dt>Số điện thoại</dt>
                      <dd>{booking.guestPhone}</dd>
                    </div>
                    <div>
                      <dt>Email</dt>
                      <dd>{booking.guestEmail}</dd>
                    </div>
                    <div>
                      <dt>Phương thức thanh toán</dt>
                      <dd>{methodLabel}</dd>
                    </div>
                    {booking.note ? (
                      <div className="success-contact__note">
                        <dt>Yêu cầu đặc biệt</dt>
                        <dd>{booking.note}</dd>
                      </div>
                    ) : null}
                  </dl>
                </div>
              </section>

              {isBank ? (
                <section className="bank-transfer-card">
                  <div className="bank-transfer-card__head">
                    <span className="bank-transfer-card__icon">
                      <IconBuilding size={24} />
                    </span>
                    <div>
                      <h2>Thông tin chuyển khoản ngân hàng</h2>
                      <p>
                        Vui lòng chuyển khoản <strong>{formatCurrency(booking.total)}</strong> với nội dung chính xác bên dưới để đơn
                        được xác nhận nhanh nhất.
                      </p>
                    </div>
                  </div>

                  <dl className="bank-transfer-card__info">
                    <div>
                      <dt>Ngân hàng thụ hưởng</dt>
                      <dd>
                        {BANK_INFO.bankName} — {BANK_INFO.branch}
                      </dd>
                    </div>
                    <div>
                      <dt>Số tài khoản</dt>
                      <dd>
                        {BANK_INFO.accountNumber}
                        <button
                          type="button"
                          className="copy-inline"
                          onClick={() => copyText(BANK_INFO.accountNumber.replace(/\s/g, ''), 'Đã sao chép số tài khoản.')}
                          aria-label="Sao chép số tài khoản"
                        >
                          <IconCopy size={15} />
                        </button>
                      </dd>
                    </div>
                    <div>
                      <dt>Chủ tài khoản</dt>
                      <dd>{BANK_INFO.accountName}</dd>
                    </div>
                    <div>
                      <dt>Số tiền cần chuyển</dt>
                      <dd className="is-highlight">{formatCurrency(booking.total)}</dd>
                    </div>
                    <div className="bank-transfer-card__memo">
                      <dt>Nội dung chuyển khoản</dt>
                      <dd>
                        <strong>{transferCode}</strong>
                        <button
                          type="button"
                          className="btn btn--gold btn--sm"
                          onClick={() => copyText(transferCode, `Đã sao chép nội dung chuyển khoản ${transferCode}.`)}
                        >
                          <IconCopy size={15} /> Sao chép nội dung
                        </button>
                      </dd>
                    </div>
                  </dl>
                  <p className="bank-transfer-card__note">
                    <IconAlert size={15} /> Vui lòng ghi đúng nội dung chuyển khoản <strong>{transferCode}</strong>. Đơn đặt phòng sẽ được
                    xác nhận sau khi bộ phận kế toán kiểm tra giao dịch.
                  </p>
                </section>
              ) : (
                <div className="notice notice--info success-payment-note">
                  <IconCreditCard size={20} />
                  <span>
                    Quý khách sẽ thanh toán <strong>{formatCurrency(booking.total)}</strong> tại quầy lễ tân khi nhận phòng. Vui lòng đọc
                    mã đơn <strong>{booking.code}</strong> và xuất trình giấy tờ tùy thân để làm thủ tục.
                  </span>
                </div>
              )}

              <section className="success-card invoice-card">
                <h2 className="success-card__title">Chi tiết hóa đơn</h2>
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
                <p className="invoice-card__method">
                  Phương thức thanh toán: <strong>{methodLabel}</strong> • Trạng thái:{' '}
                  <strong>{booking.paymentStatus}</strong>
                </p>
              </section>
            </div>

            <aside className="success-aside">
              <div className="success-next-card">
                <h2>Trạng thái đơn đặt phòng</h2>
                {isCancelled ? (
                  <div className="notice notice--error">
                    <IconAlert size={18} />
                    <span>Đơn đặt phòng này đã bị hủy.</span>
                  </div>
                ) : (
                  <ol className="status-timeline">
                    {timelineSteps.map((step, index) => (
                      <li
                        key={step}
                        className={`${index < currentStep ? 'is-done' : ''}${index === currentStep ? ' is-current' : ''}`}
                      >
                        <span className="status-timeline__dot">{index <= currentStep ? <IconCheck size={13} /> : index + 1}</span>
                        <div>
                          <strong>{step}</strong>
                          <small>
                            {index === 0
                              ? 'Khách sạn tiếp nhận và xác nhận yêu cầu.'
                              : index === 1
                                ? 'Đơn được xác nhận, phòng được giữ chỗ.'
                                : index === 2
                                  ? 'Làm thủ tục nhận phòng từ 14:00.'
                                  : 'Trả phòng trước 12:00 và hoàn tất kỳ nghỉ.'}
                          </small>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}

                <div className="success-next-card__actions">
                  {user ? (
                    <Link to="/profile" className="btn btn--primary btn--block">
                      <IconUser size={17} /> Xem lịch sử đặt phòng
                    </Link>
                  ) : (
                    <Link to="/" className="btn btn--primary btn--block">
                      <IconHome size={17} /> Về trang chủ
                    </Link>
                  )}
                  <button type="button" className="btn btn--outline btn--block" onClick={() => window.print()}>
                    <IconPrinter size={17} /> In xác nhận đặt phòng
                  </button>
                  <Link to="/rooms" className="btn btn--ghost btn--block">
                    Tiếp tục khám phá phòng <IconArrowRight size={16} />
                  </Link>
                </div>

                <p className="success-next-card__save">
                  <IconCheck size={15} /> Vui lòng lưu lại mã đơn <strong>{booking.code}</strong> để tra cứu khi cần hỗ trợ.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
