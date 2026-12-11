import { useEffect, useState } from 'react';
import {
  getAdminCampaignTemplate,
  saveAdminCampaignTemplate,
  sendAdminCampaign,
} from '../../api/admin';

const EMPTY_TEMPLATE = {
  subject: '',
  heading: '',
  content: '',
  buttonText: '',
  buttonUrl: '',
};

export default function AdminCampaignTab({ isActive }) {
  const [template, setTemplate] = useState(EMPTY_TEMPLATE);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    if (!isActive) return undefined;
    let cancelled = false;
    setLoading(true);
    getAdminCampaignTemplate()
      .then((data) => {
        if (!cancelled) setTemplate({ ...EMPTY_TEMPLATE, ...data });
      })
      .catch((error) => {
        if (!cancelled) setFeedback({ type: 'error', text: error.message });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isActive]);

  function updateField(field, value) {
    setTemplate((current) => ({ ...current, [field]: value }));
  }

  function validate() {
    if (!template.subject.trim() || !template.heading.trim() || !template.content.trim()) {
      setFeedback({ type: 'error', text: 'Konu, başlık ve e-posta içeriği zorunludur.' });
      return false;
    }
    if (template.buttonUrl && !/^https?:\/\/\S+$/i.test(template.buttonUrl.trim())) {
      setFeedback({ type: 'error', text: 'Buton bağlantısı http:// veya https:// ile başlamalıdır.' });
      return false;
    }
    if (Boolean((template.buttonText || '').trim()) !== Boolean((template.buttonUrl || '').trim())) {
      setFeedback({ type: 'error', text: 'Buton metni ve bağlantısını birlikte doldurun veya ikisini de boş bırakın.' });
      return false;
    }
    return true;
  }

  async function handleSave(event) {
    event.preventDefault();
    if (!validate()) return;
    setSaving(true);
    setFeedback({ type: '', text: '' });
    try {
      const saved = await saveAdminCampaignTemplate(template);
      setTemplate({ ...EMPTY_TEMPLATE, ...saved });
      setFeedback({ type: 'success', text: 'Kampanya e-posta şablonu kaydedildi.' });
    } catch (error) {
      setFeedback({ type: 'error', text: error.message });
    } finally {
      setSaving(false);
    }
  }

  async function handleSend() {
    if (!validate()) return;
    setSending(true);
    setFeedback({ type: '', text: '' });
    try {
      const saved = await saveAdminCampaignTemplate(template);
      setTemplate({ ...EMPTY_TEMPLATE, ...saved });
      const result = await sendAdminCampaign();
      setFeedback({
        type: 'success',
        text: result.recipientCount > 0
          ? `${result.recipientCount} izinli müşteriye kampanya e-postası gönderim kuyruğuna alındı.`
          : 'Kampanya izni veren müşteri bulunamadı. Müşteriler hesaplarındaki E-posta Tercihleri bölümünden izin verebilir.',
      });
    } catch (error) {
      setFeedback({ type: 'error', text: error.message });
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="dashboard-section admin-campaign">
      <div className="admin-campaign-intro">
        <p className="eyebrow">Müşteri İletişimi</p>
        <h2>Kampanya e-postası</h2>
        <p className="muted-copy">
          Hazır BSCO tasarımını kullanarak konu, başlık ve içeriği düzenleyin.
          E-postalar yalnızca kampanya izni veren müşterilere gönderilir.
        </p>
      </div>
      {loading ? (
        <div className="state-box">Şablon yükleniyor...</div>
      ) : (
        <form className="editorial-form admin-campaign-form" onSubmit={handleSave}>
          <label>
            E-posta konusu
            <input
              value={template.subject}
              maxLength={150}
              onChange={(event) => updateField('subject', event.target.value)}
              required
            />
          </label>
          <label>
            Başlık
            <input
              value={template.heading}
              maxLength={150}
              onChange={(event) => updateField('heading', event.target.value)}
              required
            />
          </label>
          <label>
            E-posta içeriği
            <textarea
              rows={7}
              maxLength={10000}
              value={template.content}
              onChange={(event) => updateField('content', event.target.value)}
              required
            />
            <small>Yeni satırlar e-postada korunur.</small>
          </label>
          <div className="form-row-2">
            <label>
              Buton metni (isteğe bağlı)
              <input
                value={template.buttonText}
                maxLength={60}
                onChange={(event) => updateField('buttonText', event.target.value)}
              />
            </label>
            <label>
              Buton bağlantısı (isteğe bağlı)
              <input
                type="url"
                placeholder="https://bsco.tr/collection"
                value={template.buttonUrl}
                maxLength={1000}
                onChange={(event) => updateField('buttonUrl', event.target.value)}
              />
            </label>
          </div>
          {feedback.text && (
            <p className={`feedback-msg ${feedback.type}`} role="status">{feedback.text}</p>
          )}
          <div className="admin-campaign-actions">
            <button type="submit" className="button button-outline" disabled={saving || sending}>
              {saving ? 'Kaydediliyor...' : 'Şablonu kaydet'}
            </button>
            <button type="button" className="button button-dark" onClick={handleSend} disabled={saving || sending}>
              {sending ? 'Gönderim hazırlanıyor...' : 'İzinli müşterilere gönder'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
