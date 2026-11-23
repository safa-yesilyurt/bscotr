import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PhoneInput, { isValidPhoneNumber } from '../components/PhoneInput';
import SearchableSelect from '../components/SearchableSelect';
import {
  getDistricts,
  normalizeCity,
  normalizeDistrict,
  TURKISH_CITIES,
} from '../utils/contact';

export default function RegisterPage() {
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    district: '',
    postalCode: '',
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
    if (!form.address.trim()) nextErrors.address = 'Açık adres alanı zorunludur.';
    const city = normalizeCity(form.city);
    if (!city) nextErrors.city = 'Listeden bir şehir seçin.';
    if (!form.district.trim()) nextErrors.district = 'İlçe alanı zorunludur.';
    else if (!normalizeDistrict(city, form.district)) {
      nextErrors.district = 'Seçtiğiniz şehre ait bir ilçe seçin.';
    }
    if (!/^\d{5}$/.test(form.postalCode.trim())) {
      nextErrors.postalCode = '5 haneli posta kodu girin.';
    }
    if (!form.password) nextErrors.password = 'Şifre alanı zorunludur.';
    else if (form.password.length < 8) nextErrors.password = 'Şifre en az 8 karakter olmalıdır.';
    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!validateForm()) return;
    const city = normalizeCity(form.city);
    const district = normalizeDistrict(city, form.district);
    setSubmitting(true);
    try {
      await register({ ...form, email: form.email.trim(), city, district });
      navigate('/account', { replace: true });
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
              Giriş yap <span>↗</span>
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
            Açık Adres
            <textarea
              required
              maxLength={500}
              rows="2"
              placeholder="Mahalle, sokak, bina ve daire bilgisi"
              value={form.address}
              onChange={(e) => updateField('address', e.target.value)}
            />
            {fieldErrors.address && <small className="field-error">{fieldErrors.address}</small>}
          </label>

          <div className="form-row-2">
            <div className="form-field">
              <SearchableSelect
                label="Şehir"
                value={form.city}
                options={TURKISH_CITIES}
                placeholder="Şehir seçin..."
                onChange={(city) => {
                  updateField('city', city);
                  updateField('district', '');
                }}
              />
              {fieldErrors.city && <small className="field-error">{fieldErrors.city}</small>}
            </div>
            <div className="form-field">
              <SearchableSelect
                label="İlçe"
                value={form.district}
                options={getDistricts(form.city)}
                placeholder={form.city ? 'İlçe seçin...' : 'Önce şehir seçin'}
                disabled={!normalizeCity(form.city)}
                onChange={(district) => updateField('district', district)}
              />
              {fieldErrors.district && <small className="field-error">{fieldErrors.district}</small>}
            </div>
          </div>
          <label>
            Posta Kodu
            <input
              type="text"
              required
              inputMode="numeric"
              pattern="[0-9]{5}"
              maxLength={5}
              autoComplete="postal-code"
              placeholder="34000"
              value={form.postalCode}
              onChange={(e) => updateField('postalCode', e.target.value.replace(/\D/g, '').slice(0, 5))}
            />
            {fieldErrors.postalCode && <small className="field-error">{fieldErrors.postalCode}</small>}
          </label>

          <label>
            Şifre (en az 8 karakter)
            <input
              type="password"
              required
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              placeholder="En az 8 karakter"
              value={form.password}
              onChange={(e) => updateField('password', e.target.value)}
            />
            {fieldErrors.password && <small className="field-error">{fieldErrors.password}</small>}
          </label>

          {error && (
            <p className="feedback-msg error" role="alert">
              {error}
            </p>
          )}

          <button className="button button-dark" type="submit" disabled={submitting}>
            {submitting ? 'Hesap oluşturuluyor...' : 'Hesap oluştur'} <span>↗</span>
          </button>
        </form>
      </div>
    </main>
  );
}
