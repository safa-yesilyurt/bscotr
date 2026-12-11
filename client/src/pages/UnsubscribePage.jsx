import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { unsubscribeFromCampaigns } from '../api/marketing';

export default function UnsubscribePage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleUnsubscribe() {
    if (!token || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      await unsubscribeFromCampaigns(token);
      setStatus('Kampanya e-postası aboneliğiniz sonlandırıldı.');
    } catch (requestError) {
      setError(requestError.message || 'İşlem tamamlanamadı. Lütfen daha sonra tekrar deneyin.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="unsubscribe-page section-pad">
      <section className="unsubscribe-card">
        <p className="eyebrow">BSCO / E-posta Tercihleri</p>
        <h1>{status ? 'Tercihiniz güncellendi.' : 'Kampanya e-postaları'}</h1>
        {status ? (
          <p role="status">{status}</p>
        ) : (
          <>
            <p>BSCO kampanya ve yeni ürün e-postalarını almak istemiyorsanız aboneliğinizi sonlandırabilirsiniz.</p>
            {error && <p className="feedback-msg error" role="alert">{error}</p>}
            <button
              type="button"
              className="button button-dark"
              disabled={!token || submitting}
              onClick={handleUnsubscribe}
            >
              {submitting ? 'Güncelleniyor...' : 'Abonelikten çık'}
            </button>
            {!token && <p className="feedback-msg error">Abonelik bağlantısı geçersiz.</p>}
          </>
        )}
        <Link to="/" className="text-link">BSCO ana sayfasına dön</Link>
      </section>
    </main>
  );
}
