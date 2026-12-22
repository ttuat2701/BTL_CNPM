import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getInitials } from '../utils/format';
import Logo from './Logo';
import { IconLogout, IconMapPin, IconMenu, IconPhone, IconShield, IconX } from './Icons';

const NAV_ITEMS = [
  { label: 'Trang chủ', to: '/', end: true },
  { label: 'Phòng và Suite', to: '/rooms' },
  { label: 'Tiện ích', to: '/#tien-ich' },
  { label: 'Ưu đãi', to: '/#uu-dai' },
  { label: 'Liên hệ', to: '/#lien-he' }
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, isAdmin, logout } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search, location.hash]);

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    logout();
    closeMenu();
    notify('Bạn đã đăng xuất khỏi tài khoản.', 'info');
    navigate('/');
  };

  const renderNavLinks = (mobile = false) =>
    NAV_ITEMS.map((item) =>
      item.end ? (
        <NavLink
          key={item.to}
          to={item.to}
          end
          onClick={mobile ? closeMenu : undefined}
          className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}
        >
          {item.label}
        </NavLink>
      ) : item.to.startsWith('/#') ? (
        <Link key={item.to} to={item.to} onClick={mobile ? closeMenu : undefined} className="nav-link">
          {item.label}
        </Link>
      ) : (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={mobile ? closeMenu : undefined}
          className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}
        >
          {item.label}
        </NavLink>
      )
    );

  return (
    <div className="site-header-wrap">
      <div className="topbar">
        <div className="container topbar__inner">
          <span className="topbar__item">
            <IconPhone size={14} /> Hotline đặt phòng: <a href="tel:02583888999">0258 3888 999</a>
          </span>
          <span className="topbar__promo">Ưu đãi đặt trực tiếp — Giảm đến 15% cho kỳ nghỉ cao cấp</span>
          <span className="topbar__item topbar__address">
            <IconMapPin size={14} /> 128 Trần Phú, Nha Trang
          </span>
        </div>
      </div>

      <header className="site-header">
        <div className="container site-header__inner">
          <Logo />

          <nav className="main-nav" aria-label="Điều hướng chính">
            {renderNavLinks(false)}
          </nav>

          <div className="header-actions">
            {user ? (
              <>
                <Link to="/profile" className="header-user">
                  <span className="avatar avatar--sm">{getInitials(user.name)}</span>
                  <span className="header-user__text">
                    <small>Xin chào,</small>
                    <strong>{user.name}</strong>
                  </span>
                </Link>
                {isAdmin ? (
                  <Link to="/admin" className="btn btn--gold btn--sm header-admin">
                    <IconShield size={16} /> Quản trị
                  </Link>
                ) : null}
                <button type="button" className="icon-btn header-logout" onClick={handleLogout} aria-label="Đăng xuất" title="Đăng xuất">
                  <IconLogout size={19} />
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn--ghost btn--sm">
                  Đăng nhập
                </Link>
                <Link to="/register" className="btn btn--primary btn--sm">
                  Đăng ký
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="menu-toggle"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <IconX size={24} /> : <IconMenu size={24} />}
          </button>
        </div>

        <div className={`mobile-panel${menuOpen ? ' is-open' : ''}`}>
          <nav className="mobile-panel__nav" aria-label="Điều hướng di động">
            {renderNavLinks(true)}
          </nav>
          <div className="mobile-panel__actions">
            {user ? (
              <>
                <Link to="/profile" className="mobile-user" onClick={closeMenu}>
                  <span className="avatar avatar--sm">{getInitials(user.name)}</span>
                  <span>
                    <strong>{user.name}</strong>
                    <small>{user.email}</small>
                  </span>
                </Link>
                <div className="mobile-panel__buttons">
                  {isAdmin ? (
                    <Link to="/admin" className="btn btn--gold btn--sm" onClick={closeMenu}>
                      <IconShield size={16} /> Trang quản trị
                    </Link>
                  ) : null}
                  <button type="button" className="btn btn--outline-light btn--sm" onClick={handleLogout}>
                    <IconLogout size={16} /> Đăng xuất
                  </button>
                </div>
              </>
            ) : (
              <div className="mobile-panel__buttons">
                <Link to="/login" className="btn btn--gold btn--sm" onClick={closeMenu}>
                  Đăng nhập
                </Link>
                <Link to="/register" className="btn btn--outline-light btn--sm" onClick={closeMenu}>
                  Đăng ký
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>
    </div>
  );
}
