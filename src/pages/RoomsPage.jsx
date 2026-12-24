import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import RoomCard from '../components/RoomCard';
import { EmptyState, ErrorState, RoomCardSkeleton } from '../components/StateBlocks';
import {
  IconBed,
  IconCalendar,
  IconChevronDown,
  IconFilter,
  IconRotate,
  IconSearch,
  IconSliders,
  IconUsers,
  IconX
} from '../components/Icons';
import { api } from '../services/api';
import {
  FILTER_AMENITIES,
  ROOM_TYPES,
  findConflictingBooking,
  formatGuests,
  getRoomRating,
  roomPassesGuestFilter,
  validateStayDates
} from '../utils/booking';
import { addDays, formatCurrency, formatDate, todayISO } from '../utils/format';

const SORT_OPTIONS = [
  { value: 'featured', label: 'Phòng nổi bật' },
  { value: 'price-asc', label: 'Giá thấp đến cao' },
  { value: 'price-desc', label: 'Giá cao đến thấp' },
  { value: 'rating-desc', label: 'Đánh giá cao nhất' }
];

const PRICE_RANGES = [
  { label: 'Dưới 1,5 triệu', min: '', max: '1500000' },
  { label: '1,5 – 2,5 triệu', min: '1500000', max: '2500000' },
  { label: '2,5 – 4 triệu', min: '2500000', max: '4000000' },
  { label: 'Trên 4 triệu', min: '4000000', max: '' }
];

