import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import RatingStars from '../components/RatingStars';
import { ErrorState, LoadingState } from '../components/StateBlocks';
import {
  IconAlert,
  IconArrowRight,
  IconBed,
  IconBuilding,
  IconCalendar,
  IconCheck,
  IconClock,
  IconCreditCard,
  IconEdit,
  IconShield,
  IconUser,
  IconUsers
} from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import {
  BANK_INFO,
  PAYMENT_METHODS,
  calculatePricing,
  diffNights,
  findConflictingBooking,
  formatGuests,
  generateBookingCode,
  generateTransferCode,
  validateGuestCapacity,
  validateStayDates,
  getRoomRating,
  validateVoucher
} from '../utils/booking';
import { formatCurrency, formatDate } from '../utils/format';

const EMPTY_FIELD_ERRORS = { guestName: '', guestEmail: '', guestPhone: '', paymentMethod: '' };

export default function CheckoutPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { notify } = useToast();

  const roomId = searchParams.get('roomId') || '';
  const checkIn = searchParams.get('checkIn') || '';
  const checkOut = searchParams.get('checkOut') || '';
  const adults = Math.max(1, Number(searchParams.get('adults')) || 2);
  const children = Math.max(0, Number(searchParams.get('children')) || 0);
  const voucherParam = (searchParams.get('voucher') || '').trim().toUpperCase();

  const [room, setRoom] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [blockingError, setBlockingError] = useState('');

  const [form, setForm] = useState({
    guestName: user?.name || '',
    guestEmail: user?.email || '',
    guestPhone: user?.phone || '',
    note: '',
    paymentMethod: 'counter'
  });
  const [fieldErrors, setFieldErrors] = useState(EMPTY_FIELD_ERRORS);
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [voucherInput, setVoucherInput] = useState(voucherParam);
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [voucherMessage, setVoucherMessage] = useState(null);
  const [voucherBusy, setVoucherBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    setForm((current) => ({
      ...current,
      guestName: current.guestName || user.name || '',
      guestEmail: current.guestEmail || user.email || '',
      guestPhone: current.guestPhone || user.phone || ''
    }));
  }, [user]);

  const loadCheckout = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    setBlockingError('');
    try {
      if (!roomId) throw new Error('Không tìm thấy thông tin phòng cần đặt. Vui lòng chọn phòng từ danh sách.');
      const dateError = validateStayDates(checkIn, checkOut);
      if (dateError) throw new Error(dateError);
      const [roomData, bookingList, reviewList, voucherList] = await Promise.all([
        api.getRoom(roomId),
        api.getBookings(),
        api.getReviews(),
        api.getVouchers()
      ]);
      setRoom(roomData);
      setReviews(reviewList);
      if (roomData.status !== 'Hoạt động') {
        setBlockingError('Phòng này đang tạm ngưng hoạt động để bảo trì. Vui lòng chọn phòng khác.');
        return;
      }
      const capacityError = validateGuestCapacity(roomData, adults, children);
      if (capacityError) {
        setBlockingError(capacityError);
        return;
      }
      const conflict = findConflictingBooking(roomData.id, checkIn, checkOut, bookingList);
      if (conflict) {
        setBlockingError(
          `Phòng ${roomData.name} đã kín trong khoảng ${formatDate(checkIn)} – ${formatDate(checkOut)}. Vui lòng chọn ngày khác.`
        );
        return;
      }
      if (voucherParam) {
        const found = voucherList.find((voucher) => String(voucher.code || '').toUpperCase() === voucherParam);
        const result = validateVoucher(found, Number(roomData.price) * diffNights(checkIn, checkOut));
        if (result.valid) {
          setAppliedVoucher(found);
          setVoucherInput(found.code);
          setVoucherMessage({ type: 'success', text: result.message });
        } else {
          setAppliedVoucher(null);
          setVoucherMessage({ type: 'error', text: result.message });
        }
      }
    } catch (error) {
      if (error.status === 404) {
        setLoadError('Không tìm thấy thông tin phòng. Phòng có thể đã được gỡ khỏi hệ thống.');
      } else {
        setLoadError(error.message || 'Không thể tải thông tin đặt phòng.');
      }
    } finally {
      setLoading(false);
    }
  }, [roomId, checkIn, checkOut, adults, children, voucherParam]);

  useEffect(() => {
    loadCheckout();
  }, [loadCheckout]);

  const nights = diffNights(checkIn, checkOut);
  const subtotal = (Number(room?.price) || 0) * nights;
  const activeVoucher =
    appliedVoucher && validateVoucher(appliedVoucher, subtotal).valid ? appliedVoucher : null;
  const pricing = room
    ? calculatePricing(room, nights, activeVoucher)
    : { roomPrice: 0, nights: 0, subtotal: 0, discount: 0, taxFee: 0, total: 0 };
  const ratingInfo = getRoomRating(room?.id, reviews);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((current) => ({ ...current, [field]: '' }));
    }
    if (submitError) setSubmitError('');
  };

  const validateForm = () => {
    const errors = { ...EMPTY_FIELD_ERRORS };
    const name = form.guestName.trim();
    const email = form.guestEmail.trim();
    const phone = form.guestPhone.replace(/[\s.-]/g, '');
    if (name.length < 2) errors.guestName = 'Vui lòng nhập họ và tên người đặt (ít nhất 2 ký tự).';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.guestEmail = 'Email không đúng định dạng.';
    if (!/^(0|\+84)\d{8,10}$/.test(phone)) errors.guestPhone = 'Số điện thoại không hợp lệ (ví dụ: 0901 234 567).';
    if (!PAYMENT_METHODS.some((method) => method.id === form.paymentMethod)) {
      errors.paymentMethod = 'Vui lòng chọn phương thức thanh toán.';
    }
    setFieldErrors(errors);
    return Object.values(errors).every((message) => !message);
  };

  const handleApplyVoucher = async () => {
    const code = voucherInput.trim().toUpperCase();
    if (!code) {
      setVoucherMessage({ type: 'error', text: 'Vui lòng nhập mã giảm giá.' });
      return;
    }
    if (!room) return;
    setVoucherBusy(true);
    try {
      const vouchers = await api.getVouchers();
      const found = vouchers.find((voucher) => String(voucher.code || '').toUpperCase() === code);
      const result = validateVoucher(found, subtotal);
      if (result.valid) {
        setAppliedVoucher(found);
        setVoucherInput(found.code);
        setVoucherMessage({ type: 'success', text: result.message });
        setSubmitError('');
      } else {
        setAppliedVoucher(null);
        setVoucherMessage({ type: 'error', text: result.message });
      }
    } catch (error) {
      setVoucherMessage({ type: 'error', text: error.message || 'Không thể kiểm tra mã giảm giá.' });
    } finally {
      setVoucherBusy(false);
    }
  };

  const handleRemoveVoucher = () => {
    setAppliedVoucher(null);
    setVoucherInput('');
    setVoucherMessage(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');
    if (!validateForm()) {
      notify('Vui lòng kiểm tra lại thông tin người đặt.', 'error');
      return;
    }
    if (!room || blockingError) return;

    setSubmitting(true);
    try {
      const [freshBookings, freshRoom, freshVouchers] = await Promise.all([
        api.getBookings(),
        api.getRoom(room.id),
        api.getVouchers()
      ]);

      if (freshRoom.status !== 'Hoạt động') {
        setBlockingError('Phòng này vừa được chuyển sang trạng thái bảo trì. Vui lòng chọn phòng khác.');
        return;
      }
      const capacityError = validateGuestCapacity(freshRoom, adults, children);
      if (capacityError) {
        setBlockingError(capacityError);
        return;
      }
      const conflict = findConflictingBooking(freshRoom.id, checkIn, checkOut, freshBookings);
      if (conflict) {
        setBlockingError(
          `Rất tiếc, phòng ${freshRoom.name} vừa được đặt cho khoảng ${formatDate(checkIn)} – ${formatDate(checkOut)}. Vui lòng chọn ngày hoặc phòng khác.`
        );
        notify('Phòng vừa được đặt trong lúc bạn điền thông tin. Vui lòng chọn lịch khác.', 'error');
        return;
      }

      let voucherToUse = null;
      if (appliedVoucher) {
        const freshVoucher = freshVouchers.find((voucher) => Number(voucher.id) === Number(appliedVoucher.id));
        const latestNights = diffNights(checkIn, checkOut);
        const voucherCheck = validateVoucher(freshVoucher, Number(freshRoom.price) * latestNights);
        if (!voucherCheck.valid) {
          setAppliedVoucher(null);
          setVoucherMessage({ type: 'error', text: voucherCheck.message });
          setSubmitError('Mã giảm giá không còn hiệu lực. Vui lòng kiểm tra lại trước khi đặt phòng.');
          notify(voucherCheck.message, 'error');
          return;
        }
        voucherToUse = freshVoucher;
      }

      const latestNights = diffNights(checkIn, checkOut);
      const finalPricing = calculatePricing(freshRoom, latestNights, voucherToUse);
      const code = generateBookingCode(freshBookings);
      const transferCode = form.paymentMethod === 'bank' ? generateTransferCode(code) : '';
      const now = new Date().toISOString();

      const payload = {
        code,
        roomId: freshRoom.id,
        roomName: freshRoom.name,
        roomType: freshRoom.type,
        roomImage: freshRoom.images?.[0] || '',
        guestName: form.guestName.trim(),
        guestEmail: form.guestEmail.trim().toLowerCase(),
        guestPhone: form.guestPhone.trim(),
        checkIn,
        checkOut,
        nights: latestNights,
        adults,
        children,
        note: form.note.trim(),
        paymentMethod: form.paymentMethod,
        paymentStatus: 'Chưa thanh toán',
        status: 'Chờ xác nhận',
        roomPrice: Number(freshRoom.price),
        subtotal: finalPricing.subtotal,
        voucherCode: voucherToUse?.code || '',
        discount: finalPricing.discount,
        taxFee: finalPricing.taxFee,
        total: finalPricing.total,
        transferCode,
        createdAt: now,
        updatedAt: now
      };
      if (user?.id) payload.userId = user.id;
      if (voucherToUse?.id) payload.voucherId = voucherToUse.id;

      const created = await api.createBooking(payload);
      if (voucherToUse) {
        await api.updateVoucher(voucherToUse.id, { used: Number(voucherToUse.used || 0) + 1 }).catch(() => null);
      }
      notify(`Đặt phòng thành công! Mã đơn của bạn là ${created.code}.`, 'success');
      navigate(`/booking-success/${created.id}`, { replace: true });
    } catch (error) {
      setSubmitError(error.message || 'Không thể hoàn tất đặt phòng. Vui lòng thử lại.');
      notify(error.message || 'Không thể hoàn tất đặt phòng.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container section">
        <LoadingState label="Đang chuẩn bị thông tin đặt phòng..." />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="container section">
        <ErrorState message={loadError} onRetry={loadCheckout} />
        <div className="center-action">
          <Link to="/rooms" className="btn btn--outline">
            Quay lại danh sách phòng
          </Link>
        </div>
      </div>
    );
  }

  if (blockingError || !room) {
    return (
      <div className="checkout-page">
        <section className="page-banner page-banner--compact">
          <img src="/images/banners/rooms-banner.jpg" alt="Mộc Lan Grand" />
          <div className="page-banner__overlay" />
          <div className="container page-banner__content">
            <nav className="breadcrumb" aria-label="Đường dẫn">
              <Link to="/">Trang chủ</Link>
              <span>/</span>
              <span>Đặt phòng</span>
            </nav>
            <h1>Xác nhận đặt phòng</h1>
          </div>
        </section>
        <div className="container section">
          <div className="state-block state-block--error">
            <span className="state-block__icon">
              <IconAlert size={28} />
            </span>
            <h3>Không thể tiếp tục đặt phòng</h3>
            <p>{blockingError || 'Thông tin đặt phòng không hợp lệ.'}</p>
            <div className="state-block__actions">
              <Link
                to={`/rooms/${room?.id || roomId}?checkIn=${encodeURIComponent(checkIn)}&checkOut=${encodeURIComponent(checkOut)}&adults=${adults}&children=${children}`}
                className="btn btn--primary"
              >
                Chọn ngày khác
              </Link>
              <Link to="/rooms" className="btn btn--outline">
                Xem phòng khác
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const roomUrl = `/rooms/${room.id}?checkIn=${encodeURIComponent(checkIn)}&checkOut=${encodeURIComponent(checkOut)}&adults=${adults}&children=${children}${
    activeVoucher ? `&voucher=${encodeURIComponent(activeVoucher.code)}` : ''
  }`;
  const loginUrl = `/login?redirect=${encodeURIComponent(`${location.pathname}${location.search}`)}`;

  return (
    <div className="checkout-page">
      <section className="page-banner page-banner--compact">
        <img src="/images/banners/rooms-banner.jpg" alt="Khu vực hồ bơi Mộc Lan Grand" />
        <div className="page-banner__overlay" />
        <div className="container page-banner__content">
          <nav className="breadcrumb" aria-label="Đường dẫn">
            <Link to="/">Trang chủ</Link>
            <span>/</span>
            <Link to="/rooms">Phòng và Suite</Link>
            <span>/</span>
            <span>Đặt phòng</span>
          </nav>
          <h1>Xác nhận đặt phòng</h1>
          <p>Chỉ còn một bước nữa để bắt đầu kỳ nghỉ của bạn tại Mộc Lan Grand.</p>
        </div>
      </section>

      <section className="section checkout-section">
        <div className="container">
          <ol className="checkout-steps">
            <li className="is-done">
              <span>
                <IconCheck size={15} />
              </span>
              Chọn phòng
            </li>
            <li className="is-active">
              <span>2</span>
              Thông tin và thanh toán
            </li>
            <li>
              <span>3</span>
              Hoàn tất
            </li>
          </ol>

          <form className="checkout-layout" onSubmit={handleSubmit} noValidate>
            <div className="checkout-main">
              <section className="checkout-card">
                <div className="checkout-card__head">
                  <h2>
                    <IconBed size={20} /> Thông tin phòng
                  </h2>
                  <Link to={roomUrl} className="text-link">
                    <IconEdit size={15} /> Thay đổi
                  </Link>
                </div>

                <div className="checkout-room">
                  <img src={room.images?.[0] || '/images/banners/rooms-banner.jpg'} alt={room.name} />
                  <div>
                    <span className="pill pill--gold">{room.type}</span>
                    <h3>{room.name}</h3>
                    <p>
                      {room.bed} • {room.size} m² • Tối đa {room.maxGuests} khách
                    </p>
                    {ratingInfo.count > 0 ? <RatingStars value={ratingInfo.average} size={15} showValue count={ratingInfo.count} /> : null}
                  </div>
                </div>

                <div className="checkout-stay-grid">
                  <div>
                    <IconCalendar size={19} />
                    <small>Nhận phòng</small>
                    <strong>{formatDate(checkIn)}</strong>
                    <span>Từ 14:00</span>
                  </div>
                  <div>
                    <IconCalendar size={19} />
                    <small>Trả phòng</small>
                    <strong>{formatDate(checkOut)}</strong>
                    <span>Trước 12:00</span>
                  </div>
                  <div>
                    <IconClock size={19} />
                    <small>Thời gian lưu trú</small>
                    <strong>{nights} đêm</strong>
                    <span>
                      <IconUsers size={13} /> {formatGuests(adults, children)}
                    </span>
                  </div>
                </div>
              </section>

              <section className="checkout-card">
                <div className="checkout-card__head">
                  <h2>
                    <IconUser size={20} /> Thông tin người đặt
                  </h2>
                  {!user ? <span className="checkout-guest-note">Đặt với tư cách khách</span> : null}
                </div>

                {!user ? (
                  <div className="notice notice--info">
                    <IconUser size={18} />
                    <span>
                      Bạn chưa đăng nhập. Đơn vẫn được ghi nhận bằng mã đơn, nhưng sẽ không xuất hiện trong lịch sử tài khoản.{' '}
                      <Link to={loginUrl} className="text-link">
                        Đăng nhập ngay
                      </Link>{' '}
                      để lưu đơn vào hồ sơ của bạn.
                    </span>
                  </div>
                ) : null}

                <div className="form-grid">
                  <div className="form-group">
                    <label htmlFor="guest-name">Họ và tên *</label>
                    <input
                      id="guest-name"
                      type="text"
                      className={`input${fieldErrors.guestName ? ' is-invalid' : ''}`}
                      value={form.guestName}
                      onChange={(event) => updateField('guestName', event.target.value)}
                      placeholder="Ví dụ: Nguyễn Minh Anh"
                      autoComplete="name"
                    />
                    {fieldErrors.guestName ? <p className="form-error">{fieldErrors.guestName}</p> : null}
                  </div>

                  <div className="form-group">
                    <label htmlFor="guest-phone">Số điện thoại *</label>
                    <input
                      id="guest-phone"
                      type="tel"
                      className={`input${fieldErrors.guestPhone ? ' is-invalid' : ''}`}
                      value={form.guestPhone}
                      onChange={(event) => updateField('guestPhone', event.target.value)}
                      placeholder="Ví dụ: 0901 234 567"
                      autoComplete="tel"
                    />
                    {fieldErrors.guestPhone ? <p className="form-error">{fieldErrors.guestPhone}</p> : null}
                  </div>

                  <div className="form-group form-group--full">
                    <label htmlFor="guest-email">Email *</label>
                    <input
                      id="guest-email"
                      type="email"
                      className={`input${fieldErrors.guestEmail ? ' is-invalid' : ''}`}
                      value={form.guestEmail}
                      onChange={(event) => updateField('guestEmail', event.target.value)}
                      placeholder="ban@email.com"
                      autoComplete="email"
                    />
                    {fieldErrors.guestEmail ? <p className="form-error">{fieldErrors.guestEmail}</p> : null}
                  </div>

                  <div className="form-group form-group--full">
                    <label htmlFor="guest-note">Yêu cầu đặc biệt</label>
                    <textarea
                      id="guest-note"
                      className="input"
                      rows="3"
                      maxLength={500}
                      value={form.note}
                      onChange={(event) => updateField('note', event.target.value)}
                      placeholder="Ví dụ: phòng tầng cao, giường phụ cho trẻ nhỏ, nhận phòng muộn sau 20:00..."
                    />
                    <small className="form-counter">{form.note.length}/500 ký tự</small>
                  </div>
                </div>
              </section>

              <section className="checkout-card">
                <div className="checkout-card__head">
                  <h2>
                    <IconCreditCard size={20} /> Phương thức thanh toán
                  </h2>
                </div>

                <div className="payment-options" role="radiogroup" aria-label="Phương thức thanh toán">
                  {PAYMENT_METHODS.map((method) => (
                    <label key={method.id} className={`payment-option${form.paymentMethod === method.id ? ' is-active' : ''}`}>
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={method.id}
                        checked={form.paymentMethod === method.id}
                        onChange={() => updateField('paymentMethod', method.id)}
                      />
                      <span className="payment-option__radio" aria-hidden="true" />
                      <span className="payment-option__icon">
                        {method.id === 'bank' ? <IconBuilding size={22} /> : <IconCreditCard size={22} />}
                      </span>
                      <span className="payment-option__text">
                        <strong>{method.label}</strong>
                        <small>{method.description}</small>
                      </span>
                    </label>
                  ))}
                </div>

                {form.paymentMethod === 'bank' ? (
                  <div className="bank-preview">
                    <h4>
                      <IconBuilding size={18} /> Thông tin chuyển khoản
                    </h4>
                    <dl>
                      <div>
                        <dt>Ngân hàng</dt>
                        <dd>
                          {BANK_INFO.bankName} — {BANK_INFO.branch}
                        </dd>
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
                        <dd>Mã chuyển khoản tự động được tạo và hiển thị ngay sau khi xác nhận đặt phòng.</dd>
                      </div>
                    </dl>
                  </div>
                ) : null}
              </section>
            </div>

            <aside className="checkout-aside">
              <div className="checkout-summary">
                <h2>Chi tiết thanh toán</h2>
                <p className="checkout-summary__room">
                  {room.name} • {nights} đêm
                </p>

                <div className="price-breakdown">
                  <div>
                    <span>
                      Tiền phòng ({formatCurrency(room.price)} × {nights} đêm)
                    </span>
                    <span>{formatCurrency(pricing.subtotal)}</span>
                  </div>
                  {pricing.discount > 0 ? (
                    <div className="is-discount">
                      <span>Giảm giá ({activeVoucher?.code})</span>
                      <span>−{formatCurrency(pricing.discount)}</span>
                    </div>
                  ) : null}
                  <div>
                    <span>Thuế và phí (VAT 8% + phí dịch vụ 5%)</span>
                    <span>{formatCurrency(pricing.taxFee)}</span>
                  </div>
                  <div className="price-breakdown__total">
                    <span>Tổng cộng</span>
                    <span>{formatCurrency(pricing.total)}</span>
                  </div>
                </div>

                <div className="summary-voucher">
                  <label htmlFor="checkout-voucher">Mã giảm giá</label>
                  <div className="voucher-input-row">
                    <input
                      id="checkout-voucher"
                      type="text"
                      className="input"
                      placeholder="Nhập mã ưu đãi"
                      value={voucherInput}
                      onChange={(event) => {
                        setVoucherInput(event.target.value.toUpperCase());
                        if (!appliedVoucher) setVoucherMessage(null);
                      }}
                      disabled={Boolean(appliedVoucher)}
                    />
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      onClick={appliedVoucher ? handleRemoveVoucher : handleApplyVoucher}
                      disabled={voucherBusy}
                    >
                      {appliedVoucher ? 'Bỏ mã' : voucherBusy ? 'Đang kiểm tra...' : 'Áp dụng'}
                    </button>
                  </div>
                  {voucherMessage ? (
                    <p className={`voucher-message voucher-message--${voucherMessage.type}`}>{voucherMessage.text}</p>
                  ) : null}
                </div>

                {submitError ? (
                  <div className="notice notice--error" role="alert">
                    <IconAlert size={18} />
                    <span>{submitError}</span>
                  </div>
                ) : null}

                <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={submitting}>
                  {submitting ? 'Đang xử lý đặt phòng...' : 'Xác nhận đặt phòng'}
                  {!submitting ? <IconArrowRight size={18} /> : null}
                </button>

                <p className="checkout-summary__secure">
                  <IconShield size={15} /> Thông tin của bạn được bảo mật và chỉ dùng để xử lý đặt phòng.
                </p>

                <div className="checkout-summary__policies">
                  <h4>Chính sách hủy đơn</h4>
                  <p>
                    Bạn có thể hủy đơn miễn phí khi đơn đang ở trạng thái <strong>Chờ xác nhận</strong> trong mục Lịch sử đặt phòng.
                  </p>
                </div>
              </div>
            </aside>
          </form>
        </div>
      </section>
    </div>
  );
}
