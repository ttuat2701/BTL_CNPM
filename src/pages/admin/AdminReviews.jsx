import { useCallback, useEffect, useMemo, useState } from 'react';
import Modal from '../../components/Modal';
import RatingStars from '../../components/RatingStars';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateBlocks';
import {
  IconAlert,
  IconMessage,
  IconSearch,
  IconStar,
  IconTrash
} from '../../components/Icons';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import { formatDate, getInitials } from '../../utils/format';

const RATING_FILTERS = [
  { id: 'all', label: 'Tất cả' },
  { id: '5', label: '5 sao' },
  { id: '4', label: '4 sao' },
  { id: '3', label: '3 sao' },
  { id: '2', label: '2 sao' },
  { id: '1', label: '1 sao' }
];

export default function AdminReviews() {
  const { notify } = useToast();
  const [reviews, setReviews] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [ratingFilter, setRatingFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [reviewList, roomList] = await Promise.all([api.getReviews(), api.getRooms()]);
      setReviews(reviewList);
      setRooms(roomList);
    } catch (loadError) {
      setError(loadError.message || 'Không thể tải danh sách đánh giá.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const roomMap = useMemo(() => {
    const map = new Map();
    rooms.forEach((room) => map.set(Number(room.id), room));
    return map;
  }, [rooms]);

  const stats = useMemo(() => {
    const total = reviews.length;
    const average = total > 0 ? reviews.reduce((sum, review) => sum + (Number(review.rating) || 0), 0) / total : 0;
    const distribution = [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: reviews.filter((review) => Number(review.rating) === star).length
    }));
    const roomIds = new Set(reviews.map((review) => Number(review.roomId)));
    const lowRatings = reviews.filter((review) => Number(review.rating) <= 2).length;
    return {
      total,
      average: Math.round(average * 10) / 10,
      distribution,
      roomsReviewed: roomIds.size,
      lowRatings
    };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return [...reviews]
      .filter((review) => {
        if (ratingFilter !== 'all' && Number(review.rating) !== Number(ratingFilter)) return false;
        if (!keyword) return true;
        const room = roomMap.get(Number(review.roomId));
        return [review.userName, review.comment, room?.name].join(' ').toLowerCase().includes(keyword);
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [reviews, ratingFilter, search, roomMap]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setActionBusy(true);
    try {
      await api.deleteReview(deleteTarget.id);
      setReviews((current) => current.filter((review) => Number(review.id) !== Number(deleteTarget.id)));
      notify(`Đã xóa đánh giá của ${deleteTarget.userName}.`, 'success');
      setDeleteTarget(null);
    } catch (deleteError) {
      notify(deleteError.message || 'Không thể xóa đánh giá.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  if (loading) return <LoadingState label="Đang tải danh sách đánh giá..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="admin-reviews">
      <div className="admin-page-head">
        <div>
          <h2>Quản lý đánh giá khách hàng</h2>
          <p>Theo dõi chất lượng cảm nhận của khách hàng về từng hạng phòng và xóa các đánh giá không phù hợp khi cần.</p>
        </div>
      </div>

      <div className="reviews-admin-overview">
        <div className="mini-stat-grid mini-stat-grid--reviews">
          <div className="mini-stat">
            <span>Tổng đánh giá</span>
            <strong>{stats.total}</strong>
          </div>
          <div className="mini-stat">
            <span>Điểm trung bình</span>
            <strong>{stats.total > 0 ? stats.average.toFixed(1) : '--'} / 5</strong>
          </div>
          <div className="mini-stat">
            <span>Phòng có đánh giá</span>
            <strong>
              {stats.roomsReviewed} / {rooms.length}
            </strong>
          </div>
          <div className="mini-stat">
            <span>Đánh giá từ 2 sao trở xuống</span>
            <strong>{stats.lowRatings}</strong>
          </div>
        </div>

        <div className="admin-card rating-distribution-card">
          <div className="admin-card__head">
            <div>
              <h2>Phân bố số sao</h2>
              <p>Tỷ lệ đánh giá theo từng mức sao</p>
            </div>
          </div>
          <div className="rating-distribution">
            {stats.distribution.map((item) => {
              const percent = stats.total > 0 ? Math.round((item.count / stats.total) * 100) : 0;
              return (
                <button
                  key={item.star}
                  type="button"
                  className={`rating-distribution__row${ratingFilter === String(item.star) ? ' is-active' : ''}`}
                  onClick={() => setRatingFilter(ratingFilter === String(item.star) ? 'all' : String(item.star))}
                >
                  <span className="rating-distribution__star">
                    {item.star} <IconStar size={13} />
                  </span>
                  <div className="rating-distribution__track">
                    <div className="rating-distribution__fill" style={{ width: `${percent}%` }} />
                  </div>
                  <span className="rating-distribution__count">
                    {item.count} ({percent}%)
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-toolbar admin-toolbar--stack">
          <div className="status-tabs">
            {RATING_FILTERS.map((item) => {
              const count =
                item.id === 'all' ? reviews.length : reviews.filter((review) => Number(review.rating) === Number(item.id)).length;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={ratingFilter === item.id ? 'is-active' : ''}
                  onClick={() => setRatingFilter(item.id)}
                >
                  {item.label} <span>{count}</span>
                </button>
              );
            })}
          </div>
          <div className="admin-toolbar__filters">
            <div className="input-with-icon admin-toolbar__search">
              <IconSearch size={17} />
              <input
                type="search"
                className="input"
                placeholder="Tìm theo tên khách, nội dung đánh giá hoặc tên phòng..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>
        </div>

        {filteredReviews.length === 0 ? (
          <EmptyState
            icon={<IconMessage size={30} />}
            title="Không có đánh giá phù hợp"
            description="Thử chọn mức sao khác hoặc xóa từ khóa tìm kiếm."
            action={
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => {
                  setRatingFilter('all');
                  setSearch('');
                }}
              >
                Xóa bộ lọc
              </button>
            }
          />
        ) : (
          <div className="review-admin-list">
            {filteredReviews.map((review) => {
              const room = roomMap.get(Number(review.roomId));
              const rating = Number(review.rating) || 0;
              return (
                <article className="review-admin-card" key={review.id}>
                  <div className="review-admin-card__head">
                    <div className="review-admin-card__user">
                      <span className="avatar avatar--sm">{getInitials(review.userName)}</span>
                      <div>
                        <strong>{review.userName}</strong>
                        <span>Đánh giá lúc {formatDate(review.createdAt)}</span>
                      </div>
                    </div>
                    <div className="review-admin-card__rating">
                      <RatingStars value={rating} size={16} />
                      <span className={`badge badge--${rating >= 4 ? 'active' : rating === 3 ? 'pending' : 'cancelled'}`}>
                        {rating} sao
                      </span>
                    </div>
                  </div>

                  <p className="review-admin-card__comment">{review.comment}</p>

                  <div className="review-admin-card__foot">
                    <div className="review-admin-card__room">
                      <span>Phòng được đánh giá</span>
                      {room ? (
                        <div>
                          <img src={room.images?.[0] || '/images/banners/rooms-banner.jpg'} alt={room.name} />
                          <div>
                            <strong>{room.name}</strong>
                            <small>
                              {room.type} • {room.floor}
                            </small>
                          </div>
                        </div>
                      ) : (
                        <strong>Phòng #{review.roomId} (đã xóa)</strong>
                      )}
                    </div>
                    <button
                      type="button"
                      className="btn btn--danger-outline btn--sm"
                      onClick={() => setDeleteTarget(review)}
                    >
                      <IconTrash size={15} /> Xóa đánh giá
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {filteredReviews.length > 0 ? (
          <div className="table-foot">
            Hiển thị <strong>{filteredReviews.length}</strong> / {reviews.length} đánh giá
          </div>
        ) : null}
      </div>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!actionBusy) setDeleteTarget(null);
        }}
        title="Xác nhận xóa đánh giá"
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setDeleteTarget(null)} disabled={actionBusy}>
              Giữ lại
            </button>
            <button type="button" className="btn btn--danger" onClick={handleDelete} disabled={actionBusy}>
              {actionBusy ? 'Đang xóa...' : 'Xóa đánh giá'}
            </button>
          </>
        }
      >
        {deleteTarget ? (
          <div className="confirm-body">
            <span className="confirm-icon confirm-icon--danger">
              <IconAlert size={26} />
            </span>
            <p>
              Bạn có chắc muốn xóa đánh giá <strong>{deleteTarget.rating} sao</strong> của <strong>{deleteTarget.userName}</strong>?
            </p>
            <blockquote className="confirm-quote">“{deleteTarget.comment}”</blockquote>
            <p className="confirm-note">
              Đánh giá sẽ bị xóa khỏi db.json và điểm trung bình của phòng sẽ được tính lại ngay lập tức.
            </p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
