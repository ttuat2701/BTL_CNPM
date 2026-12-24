import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import SearchBar from '../components/SearchBar';
import RoomCard from '../components/RoomCard';
import RatingStars from '../components/RatingStars';
import { ErrorState, RoomCardSkeleton } from '../components/StateBlocks';
import {
  IconArrowRight,
  IconBed,
  IconCar,
  IconCheck,
  IconClock,
  IconCoffee,
  IconCopy,
  IconQuote,
  IconSparkles,
  IconStar,
  IconWaves,
  IconWifi
} from '../components/Icons';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { describeVoucher, getRoomRating } from '../utils/booking';
import { formatCurrency, formatDate, getInitials, todayISO } from '../utils/format';

const HOTEL_AMENITIES = [
  {
    icon: IconWaves,
    title: 'Hồ bơi vô cực',
    description: 'Hòa mình vào làn nước xanh trong với tầm nhìn ôm trọn vịnh Nha Trang.',
    image: '/images/banners/pool.jpg'
  },
  {
    icon: IconSparkles,
    title: 'Spa và Wellness',
    description: 'Liệu trình chăm sóc chuyên sâu, đưa giác quan về trạng thái cân bằng.',
    image: '/images/banners/spa.jpg'
  },
  {
    icon: IconCoffee,
    title: 'Nhà hàng và Lounge',
    description: 'Tinh hoa ẩm thực Việt và quốc tế trong không gian ngắm hoàng hôn.',
    image: '/images/banners/dining.jpg'
  },
  {
    icon: IconCar,
    title: 'Đưa đón sân bay',
    description: 'Xe riêng đón tận nơi, khởi đầu kỳ nghỉ thật nhẹ nhàng và trọn vẹn.',
    image: '/images/banners/shuttle.jpg'
  }
];

const EXTRA_AMENITIES = [
  { icon: IconWifi, label: 'Wifi tốc độ cao toàn khu' },
  { icon: IconClock, label: 'Lễ tân hỗ trợ 24/7' },
  { icon: IconSparkles, label: 'Phòng gym và yoga' },
  { icon: IconCar, label: 'Bãi đỗ xe miễn phí' }
];

