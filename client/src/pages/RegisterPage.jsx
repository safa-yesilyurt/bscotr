import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PhoneInput, { isValidPhoneNumber } from '../components/PhoneInput';

export default function RegisterPage() {
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    password: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const { register } = useAuth();
  const navigate = useNavigate();

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => ({ ...prev, [field]: '' }));
  }

  function validateForm() {
    const nextErrors = {};
    if (!form.firstName.trim()) nextErrors.firstName = 'Ad alanı zorunludur.';
    if (!form.lastName.trim()) nextErrors.lastName = 'Soyad alanı zorunludur.';
    if (!form.phone) nextErrors.phone = 'Ülke kodunu ve telefon numaranızı girin.';
    else if (!isValidPhoneNumber(form.phone)) {
      nextErrors.phone = 'Geçerli ülke kodu ve telefon numarası girin. Örnek: +90 532 369 13 55.';
    }
    if (!form.email.trim()) nextErrors.email = 'E-posta alanı zorunludur.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Geçerli bir e-posta adresi girin.';
    }
    if (!form.password) nextErrors.password = 'Şifre alanı zorunludur.';
    else if (form.password.length < 8 || form.password.length > 72) {
      nextErrors.password = 'Şifre 8 ile 72 karakter arasında olmalıdır.';
    } else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).+$/.test(form.password)) {
      nextErrors.password = 'Şifreniz zayıf. Kurallara bakıp daha güçlü bir şifre seçin.';
    }
    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!validateForm()) return;
    setSubmitting(true);
    try {
      await register({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        phone: form.phone,
        email: form.email.trim(),
        password: form.password,
      });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page section-pad">
      <div className="auth-grid">
        <div className="auth-copy">
          <p className="eyebrow">BSCO / Yeni Üyelik</p>
          <h1>
            BSCO dünyasına
            <br />
            <em>katıl.</em>
          </h1>
          <p className="auth-intro">
            Özel tasarım koleksiyonlarımızı favorilemek, tek tıkla sipariş vermek ve özel ölçü deneyiminden yararlanmak için hesabını oluştur.
          </p>
          <p className="auth-switch">
            Zaten hesabın var mı?{' '}
            <Link to="/login" className="text-link">
              Giriş yap
            </Link>
          </p>
        </div>

        <form className="editorial-form" onSubmit={handleSubmit} noValidate>
          <div className="form-row-2">
            <label>
              Ad
              <input
                type="text"
                required
                maxLength={80}
                placeholder="Adınız"
                value={form.firstName}
                onChange={(e) => updateField('firstName', e.target.value)}
              />
              {fieldErrors.firstName && <small className="field-error">{fieldErrors.firstName}</small>}
            </label>
            <label>
              Soyad
              <input
                type="text"
                required
                maxLength={80}
                placeholder="Soyadınız"
                value={form.lastName}
                onChange={(e) => updateField('lastName', e.target.value)}
              />
              {fieldErrors.lastName && <small className="field-error">{fieldErrors.lastName}</small>}
            </label>
          </div>

          <div className="form-row-2">
            <label>
              Telefon
              <PhoneInput value={form.phone} onChange={(value) => updateField('phone', value)} />
              {fieldErrors.phone && <small className="field-error">{fieldErrors.phone}</small>}
            </label>
            <label>
              E-posta
              <input
                type="email"
                required
                maxLength={150}
                autoComplete="email"
                placeholder="ornek@email.com"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
              />
              {fieldErrors.email && <small className="field-error">{fieldErrors.email}</small>}
            </label>
          </div>

          <label>
            Şifre
            <input
              type="password"
              required
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              placeholder="Daha güçlü bir şifre seçin"
              value={form.password}
              onChange={(e) => updateField('password', e.target.value)}
            />
            <small className="password-rules">
              8–72 karakter; büyük/küçük harf, rakam ve özel karakter kullanın.
            </small>
            {form.password && !fieldErrors.password && !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,72}$/.test(form.password) && (
              <small className="field-error">
                Şifreniz zayıf. Kurallara bakıp daha güçlü bir şifre seçin.
              </small>
            )}
            {fieldErrors.password && <small className="field-error">{fieldErrors.password}</small>}
          </label>

          {error && (
            <p className="feedback-msg error" role="alert">
              {error}
            </p>
          )}

          <button className="button button-dark" type="submit" disabled={submitting}>
            {submitting ? 'Hesap oluşturuluyor...' : 'Hesap oluştur'}
          </button>
        </form>
      </div>
    </main>
  );
}
