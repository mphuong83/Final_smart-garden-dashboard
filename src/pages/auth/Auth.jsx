import { useState, useCallback } from 'react';
import './Auth.css';

import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "../../firebase";

/* ── Icons (inline SVG helpers) ── */
const Icon = ({ name, size = 16 }) => {
  const icons = {
    leaf: (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/>
        <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>
      </svg>
    ),
    user: (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
        <circle cx="12" cy="7" r="4"/>
      </svg>
    ),
    mail: (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="4" width="20" height="16" rx="2"/>
        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
      </svg>
    ),
    lock: (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
        <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
      </svg>
    ),
    eye: (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
        <circle cx="12" cy="12" r="3"/>
      </svg>
    ),
    eyeOff: (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
        <line x1="1" y1="1" x2="23" y2="23"/>
      </svg>
    ),
    check: (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="20 6 9 17 4 12"/>
      </svg>
    ),
    wifi: (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12.55a11 11 0 0 1 14.08 0"/>
        <path d="M1.42 9a16 16 0 0 1 21.16 0"/>
        <path d="M8.53 16.11a6 6 0 0 1 6.95 0"/>
        <line x1="12" y1="20" x2="12.01" y2="20"/>
      </svg>
    ),
    droplets: (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05z"/>
        <path d="M12.56 6.6A10.97 10.97 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97"/>
      </svg>
    ),
    sun: (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="5"/>
        <line x1="12" y1="1" x2="12" y2="3"/>
        <line x1="12" y1="21" x2="12" y2="23"/>
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
        <line x1="1" y1="12" x2="3" y2="12"/>
        <line x1="21" y1="12" x2="23" y2="12"/>
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
      </svg>
    ),
    alert: (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"/>
        <line x1="12" y1="8" x2="12" y2="12"/>
        <line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>
    ),
  };
  return icons[name] || null;
};

/* ── Password strength calculator ── */
const getStrength = (password) => {
  if (!password) return { score: 0, label: '' };
  let score = 0;
  if (password.length >= 8)  score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  const levels = ['', 'Yếu', 'Trung bình', 'Khá', 'Mạnh', 'Rất mạnh'];
  const classes = ['', 'weak', 'fair', 'good', 'good', 'strong'];
  return { score, label: levels[score], cls: classes[score] };
};

/* ── Field component ── */
const Field = ({ label, icon, type = 'text', name, value, onChange, placeholder, children }) => {
  const [showPw, setShowPw] = useState(false);
  const inputType = type === 'password' ? (showPw ? 'text' : 'password') : type;

  return (
    <div className="field-group">
      <label className="field-label">{label}</label>
      <div className="field-input-wrap">
        <span className="field-icon"><Icon name={icon} size={15} /></span>
        <input
          className="field-input"
          type={inputType}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={type === 'password' ? 'current-password' : 'off'}
        />
        {type === 'password' && (
          <button
            type="button"
            className="field-toggle"
            onClick={() => setShowPw(p => !p)}
            tabIndex={-1}
          >
            <Icon name={showPw ? 'eyeOff' : 'eye'} size={15} />
          </button>
        )}
      </div>
      {children}
    </div>
  );
};

