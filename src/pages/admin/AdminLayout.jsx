import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Logo from '../../components/Logo';
import {
  IconClipboard,
  IconDashboard,
  IconDoor,
  IconHome,
  IconLogout,
  IconMenu,
  IconMessage,
  IconTicket,
  IconUsers,
  IconX
} from '../../components/Icons';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getInitials } from '../../utils/format';

const ADMIN_NAV = [
  { to: '/admin', end: true, label: 'Tổng quan', icon: IconDashboard },
  { to: '/admin/rooms', label: 'Quản lý phòng', icon: IconDoor },
  { to: '/admin/bookings', label: 'Đơn đặt phòng', icon: IconClipboard },
  { to: '/admin/customers', label: 'Khách hàng', icon: IconUsers },
  { to: '/admin/vouchers', label: 'Mã giảm giá', icon: IconTicket },
  { to: '/admin/reviews', label: 'Đánh giá', icon: IconMessage }
];

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { notify } = useToast();

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  const current = ADMIN_NAV.find((item) => (item.end ? pathname === item.to : pathname.startsWith(item.to))) || ADMIN_NAV[0];
  const todayText = new Date().toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  const handleLogout = () => {
    logout();
    notify('Bạn đã đăng xuất khỏi trang quản trị.', 'info');
    navigate('/login');
  };

  return (
    <div className="admin-shell">
      <aside className={`admin-sidebar${sidebarOpen ? ' is-open' : ''}`}>
        <div className="admin-sidebar__brand">
          <Logo light to="/admin" />
          <button type="button" className="icon-btn admin-sidebar__close" onClick={() => setSidebarOpen(false)} aria-label="Đóng menu">
            <IconX size={20} />
          </button>
        </div>
        <p className="admin-sidebar__label">Không gian quản trị</p>
        <nav className="admin-nav" aria-label="Điều hướng quản trị">
          {ADMIN_NAV.map((item) => {
            const IconComponent = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `admin-nav__link${isActive ? ' is-active' : ''}`}
              >
                <IconComponent size={19} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
        <div className="admin-sidebar__footer">
          <Link to="/" className="admin-sidebar__home">
            <IconHome size={18} /> Về trang khách hàng
          </Link>
          <div className="admin-sidebar__user">
            <span className="avatar avatar--sm">{getInitials(user?.name)}</span>
            <div>
              <strong>{user?.name}</strong>
              <small>Quản trị viên</small>
            </div>
            <button type="button" className="icon-btn" onClick={handleLogout} aria-label="Đăng xuất" title="Đăng xuất">
              <IconLogout size={18} />
            </button>
          </div>
        </div>
      </aside>

      {sidebarOpen ? <div className="admin-sidebar-overlay" role="presentation" onClick={() => setSidebarOpen(false)} /> : null}

      <div className="admin-main">
        <header className="admin-topbar">
          <button type="button" className="icon-btn admin-topbar__menu" onClick={() => setSidebarOpen(true)} aria-label="Mở menu quản trị">
            <IconMenu size={22} />
          </button>
          <div>
            <h1>{current.label}</h1>
            <p>{todayText}</p>
          </div>
          <div className="admin-topbar__right">
            <Link to="/" className="btn btn--outline btn--sm">
              <IconHome size={16} /> Trang chủ
            </Link>
            <span className="avatar avatar--sm admin-topbar__avatar">{getInitials(user?.name)}</span>
          </div>
        </header>
        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
