import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import Logo from './Logo';
import { IconArrowRight, IconClock, IconMail, IconMapPin, IconPhone } from './Icons';

export default function Footer() {
  const [email, setEmail] = useState('');
  const { notify } = useToast();

  const handleSubscribe = (event) => {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      notify('Vui lòng nhập địa chỉ email hợp lệ để nhận ưu đãi.', 'error');
      return;
    }
    notify('Cảm ơn bạn! Ưu đãi mới nhất sẽ được gửi đến email của bạn.', 'success');
    setEmail('');
  };

  return (
    <footer id="lien-he" className="site-footer">
      <div className="container">
        <div className="site-footer__grid">
          <div className="site-footer__brand">
            <Logo light />
            <p>
              Mộc Lan Grand là khu nghỉ dưỡng ven biển mang tinh thần Việt sang trọng và hiếu khách. Chúng tôi kiến tạo những
              kỳ nghỉ trọn vẹn bằng sự tận tâm trong từng chi tiết.
            </p>
            <div className="site-footer__hours">
              <IconClock size={17} />
              <span>Nhận phòng từ 14:00 • Trả phòng trước 12:00</span>
            </div>
          </div>

          <div className="site-footer__col">
            <h4>Khám phá</h4>
            <ul className="site-footer__links">
              <li>
                <Link to="/">Trang chủ</Link>
              </li>
              <li>
                <Link to="/rooms">Phòng và Suite</Link>
              </li>
              <li>
                <Link to="/#tien-ich">Tiện ích khách sạn</Link>
              </li>
              <li>
                <Link to="/#uu-dai">Ưu đãi đặc biệt</Link>
              </li>
              <li>
                <Link to="/profile">Lịch sử đặt phòng</Link>
              </li>
            </ul>
          </div>

          <div className="site-footer__col">
            <h4>Liên hệ</h4>
            <ul className="site-footer__contact">
              <li>
                <IconMapPin size={17} />
                <span>128 Trần Phú, Phường Lộc Thọ, TP. Nha Trang, Khánh Hòa</span>
              </li>
              <li>
                <IconPhone size={17} />
                <a href="tel:02583888999">0258 3888 999</a>
              </li>
              <li>
                <IconMail size={17} />
                <a href="mailto:hello@moclangrand.vn">hello@moclangrand.vn</a>
              </li>
            </ul>
          </div>

          <div className="site-footer__col">
            <h4>Đăng ký nhận ưu đãi</h4>
            <p className="site-footer__newsletter-text">Nhận thông tin phòng mới và các chương trình ưu đãi giới hạn từ Mộc Lan Grand.</p>
            <form className="newsletter-form" onSubmit={handleSubscribe}>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Email của bạn"
                aria-label="Email nhận ưu đãi"
              />
              <button type="submit" aria-label="Đăng ký nhận ưu đãi">
                <IconArrowRight size={18} />
              </button>
            </form>
            <p className="site-footer__newsletter-note">Chúng tôi tôn trọng quyền riêng tư của bạn. Hủy đăng ký bất cứ lúc nào.</p>
          </div>
        </div>

        <div className="site-footer__bottom">
          <p>© 2026 Mộc Lan Grand Hotel &amp; Resort. Tất cả các quyền được bảo lưu.</p>
          <p>Website đặt phòng trực tuyến • Dữ liệu lưu trữ cục bộ bằng json-server</p>
        </div>
      </div>
    </footer>
  );
}
