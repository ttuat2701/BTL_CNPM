import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Modal from '../components/Modal';
import RatingStars from '../components/RatingStars';
import { EmptyState, ErrorState, LoadingState } from '../components/StateBlocks';
import {
  IconAlert,
  IconArea,
  IconArrowRight,
  IconBed,
  IconCalendar,
  IconCheck,
  IconCheckCircle,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconExpand,
  IconMapPin,
  IconShield,
  IconStar,
  IconUsers
} from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import {
  calculatePricing,
  diffNights,
  findConflictingBooking,
  getRoomRating,
  validateGuestCapacity,
  validateStayDates,
  validateVoucher
} from '../utils/booking';
import { addDays, formatCurrency, formatDate, getInitials, todayISO } from '../utils/format';

const STAR_LABELS = {
  1: 'Rất không hài lòng',
  2: 'Không hài lòng',
  3: 'Bình thường',
  4: 'Hài lòng',
  5: 'Tuyệt vời'
};

function getInitialBookingState(searchParams) {
  const today = todayISO();
  let checkIn = searchParams.get('checkIn') || addDays(today, 1);
  let checkOut = searchParams.get('checkOut') || addDays(checkIn, 3);
  if (validateStayDates(checkIn, checkOut)) {
    checkIn = addDays(today, 1);
    checkOut = addDays(today, 3);
  }
  const adults = Math.max(1, Number(searchParams.get('adults')) || 2);
  const children = Math.max(0, Number(searchParams.get('children')) || 0);
  return { checkIn, checkOut, adults, children };
}

export default function RoomDetailPage() {
  const { id } = useParams();
  return <RoomDetailView key={id} roomId={id} />;
}

