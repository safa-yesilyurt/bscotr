import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getWhatsAppUrl, WHATSAPP_MESSAGES } from '../utils/whatsapp';
import {
  confirmPasswordReset,
  requestPasswordReset,
  validatePasswordReset,
} from '../api/auth';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotMessage, setForgotMessage] = useState('');
  const [resetPassword, setResetPassword] = useState('');
  const [resetPasswordConfirm, setResetPasswordConfirm] = useState('');
  const [resetSubmitting, setResetSubmitting] = useState(false);
  const [resetComplete, setResetComplete] = useState(false);
  const [forgotSubmitting, setForgotSubmitting] = useState(false);
  const [forgotError, setForgotError] = useState(false);
  const [resetTokenStatus, setResetTokenStatus] = useState('checking');

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const forgotOpen = searchParams.get('mode') === 'reset';
  const resetToken = searchParams.get('token') || '';
  const registeredMessage = location.state?.registeredMessage || '';

  useEffect(() => {
    if (!resetToken) {
      setResetTokenStatus('none');
      return undefined;
    }

    let cancelled = false;
    setResetTokenStatus('checking');
    validatePasswordReset(resetToken)
      .then(() => {
        if (!cancelled) setResetTokenStatus('valid');
      })
      .catch((err) => {
        if (!cancelled) {
          setResetTokenStatus(err.status === 400 ? 'invalid' : 'error');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [resetToken]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    setSubmitting(true);
    setError('');
    try {
      await login(email.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.status === 401
        ? 'E-posta adresinizi veya şifrenizi kontrol edip tekrar deneyin.'
        : (err.message || 'Giriş şu anda gerçekleştirilemiyor.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleForgotSubmit(e) {
    e.preventDefault();
    if (!forgotEmail.trim()) {
      setForgotMessage('E-posta alanı zorunludur.');
      setForgotError(true);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(forgotEmail.trim())) {
      setForgotMessage('Lütfen geçerli bir e-posta adresi girin.');
      setForgotError(true);
      return;
    }
    setForgotSubmitting(true);
    setForgotMessage('');
    setForgotError(false);
    try {
      await requestPasswordReset(forgotEmail.trim());
      setForgotMessage('Lütfen e-postanızı kontrol edin.');
    } catch (err) {
      setForgotMessage(err.message || 'İstek şu anda gönderilemedi. Lütfen tekrar deneyin.');
      setForgotError(true);
    } finally {
      setForgotSubmitting(false);
    }
  }

  async function handlePasswordResetSubmit(e) {
    e.preventDefault();
    if (resetPassword.length < 8 || resetPassword.length > 32) {
      setForgotMessage('Şifreniz 8-32 karakter arasında olmalıdır.');
      setForgotError(true);
      return;
    }
    if (resetPassword !== resetPasswordConfirm) {
      setForgotMessage('Şifreler eşleşmiyor.');
      setForgotError(true);
      return;
    }
    setResetSubmitting(true);
    setForgotMessage('');
    setForgotError(false);
    try {
      await confirmPasswordReset(resetToken, resetPassword);
      setResetComplete(true);
      setForgotMessage('Şifreniz yenilendi. Yeni şifrenizle giriş yapabilirsiniz.');
    } catch (err) {
      if (err.status === 400) setResetTokenStatus('invalid');
      setForgotMessage(err.message || 'Bağlantı geçersiz veya süresi dolmuş. Yeni bağlantı isteyin.');
      setForgotError(true);
    } finally {
      setResetSubmitting(false);
    }
  }

  if (forgotOpen) {
    return (
      <main className="auth-page auth-reset-page section-pad">
        <section className="auth-reset-card">
          <Link to="/" className="eyebrow auth-reset-brand" aria-label="BSCO ana sayfa">
            BSCO
          </Link>
          <div className="auth-reset-intro">
            <div className="auth-reset-icon" aria-hidden="true">
              <svg viewBox="0 0 32 32" fill="none">
                <path d="M4.5 16c3.6-4.5 9.4-7 15.1-5.4 2.7.8 5.2 2.7 7.9 5.4-2.7 2.7-5.2 4.6-7.9 5.4C13.9 23 8.1 20.5 4.5 16Z" />
                <path d="m4.8 16-3-3v6l3-3Zm16.4-5.2c-1.2 1.5-1.8 3.2-1.8 5.2s.6 3.7 1.8 5.2" />
                <circle cx="13.8" cy="14" r=".8" fill="currentColor" stroke="none" />
                <path d="M8.2 11.6c1.4 1.2 2.1 2.7 2.1 4.4s-.7 3.2-2.1 4.4" />
              </svg>
            </div>
            <p className="eyebrow">Hesabına yeniden ulaş</p>
            <h1>{resetToken ? <>Yeni şifreni <em>belirle.</em></> : <>Şifreni <em>sıfırla.</em></>}</h1>
            <p className="auth-reset-copy">
              {resetToken
                ? 'Hesabın için yeni bir şifre belirle.'
                : 'Hesabına bağlı e-posta adresini yaz. Şifre yenileme bağlantısını e-posta adresine gönderelim.'}
            </p>
          </div>
          {resetComplete ? (
            <div className="auth-reset-form">
              <p className="auth-reset-message" role="status">{forgotMessage}</p>
              <Link to="/login" className="button button-dark auth-reset-login-link">
                Giriş yap
              </Link>
            </div>
          ) : resetToken && resetTokenStatus !== 'valid' ? (
            <div className="auth-reset-form">
              <p className={`auth-reset-message${resetTokenStatus === 'invalid' || resetTokenStatus === 'error' ? ' is-error' : ''}`} role="status">
                {resetTokenStatus === 'checking'
                  ? 'Bağlantı kontrol ediliyor...'
                  : resetTokenStatus === 'invalid'
                    ? 'Bu şifre yenileme bağlantısı geçersiz veya daha önce kullanılmış. Yeni bir bağlantı isteyin.'
                    : 'Bağlantı şu anda doğrulanamadı. Lütfen sayfayı yenileyip tekrar deneyin.'}
              </p>
              <Link to="/login?mode=reset" className="button button-dark auth-reset-login-link">
                Yeni bağlantı iste
              </Link>
            </div>
          ) : resetToken ? (
            <form className="auth-reset-form" onSubmit={handlePasswordResetSubmit}>
              <label>
                Yeni şifre
                <input
                  type="password"
                  required
                  minLength={8}
                  maxLength={32}
                  autoComplete="new-password"
                  value={resetPassword}
                  onChange={(e) => setResetPassword(e.target.value)}
                />
              </label>
              <label>
                Yeni şifre (tekrar)
                <input
                  type="password"
                  required
                  minLength={8}
                  maxLength={32}
                  autoComplete="new-password"
                  value={resetPasswordConfirm}
                  onChange={(e) => setResetPasswordConfirm(e.target.value)}
                />
              </label>
              {forgotMessage && (
                <p className={`auth-reset-message${forgotError ? ' is-error' : ''}`} role="status">
                  {forgotMessage}
                </p>
              )}
              <div className="auth-reset-actions">
                <Link to="/login?mode=reset" className="auth-reset-back">Yeni bağlantı iste</Link>
                <button type="submit" className="button button-dark" disabled={resetSubmitting}>
                  {resetSubmitting ? 'Kaydediliyor...' : 'Şifreyi yenile'}
                </button>
              </div>
            </form>
          ) : (
            <>
              <form className="auth-reset-form auth-forgot-form" onSubmit={handleForgotSubmit} noValidate>
                <label>
                  E-posta adresin
                  <input
                    type="email"
                    autoComplete="email"
                    placeholder="E-posta adresiniz"
                    value={forgotEmail}
                    onChange={(e) => {
                      setForgotEmail(e.target.value);
                      setForgotMessage('');
                      setForgotError(false);
                    }}
                  />
                </label>
                <div className="auth-reset-feedback">
                  {forgotMessage && (
                    <p className={`auth-reset-message${forgotError ? ' is-error' : ''}`} role="status">
                      {forgotMessage}
                    </p>
                  )}
                </div>
                <div className="auth-reset-actions">
                  <button
                    type="button"
                    className="auth-reset-back"
                    onClick={() => {
                      const nextParams = new URLSearchParams(searchParams);
                      nextParams.delete('mode');
                      setSearchParams(nextParams);
                    }}
                  >
                    Giriş yapmaya dön
                  </button>
                  <button type="submit" className="button button-dark" disabled={forgotSubmitting}>
                    {forgotSubmitting ? 'Gönderiliyor...' : 'Şifremi sıfırla'}
                  </button>
                </div>
              </form>
              <p className="auth-reset-note">
                Yardım mı gerekiyor?{' '}
                <a
                  href={getWhatsAppUrl(
                    forgotEmail.trim()
                      ? `${WHATSAPP_MESSAGES.passwordReset} E-posta adresim: ${forgotEmail.trim()}`
                      : WHATSAPP_MESSAGES.passwordReset
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="auth-reset-support-link"
                >
                  Destek ekibine ulaş
                </a>
              </p>
            </>
          )}
        </section>
      </main>
    );
  }

  return (
    <main className="auth-page section-pad">
      <div className="auth-grid">
        <div className="auth-copy">
          <p className="eyebrow">BSCO / Üye Girişi</p>
          <h1>
            Tekrar
            <br />
            <em>hoş geldin.</em>
          </h1>
          <p className="auth-intro">
            Favori tasarımlarına ulaş, siparişlerini takip et ve satın aldığın parçalar için değerlendirme bırak.
          </p>
          <p className="auth-switch">
            Henüz hesabın yok mu?{' '}
            <Link to="/register" className="text-link">
              Kayıt ol
            </Link>
          </p>
        </div>

        <form className="editorial-form auth-login-form" onSubmit={handleSubmit}>
          {registeredMessage && (
            <p className="feedback-banner success">{registeredMessage}</p>
          )}
          <label>
            E-posta
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="E-posta adresiniz"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label>
            Şifre
            <input
              type="password"
              required
              autoComplete="current-password"
              placeholder="Şifreniz"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {error && (
            <p className="feedback-msg error" role="alert">
              {error}
            </p>
          )}

          <div className="auth-login-actions">
            <button className="button button-dark" type="submit" disabled={submitting}>
              {submitting ? 'Giriş yapılıyor...' : 'Giriş yap'}
            </button>
            <button
              type="button"
              className="forgot-password-link"
              onClick={() => {
                const nextParams = new URLSearchParams(searchParams);
                nextParams.set('mode', 'reset');
                setSearchParams(nextParams);
                setForgotEmail((current) => current || email.trim());
                setForgotMessage('');
              }}
            >
              Şifreni mi unuttun?
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}