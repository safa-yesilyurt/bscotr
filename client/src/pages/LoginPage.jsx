import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/account';
  const registeredMessage = location.state?.registeredMessage || '';

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const result = await login(email.trim(), password);
      if (result.roles?.includes('ADMIN') && redirectTo === '/account') {
        navigate('/admin', { replace: true });
      } else {
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      setError(err.message || 'E-posta veya şifre hatalı.');
    } finally {
      setSubmitting(false);
    }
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
              Kayıt ol <span>↗</span>
            </Link>
          </p>
        </div>

        <form className="editorial-form" onSubmit={handleSubmit}>
          {registeredMessage && (
            <p className="feedback-banner success">{registeredMessage}</p>
          )}
          <label>
            E-posta
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="ornek@email.com"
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
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {error && (
            <p className="feedback-msg error" role="alert">
              {error}
            </p>
          )}

          <button className="button button-dark" type="submit" disabled={submitting}>
            {submitting ? 'Giriş yapılıyor...' : 'Giriş yap'} <span>↗</span>
          </button>
        </form>
      </div>
    </main>
  );
}