function RoomDetailView({ roomId }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { notify } = useToast();

  const initial = useMemo(() => getInitialBookingState(searchParams), [searchParams]);

  const [room, setRoom] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);

  const [checkIn, setCheckIn] = useState(initial.checkIn);
  const [checkOut, setCheckOut] = useState(initial.checkOut);
  const [adults, setAdults] = useState(initial.adults);
  const [children, setChildren] = useState(initial.children);
  const [checking, setChecking] = useState(false);
  const [conflict, setConflict] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [voucherInput, setVoucherInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [voucherMessage, setVoucherMessage] = useState(null);
  const [voucherBusy, setVoucherBusy] = useState(false);

  const [activeImage, setActiveImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);

  const today = todayISO();

  const loadRoom = useCallback(async () => {
    setLoading(true);
    setError('');
    setNotFound(false);
    try {
      const [roomData, allReviews] = await Promise.all([api.getRoom(roomId), api.getReviews()]);
      setRoom(roomData);
      setReviews(allReviews.filter((review) => Number(review.roomId) === Number(roomId)));
    } catch (loadError) {
      if (loadError.status === 404) {
        setNotFound(true);
      } else {
        setError(loadError.message || 'Không thể tải thông tin phòng.');
      }
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  const reloadReviews = useCallback(async () => {
    const allReviews = await api.getReviews();
    setReviews(allReviews.filter((review) => Number(review.roomId) === Number(roomId)));
  }, [roomId]);

  useEffect(() => {
    loadRoom();
  }, [loadRoom]);

  const dateError = validateStayDates(checkIn, checkOut);
  const nights = diffNights(checkIn, checkOut);
  const capacityError = room ? validateGuestCapacity(room, adults, children) : '';

  useEffect(() => {
    setFormError('');
    if (!room || room.status !== 'Hoạt động' || dateError) {
      setConflict(null);
      setChecking(false);
      return undefined;
    }
    let active = true;
    setChecking(true);
    api
      .getBookings()
      .then((bookingList) => {
        if (!active) return;
        setConflict(findConflictingBooking(room.id, checkIn, checkOut, bookingList));
      })
      .catch(() => null)
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [room, checkIn, checkOut, dateError]);

  useEffect(() => {
    if (!appliedVoucher || !room || dateError) return;
    const check = validateVoucher(appliedVoucher, Number(room.price) * nights);
    if (!check.valid) {
      setVoucherMessage({ type: 'error', text: `Mã ${appliedVoucher.code} không còn hiệu lực: ${check.message}` });
      setAppliedVoucher(null);
    }
  }, [appliedVoucher, room, nights, dateError]);

  const images = room?.images?.length ? room.images : ['/images/banners/rooms-banner.jpg'];
  const activeVoucher = appliedVoucher && !dateError && validateVoucher(appliedVoucher, (Number(room?.price) || 0) * nights).valid ? appliedVoucher : null;
  const pricing = room
    ? calculatePricing(room, nights, activeVoucher)
    : { roomPrice: 0, nights: 0, subtotal: 0, discount: 0, taxFee: 0, total: 0 };
  const ratingInfo = getRoomRating(roomId, reviews);
  const distribution = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((review) => Number(review.rating) === star).length
  }));
  const sortedReviews = [...reviews].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const handleCheckInChange = (value) => {
    setCheckIn(value);
    if (value && (!checkOut || checkOut <= value)) {
      setCheckOut(addDays(value, 1));
    }
  };

  const handleApplyVoucher = async () => {
    const code = voucherInput.trim().toUpperCase();
    if (!code) {
      setVoucherMessage({ type: 'error', text: 'Vui lòng nhập mã giảm giá.' });
      return;
    }
    if (!room || dateError) {
      setVoucherMessage({ type: 'error', text: 'Vui lòng chọn ngày lưu trú hợp lệ trước khi áp dụng mã.' });
      return;
    }
    setVoucherBusy(true);
    try {
      const vouchers = await api.getVouchers();
      const found = vouchers.find((voucher) => String(voucher.code || '').toUpperCase() === code);
      const result = validateVoucher(found, Number(room.price) * nights);
      if (result.valid) {
        setAppliedVoucher(found);
        setVoucherInput(found.code);
        setVoucherMessage({ type: 'success', text: result.message });
      } else {
        setAppliedVoucher(null);
        setVoucherMessage({ type: 'error', text: result.message });
      }
    } catch (voucherError) {
      setVoucherMessage({ type: 'error', text: voucherError.message || 'Không thể kiểm tra mã giảm giá.' });
    } finally {
      setVoucherBusy(false);
    }
  };

  const handleRemoveVoucher = () => {
    setAppliedVoucher(null);
    setVoucherInput('');
    setVoucherMessage(null);
  };

  const handleBookNow = async () => {
    setFormError('');
    if (!room) return;
    if (room.status !== 'Hoạt động') {
      setFormError('Phòng đang tạm ngưng hoạt động để bảo trì. Vui lòng chọn phòng khác.');
      return;
    }
    if (dateError) {
      setFormError(dateError);
      return;
    }
    if (capacityError) {
      setFormError(capacityError);
      return;
    }
    setSubmitting(true);
    try {
      const freshBookings = await api.getBookings();
      const latestConflict = findConflictingBooking(room.id, checkIn, checkOut, freshBookings);
      if (latestConflict) {
        setConflict(latestConflict);
        setFormError('Phòng vừa được đặt cho khoảng thời gian này. Vui lòng chọn ngày khác.');
        notify('Rất tiếc, phòng đã hết chỗ trong lịch bạn chọn.', 'error');
        return;
      }
      const params = new URLSearchParams({
        roomId: String(room.id),
        checkIn,
        checkOut,
        adults: String(adults),
        children: String(children)
      });
      if (activeVoucher) params.set('voucher', activeVoucher.code);
      navigate(`/checkout?${params.toString()}`);
    } catch (bookError) {
      setFormError(bookError.message || 'Không thể kiểm tra tình trạng phòng. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewSubmit = async (event) => {
    event.preventDefault();
    if (!user) {
      notify('Vui lòng đăng nhập để gửi đánh giá.', 'info');
      return;
    }
    const text = comment.trim();
    if (text.length < 5) {
      notify('Nhận xét cần có ít nhất 5 ký tự.', 'error');
      return;
    }
    setReviewBusy(true);
    try {
      await api.createReview({
        roomId: Number(roomId),
        userId: user.id,
        userName: user.name,
        rating: Number(rating),
        comment: text,
        createdAt: new Date().toISOString()
      });
      setComment('');
      setRating(5);
      await reloadReviews();
      notify('Cảm ơn bạn! Đánh giá của bạn đã được đăng.', 'success');
    } catch (reviewError) {
      notify(reviewError.message || 'Không thể gửi đánh giá lúc này.', 'error');
    } finally {
      setReviewBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="container section">
        <LoadingState label="Đang tải thông tin phòng..." />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="container section">
        <EmptyState
          icon={<IconBed size={32} />}
          title="Không tìm thấy phòng"
          description="Phòng này có thể đã được gỡ khỏi hệ thống hoặc đường dẫn không chính xác."
          action={
            <Link to="/rooms" className="btn btn--primary">
              Quay lại danh sách phòng
            </Link>
          }
        />
      </div>
    );
  }

  if (error || !room) {
    return (
      <div className="container section">
        <ErrorState message={error || 'Không thể tải thông tin phòng.'} onRetry={loadRoom} />
      </div>
    );
  }

  const isAvailable = room.status === 'Hoạt động' && !dateError && !capacityError && !checking && !conflict;
  const bookDisabled = !isAvailable || submitting;
  const maxAdultsOptions = Math.max(6, room.maxAdults);
  const maxChildrenOptions = Math.max(4, room.maxChildren);

  const showPrevImage = () => setActiveImage((current) => (current - 1 + images.length) % images.length);
  const showNextImage = () => setActiveImage((current) => (current + 1) % images.length);

  return (
    <div className="room-detail-page">
      <div className="detail-top">
        <div className="container">
          <nav className="breadcrumb breadcrumb--dark" aria-label="Đường dẫn">
            <Link to="/">Trang chủ</Link>
            <span>/</span>
            <Link to="/rooms">Phòng và Suite</Link>
            <span>/</span>
            <span>{room.name}</span>
          </nav>

          <div className="detail-heading">
            <div>
              <span className="pill pill--gold">{room.type}</span>
              {room.featured ? <span className="pill pill--navy">Được yêu thích</span> : null}
              <h1>{room.name}</h1>
              <div className="detail-heading__meta">
                <span>
                  <IconMapPin size={16} /> {room.view} • {room.floor}
                </span>
                {ratingInfo.count > 0 ? (
                  <RatingStars value={ratingInfo.average} size={16} showValue count={ratingInfo.count} />
                ) : (
                  <span className="room-card__new">Chưa có đánh giá</span>
                )}
              </div>
            </div>
            <div className="detail-heading__price">
              <span>Giá chỉ từ</span>
              <strong>{formatCurrency(room.price)}</strong>
              <small>/ đêm</small>
            </div>
          </div>

          <div className="detail-gallery">
            <button
              type="button"
              className="detail-gallery__stage"
              onClick={() => setLightboxOpen(true)}
              aria-label="Phóng to ảnh phòng"
            >
              <img src={images[activeImage]} alt={`${room.name} - ảnh ${activeImage + 1}`} />
              <span className="detail-gallery__expand">
                <IconExpand size={16} /> Phóng to
              </span>
              <span className="detail-gallery__counter">
                {activeImage + 1} / {images.length}
              </span>
            </button>
            <div className="detail-gallery__thumbs">
              {images.map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  className={`detail-gallery__thumb${index === activeImage ? ' is-active' : ''}`}
                  onClick={() => setActiveImage(index)}
                  aria-label={`Xem ảnh ${index + 1} của ${room.name}`}
                >
                  <img src={image} alt={`${room.name} - ảnh thu nhỏ ${index + 1}`} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="container detail-layout">
        <div className="detail-main">
          <section className="detail-card detail-facts">
            <div className="detail-fact">
              <span className="detail-fact__icon">
                <IconArea size={22} />
              </span>
              <div>
                <small>Diện tích</small>
                <strong>{room.size} m²</strong>
              </div>
            </div>
            <div className="detail-fact">
              <span className="detail-fact__icon">
                <IconBed size={22} />
              </span>
              <div>
                <small>Loại giường</small>
                <strong>{room.bed}</strong>
              </div>
            </div>
            <div className="detail-fact">
              <span className="detail-fact__icon">
                <IconUsers size={22} />
              </span>
              <div>
                <small>Sức chứa</small>
                <strong>
                  {room.maxAdults} người lớn, {room.maxChildren} trẻ em
                </strong>
              </div>
            </div>
            <div className="detail-fact">
              <span className="detail-fact__icon">
                <IconMapPin size={22} />
              </span>
              <div>
                <small>Tầm nhìn</small>
                <strong>{room.view}</strong>
              </div>
            </div>
          </section>

          <section className="detail-card">
            <h2 className="detail-card__title">Mô tả phòng</h2>
            <p className="detail-description">{room.description}</p>
          </section>

          <section className="detail-card">
            <h2 className="detail-card__title">Tiện ích phòng nghỉ</h2>
            <ul className="amenity-list">
              {(room.amenities || []).map((amenity) => (
                <li key={amenity}>
                  <span>
                    <IconCheck size={14} />
                  </span>
                  {amenity}
                </li>
              ))}
            </ul>
          </section>

          <section className="detail-card">
            <h2 className="detail-card__title">Quy định nhận và trả phòng</h2>
            <ul className="policy-list">
              <li>
                <IconClock size={18} />
                <span>
                  <strong>Nhận phòng:</strong> từ 14:00. <strong>Trả phòng:</strong> trước 12:00. Nhận phòng muộn vui lòng báo trước với lễ tân.
                </span>
              </li>
              <li>
                <IconUsers size={18} />
                <span>
                  <strong>Trẻ em:</strong> trẻ dưới 6 tuổi miễn phí khi ngủ cùng bố mẹ; trẻ từ 6 đến 11 tuổi phụ thu 300.000 ₫/đêm nếu sử dụng thêm giường.
                </span>
              </li>
              <li>
                <IconShield size={18} />
                <span>
                  <strong>Hủy phòng:</strong> miễn phí hủy khi đơn đang ở trạng thái “Chờ xác nhận”. Sau khi đơn được xác nhận, chính sách hủy áp dụng theo mùa cao điểm.
                </span>
              </li>
              <li>
                <IconCheckCircle size={18} />
                <span>
                  <strong>Lưu ý:</strong> vui lòng xuất trình CCCD/Hộ chiếu khi nhận phòng. Không hút thuốc trong phòng; vui lòng liên hệ lễ tân nếu mang theo thú cưng.
                </span>
              </li>
            </ul>
          </section>

          <section className="detail-card reviews-card" id="danh-gia">
            <div className="reviews-head">
              <div>
                <h2 className="detail-card__title">Đánh giá khách hàng</h2>
                <p>Chia sẻ trải nghiệm thực tế của bạn để giúp những vị khách tiếp theo lựa chọn dễ dàng hơn.</p>
              </div>
            </div>

            <div className="reviews-summary">
              <div className="reviews-summary__score">
                <strong>{ratingInfo.count > 0 ? ratingInfo.average.toFixed(1) : '--'}</strong>
                <RatingStars value={ratingInfo.average} size={17} />
                <span>{ratingInfo.count} đánh giá</span>
              </div>
              <div className="reviews-summary__bars">
                {distribution.map((item) => (
                  <div className="rating-bar" key={item.star}>
                    <span>{item.star} sao</span>
                    <div className="rating-bar__track">
                      <div
                        className="rating-bar__fill"
                        style={{ width: `${ratingInfo.count > 0 ? (item.count / ratingInfo.count) * 100 : 0}%` }}
                      />
                    </div>
                    <span className="rating-bar__count">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="review-form-wrap">
              {user ? (
                <form className="review-form" onSubmit={handleReviewSubmit}>
                  <h3>Viết đánh giá của bạn</h3>
                  <div className="review-form__stars" role="radiogroup" aria-label="Chọn số sao">
                    <span>Chất lượng kỳ nghỉ:</span>
                    <div>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          className={`star-pick${star <= rating ? ' is-active' : ''}`}
                          onClick={() => setRating(star)}
                          aria-label={`${star} sao`}
                          aria-pressed={star === rating}
                        >
                          <IconStar size={26} />
                        </button>
                      ))}
                    </div>
                    <strong>{STAR_LABELS[rating]}</strong>
                  </div>
                  <div className="form-group">
                    <label htmlFor="review-comment">Nhận xét của bạn</label>
                    <textarea
                      id="review-comment"
                      className="input"
                      rows="4"
                      placeholder="Điều gì làm bạn hài lòng nhất trong kỳ nghỉ vừa qua?"
                      value={comment}
                      onChange={(event) => setComment(event.target.value)}
                      maxLength={800}
                    />
                    <small className="form-counter">{comment.length}/800 ký tự</small>
                  </div>
                  <button type="submit" className="btn btn--primary" disabled={reviewBusy}>
                    {reviewBusy ? 'Đang gửi đánh giá...' : 'Gửi đánh giá'}
                  </button>
                </form>
              ) : (
                <div className="review-login-prompt">
                  <p>Bạn đã từng lưu trú tại đây? Hãy đăng nhập để chia sẻ cảm nhận của mình.</p>
                  <Link
                    to={`/login?redirect=${encodeURIComponent(`${location.pathname}${location.search}`)}`}
                    className="btn btn--primary btn--sm"
                  >
                    Đăng nhập để đánh giá
                  </Link>
                </div>
              )}
            </div>

            <div className="review-list">
              {sortedReviews.length === 0 ? (
                <p className="review-list__empty">Chưa có đánh giá nào cho phòng này. Hãy là người đầu tiên chia sẻ trải nghiệm!</p>
              ) : (
                sortedReviews.map((review) => (
                  <article className="review-item" key={review.id}>
                    <div className="review-item__head">
                      <span className="avatar">{getInitials(review.userName)}</span>
                      <div>
                        <strong>{review.userName}</strong>
                        <span>{formatDate(review.createdAt)}</span>
                      </div>
                      <RatingStars value={review.rating} size={15} />
                    </div>
                    <p>{review.comment}</p>
                  </article>
                ))
              )}
            </div>
          </section>
        </div>

        <aside className="detail-aside">
          <div className="booking-widget">
            <div className="booking-widget__head">
              <div>
                <span>Giá mỗi đêm</span>
                <strong>{formatCurrency(room.price)}</strong>
              </div>
              <span className="booking-widget__tax">+ Thuế và phí 13%</span>
            </div>

            {room.status !== 'Hoạt động' ? (
              <div className="notice notice--error">
                <IconAlert size={18} />
                <span>Phòng đang tạm ngưng hoạt động để bảo trì. Vui lòng chọn phòng khác.</span>
              </div>
            ) : null}

            <div className="booking-widget__form">
              <div className="form-row-2">
                <div className="form-group">
                  <label htmlFor="detail-checkin">Nhận phòng</label>
                  <input
                    id="detail-checkin"
                    type="date"
                    className="input"
                    value={checkIn}
                    min={today}
                    onChange={(event) => handleCheckInChange(event.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="detail-checkout">Trả phòng</label>
                  <input
                    id="detail-checkout"
                    type="date"
                    className="input"
                    value={checkOut}
                    min={checkIn ? addDays(checkIn, 1) : addDays(today, 1)}
                    onChange={(event) => setCheckOut(event.target.value)}
                  />
                </div>
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label htmlFor="detail-adults">Người lớn</label>
                  <div className="select-wrap">
                    <select
                      id="detail-adults"
                      className="input"
                      value={adults}
                      onChange={(event) => setAdults(Number(event.target.value))}
                    >
                      {Array.from({ length: maxAdultsOptions }, (_, index) => index + 1).map((count) => (
                        <option key={count} value={count}>
                          {count} người lớn
                        </option>
                      ))}
                    </select>
                    <IconChevronDown size={16} />
                  </div>
                </div>
                <div className="form-group">
                  <label htmlFor="detail-children">Trẻ em</label>
                  <div className="select-wrap">
                    <select
                      id="detail-children"
                      className="input"
                      value={children}
                      onChange={(event) => setChildren(Number(event.target.value))}
                    >
                      {Array.from({ length: maxChildrenOptions + 1 }, (_, index) => index).map((count) => (
                        <option key={count} value={count}>
                          {count} trẻ em
                        </option>
                      ))}
                    </select>
                    <IconChevronDown size={16} />
                  </div>
                </div>
              </div>

              {dateError ? <p className="form-error">{dateError}</p> : null}
              {!dateError && capacityError ? <p className="form-error">{capacityError}</p> : null}

              {!dateError && nights > 0 ? (
                <div className="booking-nights">
                  <IconCalendar size={17} />
                  <span>
                    {formatDate(checkIn)} — {formatDate(checkOut)}
                  </span>
                  <strong>{nights} đêm</strong>
                </div>
              ) : null}

              {room.status === 'Hoạt động' && !dateError && !capacityError ? (
                checking ? (
                  <div className="notice notice--info">
                    <span className="spinner spinner--sm" aria-hidden="true" />
                    <span>Đang kiểm tra phòng trống...</span>
                  </div>
                ) : conflict ? (
                  <div className="notice notice--error">
                    <IconAlert size={18} />
                    <span>Phòng đã kín trong khoảng ngày này. Vui lòng chọn ngày khác.</span>
                  </div>
                ) : (
                  <div className="notice notice--success">
                    <IconCheckCircle size={18} />
                    <span>Còn phòng cho lịch lưu trú đã chọn.</span>
                  </div>
                )
              ) : null}

              <div className="voucher-box">
                <label htmlFor="detail-voucher">Mã giảm giá</label>
                <div className="voucher-input-row">
                  <input
                    id="detail-voucher"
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

              <div className="price-breakdown">
                <div>
                  <span>Tiền phòng ({nights} đêm)</span>
                  <span>{formatCurrency(pricing.subtotal)}</span>
                </div>
                {pricing.discount > 0 ? (
                  <div className="is-discount">
                    <span>Giảm giá ({activeVoucher?.code})</span>
                    <span>−{formatCurrency(pricing.discount)}</span>
                  </div>
                ) : null}
                <div>
                  <span>Thuế và phí (13%)</span>
                  <span>{formatCurrency(pricing.taxFee)}</span>
                </div>
                <div className="price-breakdown__total">
                  <span>Tạm tính</span>
                  <span>{formatCurrency(pricing.total)}</span>
                </div>
              </div>

              {formError ? (
                <p className="form-error form-error--box" role="alert">
                  {formError}
                </p>
              ) : null}

              <button type="button" className="btn btn--primary btn--lg btn--block" onClick={handleBookNow} disabled={bookDisabled}>
                {submitting ? 'Đang kiểm tra...' : checking ? 'Đang kiểm tra phòng...' : 'Đặt phòng ngay'}
                {!submitting && !checking ? <IconArrowRight size={18} /> : null}
              </button>
              <p className="booking-widget__note">
                <IconShield size={15} /> Miễn phí hủy đơn khi đơn đang ở trạng thái “Chờ xác nhận”.
              </p>
            </div>
          </div>
        </aside>
      </div>

      <Modal
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        title={`Thư viện ảnh ${room.name} • ${activeImage + 1}/${images.length}`}
        size="xl"
        className="lightbox-modal"
      >
        <div className="lightbox">
          <button type="button" className="lightbox__nav lightbox__nav--prev" onClick={showPrevImage} aria-label="Ảnh trước">
            <IconChevronLeft size={26} />
          </button>
          <img src={images[activeImage]} alt={`${room.name} - ảnh lớn ${activeImage + 1}`} />
          <button type="button" className="lightbox__nav lightbox__nav--next" onClick={showNextImage} aria-label="Ảnh tiếp theo">
            <IconChevronRight size={26} />
          </button>
        </div>
        <div className="lightbox__thumbs">
          {images.map((image, index) => (
            <button
              key={`lightbox-${image}-${index}`}
              type="button"
              className={index === activeImage ? 'is-active' : ''}
              onClick={() => setActiveImage(index)}
              aria-label={`Chọn ảnh ${index + 1}`}
            >
              <img src={image} alt="" />
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}