export default function HomePage() {
  const { notify } = useToast();
  const [rooms, setRooms] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [roomList, reviewList, voucherList] = await Promise.all([api.getRooms(), api.getReviews(), api.getVouchers()]);
      setRooms(roomList);
      setReviews(reviewList);
      setVouchers(voucherList);
    } catch (loadError) {
      setError(loadError.message || 'Không thể tải dữ liệu trang chủ.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeRooms = rooms.filter((room) => room.status === 'Hoạt động');
  const featuredRooms = activeRooms.filter((room) => room.featured).slice(0, 6);
  const today = todayISO();
  const activeVouchers = vouchers.filter(
    (voucher) =>
      voucher.active &&
      (!voucher.expiryDate || voucher.expiryDate >= today) &&
      (voucher.quantity === undefined || Number(voucher.used || 0) < Number(voucher.quantity))
  );
  const testimonials = [...reviews]
    .sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0) || new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 3);

  const handleCopyVoucher = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      notify(`Đã sao chép mã ưu đãi ${code}.`, 'success');
    } catch (copyError) {
      notify(`Mã ưu đãi của bạn: ${code}`, 'info');
    }
  };

  const roomName = (roomId) => rooms.find((room) => Number(room.id) === Number(roomId))?.name || 'Mộc Lan Grand';

  return (
    <div className="home-page">
      <section className="hero">
        <div className="hero__bg">
          <img src="/images/banners/hero.jpg" alt="Khu nghỉ dưỡng Mộc Lan Grand về đêm bên hồ bơi" />
        </div>
        <div className="hero__overlay" />
        <div className="container hero__inner">
          <div className="hero__content">
            <span className="eyebrow eyebrow--light">Khu nghỉ dưỡng ven biển Nha Trang</span>
            <h1>
              Nơi mỗi kỳ nghỉ trở thành <em>một kiệt tác</em>
            </h1>
            <p className="hero__lead">
              Thức dậy bên tiếng sóng, tận hưởng dịch vụ tận tâm và lưu giữ những khoảnh khắc đáng nhớ tại Mộc Lan Grand —
              viên ngọc giữa lòng vịnh biển.
            </p>
            <div className="hero__badges">
              <span>
                <IconStar size={15} /> 4.9/5 từ hơn 2.400 lượt đánh giá
              </span>
              <span>
                <IconCheck size={16} /> Bãi biển riêng và hồ bơi vô cực
              </span>
              <span>
                <IconCheck size={16} /> Lễ tân phục vụ 24/7
              </span>
            </div>
          </div>
        </div>
        <div className="hero__search">
          <SearchBar />
        </div>
      </section>

      <section className="home-intro">
        <div className="container home-intro__grid">
          <div>
            <span className="eyebrow">Chào mừng đến Mộc Lan Grand</span>
            <h2>
              Sự sang trọng tinh tế, <em>đậm chất Việt</em>
            </h2>
          </div>
          <div className="home-intro__text">
            <p>
              Tọa lạc trên cung đường biển đẹp nhất Nha Trang, Mộc Lan Grand kết hợp kiến trúc Đông Dương thanh lịch với
              tiện nghi nghỉ dưỡng hiện đại. Mỗi phòng nghỉ là một không gian riêng tư, mỗi trải nghiệm là một câu chuyện
              được chăm chút bởi đội ngũ tận tâm.
            </p>
            <div className="stats-row">
              <div className="stat-item">
                <strong>120+</strong>
                <span>Phòng và Villa</span>
              </div>
              <div className="stat-item">
                <strong>5</strong>
                <span>Hạng phòng sang trọng</span>
              </div>
              <div className="stat-item">
                <strong>15+</strong>
                <span>Tiện ích nghỉ dưỡng</span>
              </div>
              <div className="stat-item">
                <strong>24/7</strong>
                <span>Lễ tân và hỗ trợ</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--tight-top" id="phong-noi-bat">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Lưu trú thượng hạng</span>
              <h2>Phòng nổi bật được yêu thích</h2>
              <p>Khám phá những không gian được đặt nhiều nhất, nơi từng chi tiết đều được chăm chút cho giấc ngủ và sự thư thái của bạn.</p>
            </div>
            <Link to="/rooms" className="btn btn--outline">
              Xem tất cả phòng <IconArrowRight size={17} />
            </Link>
          </div>

          {loading ? (
            <div className="rooms-grid rooms-grid--three">
              {[1, 2, 3].map((item) => (
                <RoomCardSkeleton key={item} />
              ))}
            </div>
          ) : error ? (
            <ErrorState message={error} onRetry={loadData} />
          ) : (
            <div className="rooms-grid rooms-grid--three">
              {featuredRooms.map((room) => {
                const rating = getRoomRating(room.id, reviews);
                return <RoomCard key={room.id} room={room} rating={rating.average} reviewCount={rating.count} />;
              })}
            </div>
          )}
        </div>
      </section>

      <section className="section section--navy amenities-section" id="tien-ich">
        <div className="container">
          <div className="section-head section-head--light">
            <div>
              <span className="eyebrow eyebrow--light">Tiện ích khách sạn</span>
              <h2>Tận hưởng từng khoảnh khắc nghỉ dưỡng</h2>
              <p>Từ hồ bơi vô cực đón bình minh đến liệu trình spa thư giãn, mọi tiện ích đều được thiết kế để kỳ nghỉ của bạn thêm trọn vẹn.</p>
            </div>
          </div>

          <div className="amenities-grid">
            {HOTEL_AMENITIES.map((amenity) => {
              const IconComponent = amenity.icon;
              return (
                <article className="amenity-card" key={amenity.title}>
                  <img src={amenity.image} alt={amenity.title} loading="lazy" />
                  <div className="amenity-card__shade" />
                  <div className="amenity-card__content">
                    <span className="amenity-card__icon">
                      <IconComponent size={22} />
                    </span>
                    <h3>{amenity.title}</h3>
                    <p>{amenity.description}</p>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="amenity-extras">
            {EXTRA_AMENITIES.map((item) => {
              const IconComponent = item.icon;
              return (
                <span key={item.label}>
                  <IconComponent size={18} /> {item.label}
                </span>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section offers-section" id="uu-dai">
        <div className="container">
          <div className="section-head section-head--center">
            <div>
              <span className="eyebrow">Ưu đãi đặc biệt</span>
              <h2>Đặc quyền dành riêng cho bạn</h2>
              <p>Đặt phòng trực tiếp trên website để tận hưởng mức giá tốt nhất cùng những ưu đãi giới hạn trong tháng.</p>
            </div>
          </div>

          {loading ? (
            <div className="offer-grid">
              {[1, 2, 3].map((item) => (
                <div className="offer-card offer-card--skeleton" key={item}>
                  <div className="skeleton skeleton--line skeleton--w40" />
                  <div className="skeleton skeleton--line skeleton--w80" />
                  <div className="skeleton skeleton--line skeleton--w60" />
                </div>
              ))}
            </div>
          ) : activeVouchers.length === 0 ? (
            <p className="offers-empty">Các ưu đãi mới đang được chuẩn bị. Vui lòng quay lại sớm nhé!</p>
          ) : (
            <div className="offer-grid">
              {activeVouchers.map((voucher) => (
                <article className="offer-card" key={voucher.id}>
                  <div className="offer-card__top">
                    <div className="offer-card__value">
                      {voucher.type === 'percent' ? (
                        <>
                          <strong>{voucher.value}%</strong>
                          <span>Giảm giá</span>
                        </>
                      ) : (
                        <>
                          <strong>{formatCurrency(voucher.value)}</strong>
                          <span>Giảm ngay</span>
                        </>
                      )}
                    </div>
                    <span className="offer-card__tag">{voucher.type === 'percent' ? 'Ưu đãi phần trăm' : 'Ưu đãi tiền mặt'}</span>
                  </div>
                  <h3>{describeVoucher(voucher)}</h3>
                  <p>{voucher.description}</p>
                  <div className="offer-card__meta">
                    <span>Đơn tối thiểu {formatCurrency(voucher.minOrder)}</span>
                    <span>Hạn dùng {formatDate(voucher.expiryDate)}</span>
                  </div>
                  <div className="offer-card__code">
                    <span>{voucher.code}</span>
                    <button type="button" className="btn btn--primary btn--sm" onClick={() => handleCopyVoucher(voucher.code)}>
                      <IconCopy size={15} /> Sao chép mã
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section testimonials-section" id="danh-gia">
        <div className="container">
          <div className="section-head section-head--center">
            <div>
              <span className="eyebrow">Cảm nhận khách hàng</span>
              <h2>Những câu chuyện từ kỳ nghỉ của bạn</h2>
              <p>Sự hài lòng của mỗi vị khách là thước đo giá trị mà chúng tôi theo đuổi mỗi ngày.</p>
            </div>
          </div>

          {loading ? (
            <div className="testimonial-grid">
              {[1, 2, 3].map((item) => (
                <div className="testimonial-card testimonial-card--skeleton" key={item}>
                  <div className="skeleton skeleton--line skeleton--w40" />
                  <div className="skeleton skeleton--line skeleton--w90" />
                  <div className="skeleton skeleton--line skeleton--w70" />
                </div>
              ))}
            </div>
          ) : (
            <div className="testimonial-grid">
              {testimonials.map((review) => (
                <article className="testimonial-card" key={review.id}>
                  <IconQuote size={34} className="testimonial-card__quote" />
                  <RatingStars value={review.rating} size={16} />
                  <p className="testimonial-card__comment">“{review.comment}”</p>
                  <div className="testimonial-card__author">
                    <span className="avatar">{getInitials(review.userName)}</span>
                    <div>
                      <strong>{review.userName}</strong>
                      <span>
                        {roomName(review.roomId)} • {formatDate(review.createdAt)}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="cta-banner">
        <div className="cta-banner__bg">
          <img src="/images/banners/rooms-banner.jpg" alt="Hồ bơi Mộc Lan Grand về đêm" loading="lazy" />
        </div>
        <div className="cta-banner__overlay" />
        <div className="container cta-banner__inner">
          <div>
            <span className="eyebrow eyebrow--light">Kỳ nghỉ của bạn đang chờ</span>
            <h2>
              Sẵn sàng cho một kỳ nghỉ <em>khó quên?</em>
            </h2>
            <p>Đặt phòng trực tuyến ngay hôm nay để nhận ưu đãi tốt nhất và giữ chỗ cho khoảng thời gian đáng nhớ bên những người thân yêu.</p>
          </div>
          <Link to="/rooms" className="btn btn--gold btn--lg">
            <IconBed size={19} /> Khám phá phòng ngay
          </Link>
        </div>
      </section>
    </div>
  );
}
