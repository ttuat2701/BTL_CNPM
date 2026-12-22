import { Link } from 'react-router-dom';
import { IconArrowRight, IconHome } from '../components/Icons';

export default function NotFoundPage() {
  return (
    <section className="not-found-page">
      <div className="container not-found-page__inner">
        <span className="not-found-page__code">404</span>
        <span className="eyebrow">Không tìm thấy trang</span>
        <h1>Trang bạn đang tìm kiếm không tồn tại</h1>
        <p>Đường dẫn có thể đã thay đổi hoặc bị xóa. Hãy trở về trang chủ để tiếp tục khám phá Mộc Lan Grand.</p>
        <div className="not-found-page__actions">
          <Link to="/" className="btn btn--primary btn--lg">
            <IconHome size={18} /> Về trang chủ
          </Link>
          <Link to="/rooms" className="btn btn--outline btn--lg">
            Xem danh sách phòng <IconArrowRight size={18} />
          </Link>
        </div>
      </div>
    </section>
  );
}