/* ── Login Form ── */
const LoginForm = () => {
  const [form, setForm] = useState({ email: '', password: '' });
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);

  const handleChange = useCallback(e => {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      setAlert({ type: 'error', msg: 'Vui lòng điền đầy đủ thông tin.' });
      return;
    }
    setLoading(true);
    setAlert(null);
    try {
      await signInWithEmailAndPassword(auth, form.email, form.password);
      setAlert({ type: 'success', msg: 'Đăng nhập thành công! Đang chuyển hướng…' });
      // TODO: chuyển hướng sang dashboard nếu cần
    } catch (err) {
      let msg = 'Đăng nhập thất bại!';
      if (err.code === 'auth/user-not-found') msg = 'Tài khoản không tồn tại.';
      else if (err.code === 'auth/wrong-password') msg = 'Sai mật khẩu.';
      else if (err.code === 'auth/invalid-email') msg = 'Email không hợp lệ.';
      setAlert({ type: 'error', msg });
    }
    setLoading(false);
  };

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      {alert && (
        <div className={`auth-alert ${alert.type}`}>
          <Icon name={alert.type === 'error' ? 'alert' : 'check'} size={15} />
          {alert.msg}
        </div>
      )}

      <Field
        label="Email"
        icon="mail"
        type="email"
        name="email"
        value={form.email}
        onChange={handleChange}
        placeholder="vd: admin@smartgarden.vn"
      />

      <Field
        label="Mật khẩu"
        icon="lock"
        type="password"
        name="password"
        value={form.password}
        onChange={handleChange}
        placeholder="Nhập mật khẩu"
      />

      <div className="form-extras">
        <label className="remember-me">
          <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} />
          <span className="custom-checkbox" />
          Ghi nhớ đăng nhập
        </label>
        <a href="#forgot" className="forgot-link">Quên mật khẩu?</a>
      </div>

      <button type="submit" className="btn-submit" disabled={loading}>
        {loading ? <span className="btn-spinner" /> : <Icon name="leaf" size={16} />}
        {loading ? 'Đang xử lý…' : 'Đăng nhập'}
      </button>
    </form>
  );
};

/* ── Register Form ── */
const RegisterForm = () => {
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);

  const handleChange = useCallback(e => {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  }, []);

  const strength = getStrength(form.password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.firstName || !form.email || !form.password || !form.confirm) {
      setAlert({ type: 'error', msg: 'Vui lòng điền đầy đủ thông tin.' });
      return;
    }
    if (form.password !== form.confirm) {
      setAlert({ type: 'error', msg: 'Mật khẩu xác nhận không khớp.' });
      return;
    }
    if (strength.score < 2) {
      setAlert({ type: 'error', msg: 'Mật khẩu quá yếu. Hãy đặt mật khẩu mạnh hơn.' });
      return;
    }
    setLoading(true);
    setAlert(null);
    try {
      await createUserWithEmailAndPassword(auth, form.email, form.password);
      setAlert({ type: 'success', msg: 'Tạo tài khoản thành công! Vui lòng kiểm tra email.' });
      // TODO: Có thể cập nhật thêm thông tin user (displayName) nếu muốn
    } catch (err) {
      let msg = 'Đăng ký thất bại!';
      if (err.code === 'auth/email-already-in-use') msg = 'Email đã được sử dụng.';
      else if (err.code === 'auth/invalid-email') msg = 'Email không hợp lệ.';
      else if (err.code === 'auth/weak-password') msg = 'Mật khẩu quá yếu.';
      setAlert({ type: 'error', msg });
    }
    setLoading(false);
  };

  const bars = Array.from({ length: 5 }, (_, i) => {
    const filled = i < strength.score;
    return <span key={i} className={`strength-bar ${filled ? strength.cls : ''}`} />;
  });

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      {alert && (
        <div className={`auth-alert ${alert.type}`}>
          <Icon name={alert.type === 'error' ? 'alert' : 'check'} size={15} />
          {alert.msg}
        </div>
      )}

      <div className="form-row">
        <Field
          label="Họ"
          icon="user"
          name="firstName"
          value={form.firstName}
          onChange={handleChange}
          placeholder="Nguyễn"
        />
        <Field
          label="Tên"
          icon="user"
          name="lastName"
          value={form.lastName}
          onChange={handleChange}
          placeholder="Văn A"
        />
      </div>

      <Field
        label="Email"
        icon="mail"
        type="email"
        name="email"
        value={form.email}
        onChange={handleChange}
        placeholder="vd: user@smartgarden.vn"
      />

      <Field
        label="Mật khẩu"
        icon="lock"
        type="password"
        name="password"
        value={form.password}
        onChange={handleChange}
        placeholder="Tối thiểu 8 ký tự"
      >
        {form.password && (
          <>
            <div className="password-strength">{bars}</div>
            <p className="strength-label">Độ mạnh: {strength.label}</p>
          </>
        )}
      </Field>

      <Field
        label="Xác nhận mật khẩu"
        icon="lock"
        type="password"
        name="confirm"
        value={form.confirm}
        onChange={handleChange}
        placeholder="Nhập lại mật khẩu"
      />

      <p className="terms-text">
        Bằng cách đăng ký, bạn đồng ý với{' '}
        <a href="#terms">Điều khoản dịch vụ</a> và{' '}
        <a href="#privacy">Chính sách bảo mật</a> của Smart Garden.
      </p>

      <button type="submit" className="btn-submit" disabled={loading}>
        {loading ? <span className="btn-spinner" /> : <Icon name="leaf" size={16} />}
        {loading ? 'Đang tạo tài khoản…' : 'Tạo tài khoản'}
      </button>
    </form>
  );
};

