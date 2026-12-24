import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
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
  IconPhone,
  IconUser
} from '../components/Icons';

const EMPTY_ERRORS = { name: '', email: '', phone: '', password: '', confirmPassword: '' };

function getSafeRedirect(value) {
  if (typeof value === 'string' && value.startsWith('/') && !value.startsWith('//')) return value;
  return '';
}

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { register } = useAuth();
  const { notify } = useToast();

  const redirect = getSafeRedirect(searchParams.get('redirect') || '');
  const loginTo = `/login${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ''}`;

  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState(EMPTY_ERRORS);
  const [generalError, setGeneralError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: '' }));
    if (generalError) setGeneralError('');
  };

  const validate = () => {
    const nextErrors = { ...EMPTY_ERRORS };
    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();
    const phone = form.phone.replace(/[\s.-]/g, '');
    if (name.length < 2) nextErrors.name = 'Vui lòng nhập họ và tên (ít nhất 2 ký tự).';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) nextErrors.email = 'Email không đúng định dạng.';
    if (!/^(0|\+84)\d{8,10}$/.test(phone)) nextErrors.phone = 'Số điện thoại không hợp lệ (ví dụ: 0901 234 567).';
    if (form.password.length < 6) nextErrors.password = 'Mật khẩu cần ít nhất 6 ký tự.';
    if (form.confirmPassword !== form.password) nextErrors.confirmPassword = 'Mật khẩu xác nhận không khớp.';
    setErrors(nextErrors);
    return Object.values(nextErrors).every((message) => !message);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setGeneralError('');
    if (!validate()) return;
    setSubmitting(true);
    try {
      const created = await register({
        name: form.name,
        email: form.email,
        password: form.password,
        phone: form.phone
      });
      notify(`Chào mừng ${created.name}! Tài khoản của bạn đã được tạo.`, 'success');
      const target = redirect && !redirect.startsWith('/admin') ? redirect : '/';
      navigate(target, { replace: true });
    } catch (error) {
      if (String(error.message || '').includes('đã được đăng ký')) {
        setErrors((current) => ({ ...current, email: error.message }));
      } else {
        setGeneralError(error.message || 'Không thể tạo tài khoản. Vui lòng thử lại.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page auth-page--register">
      <div className="auth-visual">
        <img src="/images/banners/spa.jpg" alt="Không gian spa Mộc Lan Grand" />
        <div className="auth-visual__overlay" />
        <Link to="/" className="auth-visual__back">
          <IconChevronLeft size={17} /> Về trang chủ
        </Link>
        <div className="auth-visual__content">
          <span className="eyebrow eyebrow--light">Thành viên Mộc Lan Grand</span>
          <h2>
            Bắt đầu hành trình của bạn cùng <em>những trải nghiệm đáng nhớ</em>
          </h2>
          <p>Đăng ký thành viên để lưu phòng yêu thích, theo dõi lịch sử đặt phòng và nhận những ưu đãi được thiết kế riêng cho bạn.</p>
        </div>
      </div>

      <div className="auth-form-wrap">
        <div className="auth-card auth-card--wide">
          <span className="eyebrow">Đăng ký tài khoản</span>
          <h1>Tạo tài khoản mới</h1>
          <p className="auth-card__lead">Chỉ mất một phút để trở thành thành viên của Mộc Lan Grand.</p>

          {generalError ? (
            <div className="notice notice--error" role="alert">
              <IconAlert size={18} />
              <span>{generalError}</span>
            </div>
          ) : null}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="register-name">Họ và tên *</label>
                <div className="input-icon-wrap">
                  <IconUser size={18} />
                  <input
                    id="register-name"
                    type="text"
                    className={`input${errors.name ? ' is-invalid' : ''}`}
                    placeholder="Ví dụ: Nguyễn Minh Anh"
                    value={form.name}
                    onChange={(event) => updateField('name', event.target.value)}
                    autoComplete="name"
                  />
                </div>
                {errors.name ? <p className="form-error">{errors.name}</p> : null}
              </div>

              <div className="form-group">
                <label htmlFor="register-phone">Số điện thoại *</label>
                <div className="input-icon-wrap">
                  <IconPhone size={18} />
                  <input
                    id="register-phone"
                    type="tel"
                    className={`input${errors.phone ? ' is-invalid' : ''}`}
                    placeholder="Ví dụ: 0901 234 567"
                    value={form.phone}
                    onChange={(event) => updateField('phone', event.target.value)}
                    autoComplete="tel"
                  />
                </div>
                {errors.phone ? <p className="form-error">{errors.phone}</p> : null}
              </div>

              <div className="form-group form-group--full">
                <label htmlFor="register-email">Email *</label>
                <div className="input-icon-wrap">
                  <IconMail size={18} />
                  <input
                    id="register-email"
                    type="email"
                    className={`input${errors.email ? ' is-invalid' : ''}`}
                    placeholder="ban@email.com"
                    value={form.email}
                    onChange={(event) => updateField('email', event.target.value)}
                    autoComplete="email"
                  />
                </div>
                {errors.email ? <p className="form-error">{errors.email}</p> : null}
              </div>

              <div className="form-group">
                <label htmlFor="register-password">Mật khẩu *</label>
                <div className="input-icon-wrap">
                  <IconLock size={18} />
                  <input
                    id="register-password"
                    type={showPassword ? 'text' : 'password'}
                    className={`input${errors.password ? ' is-invalid' : ''}`}
                    placeholder="Ít nhất 6 ký tự"
                    value={form.password}
                    onChange={(event) => updateField('password', event.target.value)}
                    autoComplete="new-password"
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
                {errors.password ? <p className="form-error">{errors.password}</p> : null}
              </div>

              <div className="form-group">
                <label htmlFor="register-confirm">Xác nhận mật khẩu *</label>
                <div className="input-icon-wrap">
                  <IconLock size={18} />
                  <input
                    id="register-confirm"
                    type={showPassword ? 'text' : 'password'}
                    className={`input${errors.confirmPassword ? ' is-invalid' : ''}`}
                    placeholder="Nhập lại mật khẩu"
                    value={form.confirmPassword}
                    onChange={(event) => updateField('confirmPassword', event.target.value)}
                    autoComplete="new-password"
                  />
                </div>
                {errors.confirmPassword ? <p className="form-error">{errors.confirmPassword}</p> : null}
              </div>
            </div>

            <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={submitting}>
              {submitting ? 'Đang tạo tài khoản...' : 'Đăng ký ngay'}
              {!submitting ? <IconArrowRight size={18} /> : null}
            </button>
          </form>

          <p className="auth-switch">
            Đã có tài khoản? <Link to={loginTo}>Đăng nhập</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
