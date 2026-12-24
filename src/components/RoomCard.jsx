import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/format';
import RatingStars from './RatingStars';
import { IconArea, IconArrowRight, IconBed, IconHeart, IconUsers } from './Icons';

export default function RoomCard({ room, rating = 0, reviewCount = 0, unavailable = false, queryString = '' }) {
  const { user, toggleWishlist } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(false);
  const detailUrl = `/rooms/${room.id}${queryString ? `?${queryString}` : ''}`;
  const wishlisted = Boolean(user?.wishlist?.some((id) => Number(id) === Number(room.id)));
  const image = room.images?.[0] || '/images/banners/rooms-banner.jpg';

  const handleWishlist = async () => {
    if (busy) return;
    if (!user) {
      notify('Vui lòng đăng nhập để lưu phòng yêu thích.', 'info');
      navigate(`/login?redirect=${encodeURIComponent(`${location.pathname}${location.search}`)}`);
      return;
    }
    setBusy(true);
    try {
      const added = await toggleWishlist(room.id);
      notify(added ? `Đã thêm ${room.name} vào danh sách yêu thích.` : `Đã xóa ${room.name} khỏi danh sách yêu thích.`, 'success');
    } catch (error) {
      notify(error.message || 'Không thể cập nhật danh sách yêu thích.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className={`room-card${unavailable ? ' is-unavailable' : ''}`}>
      <div className="room-card__media">
        <Link to={detailUrl} aria-label={`Xem chi tiết ${room.name}`}>
          <img src={image} alt={room.name} loading="lazy" />
        </Link>
        <span className="room-card__type">{room.type}</span>
        <button
          type="button"
          className={`wish-btn${wishlisted ? ' is-active' : ''}`}
          onClick={handleWishlist}
          aria-label={wishlisted ? 'Xóa khỏi yêu thích' : 'Thêm vào yêu thích'}
          aria-pressed={wishlisted}
          disabled={busy}
        >
          <IconHeart size={19} />
        </button>
        {unavailable ? (
          <div className="room-card__soldout">
            <strong>Hết phòng</strong>
            <span>trong lịch bạn chọn</span>
          </div>
        ) : null}
      </div>

      <div className="room-card__body">
        <div className="room-card__top">
          {reviewCount > 0 ? (
            <RatingStars value={rating} size={15} showValue count={reviewCount} />
          ) : (
            <span className="room-card__new">Chưa có đánh giá</span>
          )}
          <span className="room-card__view">{room.view}</span>
        </div>

        <h3 className="room-card__title">
          <Link to={detailUrl}>{room.name}</Link>
        </h3>
        <p className="room-card__desc">{room.shortDescription}</p>

        <ul className="room-card__meta">
          <li>
            <IconUsers size={16} /> Tối đa {room.maxGuests} khách
          </li>
          <li>
            <IconArea size={16} /> {room.size} m²
          </li>
          <li>
            <IconBed size={16} /> {room.bed}
          </li>
        </ul>

        <div className="room-card__footer">
          <div className="room-card__price">
            <span>Giá mỗi đêm</span>
            <strong>{formatCurrency(room.price)}</strong>
          </div>
          <Link to={detailUrl} className="btn btn--primary btn--sm room-card__cta">
            Xem chi tiết <IconArrowRight size={16} />
          </Link>
        </div>
      </div>
    </article>
  );
}