/* ── Main Auth Page ── */
export default function Auth() {
  const [tab, setTab] = useState('login');

  return (
    <div className="auth-page">
      {/* Left branding panel */}
      <div className="auth-panel-left">
        <span className="deco-circle" />
        <span className="deco-circle" />
        <span className="deco-circle" />

        <div className="brand-logo">
          <div className="brand-logo-icon">🌿</div>
          <div className="brand-logo-text">
            <span className="brand-name">Smart Garden</span>
            <span className="brand-sub">ESP32 · Firebase · FreeRTOS</span>
          </div>
        </div>

        <div className="brand-headline">
          <h1>Vườn thông minh<br />trong tầm tay bạn</h1>
          <p>
            Theo dõi độ ẩm đất, điều khiển máy bơm và đèn LED
            từ xa theo thời gian thực — mọi lúc, mọi nơi.
          </p>
        </div>

        <div className="brand-features">
          <div className="brand-feature">
            <span className="brand-feature-dot"><Icon name="droplets" size={15} /></span>
            Cảm biến độ ẩm YL-69 tự động
          </div>
          <div className="brand-feature">
            <span className="brand-feature-dot"><Icon name="wifi" size={15} /></span>
            Kết nối Firebase real-time
          </div>
          <div className="brand-feature">
            <span className="brand-feature-dot"><Icon name="sun" size={15} /></span>
            Hẹn giờ đèn LED &amp; máy bơm
          </div>
        </div>

        <div className="brand-status">
          <span className="status-dot" />
          Hệ thống đang hoạt động bình thường
        </div>
      </div>

      {/* Right form panel */}
      <div className="auth-panel-right">
        <div className="auth-card">
          {/* Tab switcher */}
          <div className="auth-tabs" role="tablist">
            <button
              role="tab"
              className={`auth-tab ${tab === 'login' ? 'active' : ''}`}
              onClick={() => setTab('login')}
              aria-selected={tab === 'login'}
            >
              Đăng nhập
            </button>
            <button
              role="tab"
              className={`auth-tab ${tab === 'register' ? 'active' : ''}`}
              onClick={() => setTab('register')}
              aria-selected={tab === 'register'}
            >
              Đăng ký
            </button>
          </div>

          {/* Form header */}
          <div className="auth-header">
            {tab === 'login' ? (
              <>
                <h2>Chào mừng trở lại 👋</h2>
                <p>Đăng nhập để quản lý hệ thống vườn của bạn.</p>
              </>
            ) : (
              <>
                <h2>Tạo tài khoản mới 🌱</h2>
                <p>Bắt đầu hành trình chăm sóc vườn thông minh ngay hôm nay.</p>
              </>
            )}
          </div>

          {/* Forms */}
          {tab === 'login' ? <LoginForm /> : <RegisterForm />}
        </div>
      </div>
    </div>
  );
}