export default function RoomsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const today = todayISO();
  const checkIn = searchParams.get('checkIn') || '';
  const checkOut = searchParams.get('checkOut') || '';
  const adults = Number(searchParams.get('adults') || 0);
  const children = Number(searchParams.get('children') || 0);
  const capacity = Number(searchParams.get('capacity') || 0);
  const keyword = searchParams.get('q') || '';
  const sort = searchParams.get('sort') || 'featured';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const hideUnavailable = searchParams.get('hideUnavailable') === '1';
  const typesParam = searchParams.get('types') || searchParams.get('type') || '';
  const amenitiesParam = searchParams.get('amenities') || '';
  const selectedTypes = useMemo(() => typesParam.split(',').filter(Boolean), [typesParam]);
  const selectedAmenities = useMemo(() => amenitiesParam.split(',').filter(Boolean), [amenitiesParam]);

  const dateError = checkIn || checkOut ? validateStayDates(checkIn, checkOut) : '';
  const hasValidStay = Boolean(checkIn && checkOut) && !dateError;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [roomList, bookingList, reviewList] = await Promise.all([api.getRooms(), api.getBookings(), api.getReviews()]);
      setRooms(roomList);
      setBookings(bookingList);
      setReviews(reviewList);
    } catch (loadError) {
      setError(loadError.message || 'Không thể tải danh sách phòng.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!hasValidStay) return undefined;
    let active = true;
    setRefreshing(true);
    api
      .getBookings()
      .then((freshBookings) => {
        if (active) setBookings(freshBookings);
      })
      .catch(() => null)
      .finally(() => {
        if (active) setRefreshing(false);
      });
    return () => {
      active = false;
    };
  }, [checkIn, checkOut, hasValidStay]);

  const updateParams = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value === '' || value === null || value === undefined) {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
    });
    setSearchParams(next);
  };

  const toggleType = (type) => {
    const next = selectedTypes.includes(type) ? selectedTypes.filter((item) => item !== type) : [...selectedTypes, type];
    const updates = { types: next.join(','), type: null };
    updateParams(updates);
  };

  const toggleAmenity = (amenity) => {
    const next = selectedAmenities.includes(amenity)
      ? selectedAmenities.filter((item) => item !== amenity)
      : [...selectedAmenities, amenity];
    updateParams({ amenities: next.join(',') });
  };

  const handleCheckInChange = (value) => {
    const updates = { checkIn: value };
    if (value && (!checkOut || checkOut <= value)) updates.checkOut = addDays(value, 1);
    updateParams(updates);
  };

  const handleReset = () => {
    setSearchParams(new URLSearchParams());
    setFiltersOpen(false);
  };

  const minPriceNumber = Number(minPrice) || 0;
  const maxPriceNumber = Number(maxPrice) || 0;

  const activeRooms = rooms.filter((room) => room.status === 'Hoạt động');

  const filteredRooms = activeRooms.filter((room) => {
    const searchText = keyword.trim().toLowerCase();
    if (searchText) {
      const haystack = [room.name, room.type, room.shortDescription, room.description, room.bed, room.view, room.floor]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(searchText)) return false;
    }
    if (selectedTypes.length > 0 && !selectedTypes.includes(room.type)) return false;
    if (minPriceNumber > 0 && Number(room.price) < minPriceNumber) return false;
    if (maxPriceNumber > 0 && Number(room.price) > maxPriceNumber) return false;
    if (capacity > 0 && Number(room.maxGuests) < capacity) return false;
    if ((adults > 0 || children > 0) && !roomPassesGuestFilter(room, adults, children)) return false;
    if (selectedAmenities.length > 0 && !selectedAmenities.every((amenity) => (room.amenities || []).includes(amenity))) {
      return false;
    }
    return true;
  });

  const getAvailability = (roomId) => {
    if (!hasValidStay) return null;
    return findConflictingBooking(roomId, checkIn, checkOut, bookings);
  };

  let visibleRooms = filteredRooms;
  if (hasValidStay && hideUnavailable) {
    visibleRooms = filteredRooms.filter((room) => !getAvailability(room.id));
  }

  const sortedRooms = [...visibleRooms].sort((a, b) => {
    if (hasValidStay) {
      const unavailableDiff = Number(Boolean(getAvailability(a.id))) - Number(Boolean(getAvailability(b.id)));
      if (unavailableDiff !== 0) return unavailableDiff;
    }
    if (sort === 'price-asc') return Number(a.price) - Number(b.price);
    if (sort === 'price-desc') return Number(b.price) - Number(a.price);
    if (sort === 'rating-desc') {
      const ratingA = getRoomRating(a.id, reviews);
      const ratingB = getRoomRating(b.id, reviews);
      return ratingB.average - ratingA.average || ratingB.count - ratingA.count || Number(a.price) - Number(b.price);
    }
    return Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || Number(a.price) - Number(b.price);
  });

  const availableCount = hasValidStay
    ? filteredRooms.filter((room) => !getAvailability(room.id)).length
    : filteredRooms.length;

  const detailQuery = useMemo(() => {
    const params = new URLSearchParams();
    if (hasValidStay) {
      params.set('checkIn', checkIn);
      params.set('checkOut', checkOut);
      if (adults > 0) params.set('adults', String(adults));
      params.set('children', String(children));
    }
    return params.toString();
  }, [hasValidStay, checkIn, checkOut, adults, children]);

  const hasActiveFilters = Array.from(searchParams.keys()).length > 0;
  const priceMatches = (range) => String(minPrice) === range.min && String(maxPrice) === range.max;

  return (
    <div className="rooms-page">
      <section className="page-banner">
        <img src="/images/banners/rooms-banner.jpg" alt="Khu vực hồ bơi Mộc Lan Grand" />
        <div className="page-banner__overlay" />
        <div className="container page-banner__content">
          <nav className="breadcrumb" aria-label="Đường dẫn">
            <Link to="/">Trang chủ</Link>
            <span>/</span>
            <span>Phòng và Suite</span>
          </nav>
          <h1>Phòng và Suite</h1>
          <p>Khám phá bộ sưu tập phòng nghỉ được thiết kế riêng cho từng nhịp sống — từ ấm cúng, lãng mạn đến xa hoa bậc nhất.</p>
        </div>
      </section>

      <section className="section rooms-section">
        <div className="container">
          <div className="rooms-layout">
            <aside className={`rooms-sidebar${filtersOpen ? ' is-open' : ''}`} aria-label="Bộ lọc phòng">
              <div className="filter-card">
                <div className="filter-card__head">
                  <h2>
                    <IconSliders size={19} /> Bộ lọc tìm phòng
                  </h2>
                  <button type="button" className="icon-btn filter-card__close" onClick={() => setFiltersOpen(false)} aria-label="Đóng bộ lọc">
                    <IconX size={20} />
                  </button>
                </div>

                <div className="filter-group">
                  <label className="filter-label" htmlFor="filter-keyword">
                    Tìm kiếm
                  </label>
                  <div className="input-with-icon">
                    <IconSearch size={17} />
                    <input
                      id="filter-keyword"
                      type="search"
                      className="input"
                      placeholder="Tên phòng, tiện ích, view..."
                      value={keyword}
                      onChange={(event) => updateParams({ q: event.target.value })}
                    />
                  </div>
                </div>

                <div className="filter-group">
                  <span className="filter-label">
                    <IconCalendar size={15} /> Lịch lưu trú
                  </span>
                  <div className="filter-dates">
                    <div>
                      <label htmlFor="filter-checkin">Nhận phòng</label>
                      <input
                        id="filter-checkin"
                        type="date"
                        className="input"
                        value={checkIn}
                        min={today}
                        onChange={(event) => handleCheckInChange(event.target.value)}
                      />
                    </div>
                    <div>
                      <label htmlFor="filter-checkout">Trả phòng</label>
                      <input
                        id="filter-checkout"
                        type="date"
                        className="input"
                        value={checkOut}
                        min={checkIn ? addDays(checkIn, 1) : addDays(today, 1)}
                        onChange={(event) => updateParams({ checkOut: event.target.value })}
                      />
                    </div>
                  </div>
                  {dateError ? (
                    <p className="filter-hint filter-hint--warning">{dateError}</p>
                  ) : hasValidStay ? (
                    <p className="filter-hint filter-hint--success">
                      Đang kiểm tra phòng trống từ {formatDate(checkIn)} đến {formatDate(checkOut)}.
                    </p>
                  ) : (
                    <p className="filter-hint">Chọn ngày để xem phòng còn trống theo lịch thực tế.</p>
                  )}
                  {(adults > 0 || children > 0) && hasValidStay ? (
                    <div className="filter-guest-tag">
                      <span>
                        <IconUsers size={14} /> {formatGuests(adults, children)}
                      </span>
                      <button type="button" onClick={() => updateParams({ adults: null, children: null })} aria-label="Bỏ lọc số khách">
                        <IconX size={14} />
                      </button>
                    </div>
                  ) : null}
                  {hasValidStay ? (
                    <label className="checkbox-row checkbox-row--compact">
                      <input
                        type="checkbox"
                        checked={hideUnavailable}
                        onChange={(event) => updateParams({ hideUnavailable: event.target.checked ? '1' : '' })}
                      />
                      <span>Ẩn phòng đã hết trong lịch này</span>
                    </label>
                  ) : null}
                </div>

                <div className="filter-group">
                  <span className="filter-label">Loại phòng</span>
                  <div className="check-list">
                    {ROOM_TYPES.map((type) => (
                      <label className="checkbox-row" key={type}>
                        <input type="checkbox" checked={selectedTypes.includes(type)} onChange={() => toggleType(type)} />
                        <span>{type}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="filter-group">
                  <span className="filter-label">Khoảng giá mỗi đêm</span>
                  <div className="price-inputs">
                    <div>
                      <label htmlFor="filter-min-price">Từ (₫)</label>
                      <input
                        id="filter-min-price"
                        type="number"
                        className="input"
                        min="0"
                        step="100000"
                        placeholder="0"
                        value={minPrice}
                        onChange={(event) => updateParams({ minPrice: event.target.value })}
                      />
                    </div>
                    <span>—</span>
                    <div>
                      <label htmlFor="filter-max-price">Đến (₫)</label>
                      <input
                        id="filter-max-price"
                        type="number"
                        className="input"
                        min="0"
                        step="100000"
                        placeholder="Không giới hạn"
                        value={maxPrice}
                        onChange={(event) => updateParams({ maxPrice: event.target.value })}
                      />
                    </div>
                  </div>
                  {minPriceNumber > 0 || maxPriceNumber > 0 ? (
                    <p className="filter-hint">
                      {minPriceNumber > 0 ? formatCurrency(minPriceNumber) : '0 ₫'} —{' '}
                      {maxPriceNumber > 0 ? formatCurrency(maxPriceNumber) : 'Không giới hạn'}
                    </p>
                  ) : null}
                  <div className="price-chips">
                    {PRICE_RANGES.map((range) => (
                      <button
                        key={range.label}
                        type="button"
                        className={`chip${priceMatches(range) ? ' is-active' : ''}`}
                        onClick={() => updateParams({ minPrice: range.min, maxPrice: range.max })}
                      >
                        {range.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="filter-group">
                  <label className="filter-label" htmlFor="filter-capacity">
                    Sức chứa tối thiểu
                  </label>
                  <div className="select-wrap">
                    <select
                      id="filter-capacity"
                      className="input"
                      value={capacity || ''}
                      onChange={(event) => updateParams({ capacity: event.target.value })}
                    >
                      <option value="">Không giới hạn</option>
                      {[1, 2, 3, 4, 5, 6].map((count) => (
                        <option key={count} value={count}>
                          {count === 6 ? 'Từ 6 khách' : `${count} khách`}
                        </option>
                      ))}
                    </select>
                    <IconChevronDown size={16} />
                  </div>
                </div>

                <div className="filter-group">
                  <span className="filter-label">Tiện ích phòng</span>
                  <div className="check-list check-list--two">
                    {FILTER_AMENITIES.map((amenity) => (
                      <label className="checkbox-row" key={amenity}>
                        <input
                          type="checkbox"
                          checked={selectedAmenities.includes(amenity)}
                          onChange={() => toggleAmenity(amenity)}
                        />
                        <span>{amenity}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <button type="button" className="btn btn--outline btn--block" onClick={handleReset} disabled={!hasActiveFilters}>
                  <IconRotate size={16} /> Xóa tất cả bộ lọc
                </button>
              </div>
            </aside>

            <div className="rooms-results">
              <div className="results-toolbar">
                <div className="results-toolbar__info">
                  <p>
                    Hiển thị <strong>{sortedRooms.length}</strong> phòng phù hợp
                    {hasValidStay ? (
                      <>
                        {' '}
                        • <strong className="text-success">{availableCount}</strong> còn trống cho {formatDate(checkIn)} –{' '}
                        {formatDate(checkOut)}
                      </>
                    ) : null}
                  </p>
                  {refreshing ? <span className="results-toolbar__refreshing">Đang cập nhật tình trạng phòng...</span> : null}
                </div>
                <div className="results-toolbar__actions">
                  <button type="button" className="btn btn--outline btn--sm filter-toggle" onClick={() => setFiltersOpen(true)}>
                    <IconFilter size={16} /> Bộ lọc
                  </button>
                  <div className="sort-control">
                    <label htmlFor="sort-rooms">Sắp xếp</label>
                    <div className="select-wrap">
                      <select
                        id="sort-rooms"
                        className="input"
                        value={sort}
                        onChange={(event) => updateParams({ sort: event.target.value === 'featured' ? '' : event.target.value })}
                      >
                        {SORT_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                      <IconChevronDown size={16} />
                    </div>
                  </div>
                </div>
              </div>

              {loading ? (
                <div className="rooms-grid rooms-grid--listing">
                  {[1, 2, 3, 4].map((item) => (
                    <RoomCardSkeleton key={item} />
                  ))}
                </div>
              ) : error ? (
                <ErrorState message={error} onRetry={loadData} />
              ) : sortedRooms.length === 0 ? (
                <EmptyState
                  icon={<IconBed size={30} />}
                  title="Chưa tìm thấy phòng phù hợp"
                  description="Hãy thử nới rộng khoảng giá, bỏ bớt tiện ích hoặc chọn khoảng ngày khác để xem thêm lựa chọn."
                  action={
                    <button type="button" className="btn btn--primary" onClick={handleReset}>
                      <IconRotate size={16} /> Xóa bộ lọc và xem tất cả
                    </button>
                  }
                />
              ) : (
                <div className="rooms-grid rooms-grid--listing">
                  {sortedRooms.map((room) => {
                    const rating = getRoomRating(room.id, reviews);
                    const conflict = getAvailability(room.id);
                    return (
                      <RoomCard
                        key={room.id}
                        room={room}
                        rating={rating.average}
                        reviewCount={rating.count}
                        unavailable={Boolean(conflict)}
                        queryString={detailQuery}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
