import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import BookingDetail from '../components/BookingDetail';
import Modal from '../components/Modal';
import RoomCard from '../components/RoomCard';
import { EmptyState, ErrorState, LoadingState } from '../components/StateBlocks';
import {
  IconAlert,
  IconCalendar,
  IconClipboard,
  IconCreditCard,
  IconEye,
  IconHeart,
  IconLogout,
  IconPhone,
  IconUsers
} from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import {
  PAYMENT_METHODS,
  formatGuests,
  getRoomRating,
  getStatusTone
} from '../utils/booking';
import { formatCurrency, formatDate, getInitials } from '../utils/format';

export default function ProfilePage() {
  const { user, logout, refreshUser } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const tab = searchParams.get('tab') === 'wishlist' ? 'wishlist' : 'bookings';
  const userId = user?.id;

  const [bookings, setBookings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [detailBooking, setDetailBooking] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  const loadData = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError('');
    try {
      const [bookingList, roomList, reviewList] = await Promise.all([api.getBookings(), api.getRooms(), api.getReviews()]);
      setBookings(bookingList);
      setRooms(roomList);
      setReviews(reviewList);
    } catch (loadError) {
      setError(loadError.message || 'Không thể tải dữ liệu tài khoản.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    let active = true;
    refreshUser().then((fresh) => {
      if (!active) return;
      if (!fresh) {
        notify('Tài khoản của bạn đã bị khóa. Vui lòng liên hệ bộ phận chăm sóc khách hàng.', 'error');
        navigate('/login', { replace: true });
      }
    });
    return () => {
      active = false;
    };
  }, [refreshUser, notify, navigate]);

  const myBookings = useMemo(
    () =>
      bookings
        .filter((booking) => Number(booking.userId) === Number(userId))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [bookings, userId]
  );

  const wishlistIds = useMemo(() => (user?.wishlist || []).map((id) => Number(id)), [user?.wishlist]);
  const wishlistRooms = useMemo(
    () => rooms.filter((room) => wishlistIds.includes(Number(room.id)) && room.status === 'Hoạt động'),
    [rooms, wishlistIds]
  );

  const upcomingCount = myBookings.filter((booking) => ['Chờ xác nhận', 'Đã xác nhận', 'Đã nhận phòng'].includes(booking.status)).length;

  const handleLogout = () => {
    logout();
    notify('Bạn đã đăng xuất khỏi tài khoản.', 'info');
    navigate('/');
  };

  const handleCancelBooking = async () => {
    if (!cancelTarget) return;
    setActionBusy(true);
    try {
      const freshBookings = await api.getBookings();
      const latest = freshBookings.find((booking) => Number(booking.id) === Number(cancelTarget.id));
      if (!latest) {
        notify('Không tìm thấy đơn đặt phòng trên hệ thống.', 'error');
        setCancelTarget(null);
        await loadData();
        return;
      }
      if (latest.status !== 'Chờ xác nhận') {
        notify(`Chỉ có thể hủy đơn đang ở trạng thái “Chờ xác nhận”. Trạng thái hiện tại: ${latest.status}.`, 'error');
        setCancelTarget(null);
        await loadData();
        return;
      }
      const updated = await api.updateBooking(latest.id, {
        status: 'Đã hủy',
        updatedAt: new Date().toISOString()
      });
      setBookings((current) => current.map((booking) => (Number(booking.id) === Number(updated.id) ? updated : booking)));
      if (detailBooking && Number(detailBooking.id) === Number(updated.id)) setDetailBooking(updated);
      setCancelTarget(null);
      notify(`Đã hủy đơn ${updated.code} thành công.`, 'success');
    } catch (cancelError) {
      notify(cancelError.message || 'Không thể hủy đơn đặt phòng. Vui lòng thử lại.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  if (!user) return null;

  return (
    <div className="profile-page">
      <section className="page-banner page-banner--compact">
        <img src="/images/banners/rooms-banner.jpg" alt="Mộc Lan Grand" />
        <div className="page-banner__overlay" />
        <div className="container page-banner__content">
          <nav className="breadcrumb" aria-label="Đường dẫn">
            <Link to="/">Trang chủ</Link>
            <span>/</span>
            <span>Tài khoản của tôi</span>
          </nav>
          <h1>Tài khoản của tôi</h1>
          <p>Quản lý lịch sử đặt phòng, theo dõi trạng thái đơn và lưu lại những phòng nghỉ bạn yêu thích.</p>
        </div>
      </section>

      <section className="section profile-section">
        <div className="container profile-layout">
          <aside className="profile-sidebar">
            <div className="profile-card">
              <span className="avatar avatar--xl">{getInitials(user.name)}</span>
              <h2>{user.name}</h2>
              <p>{user.email}</p>
              <span className={`badge badge--${user.role === 'admin' ? 'confirmed' : 'active'}`}>
                {user.role === 'admin' ? 'Quản trị viên' : 'Thành viên Mộc Lan Grand'}
              </span>
              <dl className="profile-info">
                <div>
                  <dt>
                    <IconPhone size={15} /> Điện thoại
                  </dt>
                  <dd>{user.phone || 'Chưa cập nhật'}</dd>
                </div>
                <div>
                  <dt>
                    <IconCalendar size={15} /> Thành viên từ
                  </dt>
                  <dd>{formatDate(user.createdAt)}</dd>
                </div>
              </dl>
              <button type="button" className="btn btn--outline btn--block" onClick={handleLogout}>
                <IconLogout size={17} /> Đăng xuất
              </button>
            </div>

            <nav className="profile-tabs" aria-label="Mục tài khoản">
              <button
                type="button"
                className={tab === 'bookings' ? 'is-active' : ''}
                onClick={() => setSearchParams({})}
              >
                <IconClipboard size={18} /> Lịch sử đặt phòng <span>{myBookings.length}</span>
              </button>
              <button
                type="button"
                className={tab === 'wishlist' ? 'is-active' : ''}
                onClick={() => setSearchParams({ tab: 'wishlist' })}
              >
                <IconHeart size={18} /> Phòng yêu thích <span>{wishlistRooms.length}</span>
              </button>
            </nav>
          </aside>

          <div className="profile-content">
            {loading ? (
              <LoadingState label="Đang tải dữ liệu tài khoản..." />
            ) : error ? (
              <ErrorState message={error} onRetry={loadData} />
            ) : tab === 'bookings' ? (
              <>
                <div className="profile-content__head">
                  <div>
                    <span className="eyebrow">Hành trình của bạn</span>
                    <h2>Lịch sử đặt phòng</h2>
                  </div>
                  <div className="profile-stats">
                    <div>
                      <strong>{myBookings.length}</strong>
                      <span>Tổng đơn</span>
                    </div>
                    <div>
                      <strong>{upcomingCount}</strong>
                      <span>Sắp tới / đang ở</span>
                    </div>
                  </div>
                </div>

                {myBookings.length === 0 ? (
                  <EmptyState
                    icon={<IconCalendar size={30} />}
                    title="Bạn chưa có đơn đặt phòng nào"
                    description="Hãy khám phá những hạng phòng sang trọng của Mộc Lan Grand và bắt đầu lên kế hoạch cho kỳ nghỉ tiếp theo."
                    action={
                      <Link to="/rooms" className="btn btn--primary">
                        Khám phá phòng ngay
                      </Link>
                    }
                  />
                ) : (
                  <div className="booking-list">
                    {myBookings.map((booking) => (
                      <article className="booking-card" key={booking.id}>
                        <div className="booking-card__head">
                          <div>
                            <span>Mã đơn</span>
                            <strong>{booking.code}</strong>
                          </div>
                          <div className="booking-card__badges">
                            <span className={`badge badge--${getStatusTone(booking.status)}`}>{booking.status}</span>
                            <span className={`badge badge--${getStatusTone(booking.paymentStatus)}`}>{booking.paymentStatus}</span>
                          </div>
                        </div>

                        <div className="booking-card__body">
                          <img src={booking.roomImage || '/images/banners/rooms-banner.jpg'} alt={booking.roomName} />
                          <div className="booking-card__info">
                            <h3>
                              {booking.roomName} <span className="pill pill--soft">{booking.roomType}</span>
                            </h3>
                            <ul>
                              <li>
                                <IconCalendar size={16} /> {formatDate(booking.checkIn)} – {formatDate(booking.checkOut)} ({booking.nights}{' '}
                                đêm)
                              </li>
                              <li>
                                <IconUsers size={16} /> {formatGuests(booking.adults, booking.children)}
                              </li>
                              <li>
                                <IconCreditCard size={16} />{' '}
                                {PAYMENT_METHODS.find((method) => method.id === booking.paymentMethod)?.label || 'Thanh toán tại quầy'}
                              </li>
                            </ul>
                          </div>
                          <div className="booking-card__side">
                            <span>Tổng thanh toán</span>
                            <strong>{formatCurrency(booking.total)}</strong>
                            <div className="booking-card__actions">
                              <button type="button" className="btn btn--outline btn--sm" onClick={() => setDetailBooking(booking)}>
                                <IconEye size={16} /> Chi tiết
                              </button>
                              {booking.status === 'Chờ xác nhận' ? (
                                <button
                                  type="button"
                                  className="btn btn--danger-outline btn--sm"
                                  onClick={() => setCancelTarget(booking)}
                                >
                                  Hủy đơn
                                </button>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="profile-content__head">
                  <div>
                    <span className="eyebrow">Đã lưu cho bạn</span>
                    <h2>Phòng yêu thích</h2>
                  </div>
                </div>

                {wishlistRooms.length === 0 ? (
                  <EmptyState
                    icon={<IconHeart size={30} />}
                    title="Danh sách yêu thích đang trống"
                    description="Nhấn vào biểu tượng trái tim trên các phòng bạn thích để lưu lại và so sánh cho chuyến đi sắp tới."
                    action={
                      <Link to="/rooms" className="btn btn--primary">
                        Khám phá phòng
                      </Link>
                    }
                  />
                ) : (
                  <div className="rooms-grid rooms-grid--wishlist">
                    {wishlistRooms.map((room) => {
                      const rating = getRoomRating(room.id, reviews);
                      return <RoomCard key={room.id} room={room} rating={rating.average} reviewCount={rating.count} />;
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      <Modal
        open={Boolean(detailBooking)}
        onClose={() => setDetailBooking(null)}
        title={detailBooking ? `Chi tiết đơn ${detailBooking.code}` : 'Chi tiết đơn'}
        size="lg"
        footer={
          <button type="button" className="btn btn--primary" onClick={() => setDetailBooking(null)}>
            Đóng
          </button>
        }
      >
        {detailBooking ? <BookingDetail booking={detailBooking} /> : null}
      </Modal>

      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => {
          if (!actionBusy) setCancelTarget(null);
        }}
        title="Xác nhận hủy đơn đặt phòng"
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setCancelTarget(null)} disabled={actionBusy}>
              Giữ đơn
            </button>
            <button type="button" className="btn btn--danger" onClick={handleCancelBooking} disabled={actionBusy}>
              {actionBusy ? 'Đang hủy đơn...' : 'Hủy đơn'}
            </button>
          </>
        }
      >
        {cancelTarget ? (
          <div className="confirm-body">
            <span className="confirm-icon confirm-icon--danger">
              <IconAlert size={26} />
            </span>
            <p>
              Bạn có chắc muốn hủy đơn <strong>{cancelTarget.code}</strong> cho phòng <strong>{cancelTarget.roomName}</strong>?
            </p>
            <p className="confirm-note">Sau khi hủy, đơn sẽ không thể khôi phục và phòng sẽ được mở lại cho khách khác.</p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
