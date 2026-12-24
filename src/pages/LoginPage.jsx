import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  IconAlert,
  IconArrowRight,
  IconChevronLeft,
  IconEye,
  IconEyeOff,
  IconLock,
  IconMail,
  IconShield
} from '../components/Icons';

function getSafeRedirect(value) {
  if (typeof value === 'string' && value.startsWith('/') && !value.startsWith('//')) return value;
  return '';
}

export default function LoginPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, login } = useAuth();
  const { notify } = useToast();

  const redirect = getSafeRedirect(searchParams.get('redirect') || '');
  const denied = searchParams.get('denied') === '1';
  const registerTo = `/register${redirect && !redirect.startsWith('/admin') ? `?redirect=${encodeURIComponent(redirect)}` : ''}`;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user && !denied) {
    const isAdminTarget = redirect.startsWith('/admin');
    const fallback = user.role === 'admin' ? '/admin' : '/';
    const target = redirect && !(isAdminTarget && user.role !== 'admin') ? redirect : fallback;
    return <Navigate to={target} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Vui lòng nhập đầy đủ email và mật khẩu.');
      return;
    }
    setSubmitting(true);
    try {
      const loggedUser = await login(email, password);
      const isAdminTarget = redirect.startsWith('/admin');
      if (isAdminTarget && loggedUser.role !== 'admin') {
        setError('Tài khoản này không có quyền truy cập trang quản trị. Vui lòng đăng nhập bằng tài khoản admin.');
        return;
      }
      notify(`Chào mừng ${loggedUser.name} trở lại!`, 'success');
      navigate(redirect || (loggedUser.role === 'admin' ? '/admin' : '/'), { replace: true });
    } catch (loginError) {
      setError(loginError.message || 'Không thể đăng nhập. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-visual">
        <img src="/images/banners/pool.jpg" alt="Hồ bơi Mộc Lan Grand" />
        <div className="auth-visual__overlay" />
        <Link to="/" className="auth-visual__back">
          <IconChevronLeft size={17} /> Về trang chủ
        </Link>
        <div className="auth-visual__content">
          <span className="eyebrow eyebrow--light">Mộc Lan Grand Hotel &amp; Resort</span>
          <h2>
            Chào mừng bạn trở lại với <em>kỳ nghỉ trong mơ</em>
          </h2>
          <p>Đăng nhập để tiếp tục quản lý hành trình của bạn, từ những đêm nghỉ sang trọng đến từng ưu đãi dành riêng.</p>
        </div>
      </div>

      <div className="auth-form-wrap">
        <div className="auth-card">
          <span className="eyebrow">Đăng nhập</span>
          <h1>Chào mừng trở lại</h1>
          <p className="auth-card__lead">Nhập thông tin tài khoản của bạn để tiếp tục.</p>

          {denied ? (
            <div className="notice notice--error" role="alert">
              <IconShield size={19} />
              <span>
                Bạn cần đăng nhập bằng tài khoản quản trị để truy cập trang quản trị.
                {user ? ` Tài khoản hiện tại (${user.email}) không có quyền admin.` : ''}
              </span>
            </div>
          ) : null}

          {error ? (
            <div className="notice notice--error" role="alert">
              <IconAlert size={18} />
              <span>{error}</span>
            </div>
          ) : null}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="login-email">Email</label>
              <div className="input-icon-wrap">
                <IconMail size={18} />
                <input
                  id="login-email"
                  type="email"
                  className="input"
                  placeholder="ban@email.com"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (error) setError('');
                  }}
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="login-password">Mật khẩu</label>
              <div className="input-icon-wrap">
                <IconLock size={18} />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  placeholder="Nhập mật khẩu"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (error) setError('');
                  }}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="input-icon-wrap__action"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showPassword ? <IconEyeOff size={18} /> : <IconEye size={18} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={submitting}>
              {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
              {!submitting ? <IconArrowRight size={18} /> : null}
            </button>
          </form>

          <p className="auth-switch">
            Chưa có tài khoản? <Link to={registerTo}>Đăng ký ngay</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
