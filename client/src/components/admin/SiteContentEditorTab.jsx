import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { resetSiteContent, updateSiteContent, uploadMedia } from '../../api/siteContent';
import { resolveMediaUrl } from '../../api/client';
import { useSiteContent } from '../../context/SiteContentContext';
import { FALLBACK_IMAGE } from '../../utils/format';

const SECTIONS = [
  { id: 'header', number: '01', label: 'Duyuru & Menü', desc: 'Üst şerit, logo yazısı ve navigasyon' },
  { id: 'hero', number: '02', label: 'Hero (Banner)', desc: 'Ana görsel, başlık, buton ve etiketler' },
  { id: 'intro', number: '03', label: 'Hikaye & İstatistik', desc: 'Marka tanıtımı ve öne çıkan maddeler' },
  { id: 'atelier', number: '04', label: 'Atelier', desc: 'Atelier görseli, notlar ve dikey yazı' },
  { id: 'collection', number: '05', label: 'Koleksiyon', desc: 'Koleksiyon başlıkları ve arama metni' },
  { id: 'contact', number: '06', label: 'Manifesto & İletişim', desc: 'Alıntı bandı ve iletişim formu metinleri' },
  { id: 'faq', number: '07', label: 'Sıkça Sorulan Sorular', desc: 'Ana sayfadaki soru ve yanıtlar' },
  { id: 'footer', number: '08', label: 'Footer', desc: 'Alt bilgi, slogan ve sosyal bağlantılar' },
];

function cloneContent(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function CmsCard({ title, description, action, children }) {
  return (
    <div className="cms-card">
      <div className="cms-card-head">
        <div>
          <h3>{title}</h3>
          {description && <p className="muted-copy">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

function CmsField({ label, value, onChange, multiline = false, rows = 3, maxLength, placeholder }) {
  return (
    <label className="cms-field">
      <span>{label}</span>
      {multiline ? (
        <textarea
          rows={rows}
          maxLength={maxLength}
          placeholder={placeholder}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          type="text"
          maxLength={maxLength}
          placeholder={placeholder}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </label>
  );
}

function CmsMediaPicker({ label, hint, imageUrl, uploading, onUpload }) {
  return (
    <div className="cms-media-box">
      <div className="cms-media-thumb">
        <img
          src={resolveMediaUrl(imageUrl)}
          alt={label}
          onError={(e) => {
            e.currentTarget.src = FALLBACK_IMAGE;
          }}
        />
      </div>
      <div className="cms-media-controls">
        <span className="cms-field">
          <span>{label}</span>
          <span className="muted-copy">{imageUrl ? 'Yüklenmiş görsel' : 'Henüz görsel yüklenmedi'}</span>
        </span>
        <div className="cms-media-actions">
          <label className="cms-upload-btn">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 16V4M7 9l5-5 5 5M5 20h14" />
            </svg>
            {uploading ? 'Yükleniyor...' : imageUrl ? 'Görseli Değiştir' : 'Görsel Seç'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              hidden
              onChange={(e) => onUpload(e.target.files?.[0])}
            />
          </label>
          {hint && <span className="muted-copy">{hint}</span>}
        </div>
      </div>
    </div>
  );
}

export default function SiteContentEditorTab() {
  const { content, applyContent, loadError } = useSiteContent();
  const [draft, setDraft] = useState(() => cloneContent(content));
  const [activeSection, setActiveSection] = useState('header');
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    setDraft(cloneContent(content));
  }, [content]);

  const hasChanges = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(content),
    [draft, content]
  );

  const currentSection = SECTIONS.find((s) => s.id === activeSection) || SECTIONS[0];

  function updateField(section, key, value) {
    setDraft((prev) => ({
      ...prev,
      [section]: { ...prev[section], [key]: value },
    }));
  }

  function updateArrayItem(section, arrayKey, index, itemKey, value) {
    setDraft((prev) => {
      const list = [...(prev[section]?.[arrayKey] || [])];
      list[index] = itemKey === null ? value : { ...list[index], [itemKey]: value };
      return { ...prev, [section]: { ...prev[section], [arrayKey]: list } };
    });
  }

  function addArrayItem(section, arrayKey, emptyItem) {
    setDraft((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [arrayKey]: [...(prev[section]?.[arrayKey] || []), emptyItem],
      },
    }));
  }

  function removeArrayItem(section, arrayKey, index) {
    setDraft((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [arrayKey]: (prev[section]?.[arrayKey] || []).filter((_, i) => i !== index),
      },
    }));
  }

  function moveArrayItem(section, arrayKey, index, direction) {
    setDraft((prev) => {
      const list = [...(prev[section]?.[arrayKey] || [])];
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= list.length) return prev;
      [list[index], list[nextIndex]] = [list[nextIndex], list[index]];
      return { ...prev, [section]: { ...prev[section], [arrayKey]: list } };
    });
  }

  async function handleImageUpload(section, key, file) {
    if (!file) return;
    const fieldId = `${section}.${key}`;
    setUploadingField(fieldId);
    setFeedback({ type: '', text: '' });
    try {
      const res = await uploadMedia(file);
      if (res?.url) {
        updateField(section, key, res.path);
        setFeedback({ type: 'success', text: 'Görsel yüklendi. Kaydetmeyi unutmayın.' });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setUploadingField('');
    }
  }

  async function handleSave(e) {
    if (e) e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', text: '' });
    try {
      const saved = await updateSiteContent(draft);
      applyContent(saved || draft);
      setFeedback({ type: 'success', text: 'Site içeriği kaydedildi ve tüm sayfalarda güncellendi.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  function handleDiscard() {
    setDraft(cloneContent(content));
    setFeedback({ type: '', text: '' });
  }

  async function handleReset() {
    if (!window.confirm('Tüm site yazılarını, fotoğraflarını, menüyü ve footerı varsayılana sıfırlamak istediğinize emin misiniz?')) {
      return;
    }
    setSaving(true);
    setFeedback({ type: '', text: '' });
    try {
      const defaults = await resetSiteContent();
      applyContent(defaults);
      setFeedback({ type: 'success', text: 'Site içeriği varsayılan ayarlara sıfırlandı.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  function renderLinkRows(section, arrayKey, placeholderHref) {
    const items = draft[section]?.[arrayKey] || [];
    return (
      <div className="cms-array-list">
        {items.map((link, idx) => (
          <div key={idx} className="cms-array-row">
            <input
              type="text"
              placeholder="Etiket"
              value={link.label || ''}
              onChange={(e) => updateArrayItem(section, arrayKey, idx, 'label', e.target.value)}
            />
            <input
              type="text"
              placeholder={placeholderHref}
              value={link.href || ''}
              onChange={(e) => updateArrayItem(section, arrayKey, idx, 'href', e.target.value)}
            />
            <div className="cms-row-controls">
              <button type="button" className="cms-mini-btn" title="Yukarı taşı" aria-label="Yukarı taşı" disabled={idx === 0} onClick={() => moveArrayItem(section, arrayKey, idx, -1)}>Üst</button>
              <button type="button" className="cms-mini-btn" title="Aşağı taşı" aria-label="Aşağı taşı" disabled={idx === items.length - 1} onClick={() => moveArrayItem(section, arrayKey, idx, 1)}>Alt</button>
              <button type="button" className="cms-mini-btn danger" title="Sil" onClick={() => removeArrayItem(section, arrayKey, idx)}>×</button>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <section className="dashboard-section cms-editor-layout">
      {loadError && (
        <div className="state-box state-box-error" style={{ gridColumn: '1 / -1' }}>
          <p>{loadError}</p>
        </div>
      )}
      <aside className="cms-sidebar">
        <div className="cms-sidebar-head">
          <p className="eyebrow">Sayfa Bölümleri</p>
          <span className={`cms-status-dot${hasChanges ? ' is-dirty' : ''}`}>
            {hasChanges ? 'Değişiklik var' : 'Güncel'}
          </span>
        </div>

        <nav className="cms-nav-list" aria-label="Site içeriği bölümleri">
          {SECTIONS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              className={`cms-nav-btn${activeSection === sec.id ? ' active' : ''}`}
              onClick={() => setActiveSection(sec.id)}
            >
              <span className="cms-nav-num">{sec.number}</span>
              <span className="cms-nav-text">
                <strong>{sec.label}</strong>
                <small>{sec.desc}</small>
              </span>
            </button>
          ))}
        </nav>

        <div className="cms-sidebar-actions">
          <button type="button" className="button button-dark" onClick={handleSave} disabled={saving || !hasChanges}>
            {saving ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
          </button>
          <div className="cms-sidebar-secondary">
            {hasChanges && (
              <button type="button" className="text-link-btn" onClick={handleDiscard} disabled={saving}>
                Geri Al
              </button>
            )}
            <button type="button" className="text-link-btn danger" onClick={handleReset} disabled={saving}>
              Varsayılana Sıfırla
            </button>
          </div>
        </div>
      </aside>

      <form key={activeSection} className="cms-main" onSubmit={handleSave}>
        <header className="cms-section-header">
          <div>
            <p className="eyebrow">Bölüm {currentSection.number} / 0{SECTIONS.length}</p>
            <h2>{currentSection.label}</h2>
            <p className="muted-copy">{currentSection.desc}</p>
          </div>
          <Link to="/" className="button button-outline cms-preview-link" target="_blank">
            Siteyi Gör
          </Link>
        </header>

        {feedback.text && <p className={`feedback-banner ${feedback.type}`}>{feedback.text}</p>}

        {activeSection === 'header' && (
          <div className="cms-stack">
            <CmsCard
              title="Üst Duyuru Bandı"
              description="Sayfanın en üstünde görünen ince kampanya ve sezon şeridi."
              action={
                <label className="cms-switch">
                  <input
                    type="checkbox"
                    checked={draft.announcement?.visible !== false}
                    onChange={(e) => updateField('announcement', 'visible', e.target.checked)}
                  />
                  <span className="cms-switch-track" />
                  <span className="cms-switch-label">
                    {draft.announcement?.visible !== false ? 'Görünür' : 'Gizli'}
                  </span>
                </label>
              }
            >
              <div className="cms-field-grid">
                <CmsField label="Duyuru Metni" value={draft.announcement?.text} onChange={(v) => updateField('announcement', 'text', v)} />
                <CmsField label="Marka Soneki (• sonrası)" value={draft.announcement?.brandSuffix} onChange={(v) => updateField('announcement', 'brandSuffix', v)} />
              </div>
            </CmsCard>

            <CmsCard
              title="Header & Menü"
              description="Sol üstteki logo yazısı ve navigasyon bağlantıları."
              action={
                <button
                  type="button"
                  className="cms-add-btn"
                  onClick={() => addArrayItem('header', 'navLinks', { label: 'Yeni Link', href: '/collection' })}
                >
                  + Bağlantı Ekle
                </button>
              }
            >
              <CmsField label="Marka Adı (Logo Yazısı)" value={draft.header?.brandName} onChange={(v) => updateField('header', 'brandName', v)} />
              <div className="cms-array-block">
                <span className="cms-sublabel">Menü Bağlantıları</span>
                {renderLinkRows('header', 'navLinks', 'Hedef (Örn: /collection)')}
              </div>
            </CmsCard>
          </div>
        )}

        {activeSection === 'hero' && (
          <div className="cms-stack">
            <CmsCard title="Hero Görseli" description="Ana sayfa açılışında sol tarafta görünen tam boy görsel.">
              <CmsMediaPicker
                label="Hero Fotoğraf"
                hint="JPG, PNG veya WEBP"
                imageUrl={draft.hero?.imageUrl}
                uploading={uploadingField === 'hero.imageUrl'}
                onUpload={(file) => handleImageUpload('hero', 'imageUrl', file)}
              />
              <div className="cms-field-grid">
                <CmsField label="Görsel Alt Metni" value={draft.hero?.imageAlt} onChange={(v) => updateField('hero', 'imageAlt', v)} />
                <CmsField label="Sol Alt Etiket" value={draft.hero?.imageLabelPrefix} onChange={(v) => updateField('hero', 'imageLabelPrefix', v)} />
              </div>
              <CmsField label="Sağ Alt Etiket (Credit)" value={draft.hero?.imageCredit} onChange={(v) => updateField('hero', 'imageCredit', v)} />
            </CmsCard>

            <CmsCard title="Başlık & Açıklama" description="Hero sağ tarafındaki sezon bilgisi ve ana slogan.">
              <div className="cms-field-grid-3">
                <CmsField label="Kicker No" value={draft.hero?.kickerNumber} onChange={(v) => updateField('hero', 'kickerNumber', v)} />
                <CmsField label="Sezon Yazısı" value={draft.hero?.kickerText} onChange={(v) => updateField('hero', 'kickerText', v)} />
                <CmsField label="Üst Başlık (Eyebrow)" value={draft.hero?.eyebrow} onChange={(v) => updateField('hero', 'eyebrow', v)} />
              </div>
              <div className="cms-field-grid">
                <CmsField label="Ana Başlık 1. Satır" value={draft.hero?.titleLine1} onChange={(v) => updateField('hero', 'titleLine1', v)} />
                <CmsField label="Vurgulu (İtalik) 2. Satır" value={draft.hero?.titleEmphasis} onChange={(v) => updateField('hero', 'titleEmphasis', v)} />
              </div>
              <CmsField label="Giriş Paragrafı" multiline rows={3} value={draft.hero?.intro} onChange={(v) => updateField('hero', 'intro', v)} />
            </CmsCard>

            <CmsCard
              title="Aksiyon Butonu & Etiketler"
              description="Alt kısımdaki buton ve kategori etiketleri."
              action={
                <button type="button" className="cms-add-btn" onClick={() => addArrayItem('hero', 'tags', 'Yeni Etiket')}>
                  + Etiket Ekle
                </button>
              }
            >
              <div className="cms-field-grid">
                <CmsField label="Buton Yazısı" value={draft.hero?.ctaLabel} onChange={(v) => updateField('hero', 'ctaLabel', v)} />
                <CmsField label="Buton Hedefi" value={draft.hero?.ctaHref} onChange={(v) => updateField('hero', 'ctaHref', v)} />
              </div>
              <div className="cms-array-block">
                <span className="cms-sublabel">Alt Etiketler (Tags)</span>
                <div className="cms-tags-grid">
                  {(draft.hero?.tags || []).map((tag, idx) => (
                    <div key={idx} className="cms-tag-chip-input">
                      <input type="text" value={tag} onChange={(e) => updateArrayItem('hero', 'tags', idx, null, e.target.value)} />
                      <button type="button" className="cms-mini-btn danger" title="Sil" onClick={() => removeArrayItem('hero', 'tags', idx)}>×</button>
                    </div>
                  ))}
                </div>
              </div>
            </CmsCard>
          </div>
        )}

        {activeSection === 'intro' && (
          <div className="cms-stack">
            <CmsCard title="Hikaye Metinleri" description="Marka yaklaşımını anlatan giriş bloğu.">
              <CmsField label="Üst Küçük Başlık (Eyebrow)" value={draft.intro?.eyebrow} onChange={(v) => updateField('intro', 'eyebrow', v)} />
              <div className="cms-field-grid-3">
                <CmsField label="Başlık 1. Satır" value={draft.intro?.titleLine1} onChange={(v) => updateField('intro', 'titleLine1', v)} />
                <CmsField label="İtalik Vurgu" value={draft.intro?.titleEmphasis} onChange={(v) => updateField('intro', 'titleEmphasis', v)} />
                <CmsField label="Başlık Devamı" value={draft.intro?.titleSuffix} onChange={(v) => updateField('intro', 'titleSuffix', v)} />
              </div>
              <CmsField label="Açıklama Metni" multiline rows={3} value={draft.intro?.description} onChange={(v) => updateField('intro', 'description', v)} />
              <div className="cms-field-grid">
                <CmsField label="Bağlantı Yazısı" value={draft.intro?.linkLabel} onChange={(v) => updateField('intro', 'linkLabel', v)} />
                <CmsField label="Bağlantı Hedefi" value={draft.intro?.linkHref} onChange={(v) => updateField('intro', 'linkHref', v)} />
              </div>
            </CmsCard>

            <CmsCard
              title="Öne Çıkan Maddeler"
              description="Hikaye bölümünün altındaki numaralı özellikler."
              action={
                <button type="button" className="cms-add-btn" onClick={() => addArrayItem('intro', 'stats', { number: '04', line1: 'Yeni', line2: 'özellik' })}>
                  + Madde Ekle
                </button>
              }
            >
              <div className="cms-array-list">
                {(draft.intro?.stats || []).map((stat, idx) => (
                  <div key={idx} className="cms-array-row cms-array-row-3">
                    <input type="text" placeholder="No" value={stat.number || ''} onChange={(e) => updateArrayItem('intro', 'stats', idx, 'number', e.target.value)} />
                    <input type="text" placeholder="1. Satır" value={stat.line1 || ''} onChange={(e) => updateArrayItem('intro', 'stats', idx, 'line1', e.target.value)} />
                    <input type="text" placeholder="2. Satır" value={stat.line2 || ''} onChange={(e) => updateArrayItem('intro', 'stats', idx, 'line2', e.target.value)} />
                    <button type="button" className="cms-mini-btn danger" title="Sil" onClick={() => removeArrayItem('intro', 'stats', idx)}>×</button>
                  </div>
                ))}
              </div>
            </CmsCard>
          </div>
        )}

        {activeSection === 'atelier' && (
          <div className="cms-stack">
            <CmsCard title="Atelier Görseli" description="Editorial portre fotoğrafı ve kenar detayları.">
              <CmsMediaPicker
                label="Atelier Fotoğraf"
                hint="Dikey portre önerilir"
                imageUrl={draft.atelier?.imageUrl}
                uploading={uploadingField === 'atelier.imageUrl'}
                onUpload={(file) => handleImageUpload('atelier', 'imageUrl', file)}
              />
              <div className="cms-field-grid">
                <CmsField label="Görsel Etiketi (Badge)" value={draft.atelier?.imageBadge} onChange={(v) => updateField('atelier', 'imageBadge', v)} />
                <CmsField label="Dikey Harfler (Sağ Kenar)" maxLength={8} value={draft.atelier?.verticalLetters} onChange={(v) => updateField('atelier', 'verticalLetters', v)} />
              </div>
            </CmsCard>

            <CmsCard title="Atelier Metinleri" description="Bölüm başlığı, açıklama ve yönlendirme bağlantısı.">
              <CmsField label="Üst Küçük Başlık (Eyebrow)" value={draft.atelier?.eyebrow} onChange={(v) => updateField('atelier', 'eyebrow', v)} />
              <div className="cms-field-grid">
                <CmsField label="Başlık 1. Satır" value={draft.atelier?.titleLine1} onChange={(v) => updateField('atelier', 'titleLine1', v)} />
                <CmsField label="Başlık İtalik 2. Satır" value={draft.atelier?.titleEmphasis} onChange={(v) => updateField('atelier', 'titleEmphasis', v)} />
              </div>
              <CmsField label="Açıklama Metni" multiline rows={3} value={draft.atelier?.description} onChange={(v) => updateField('atelier', 'description', v)} />
              <div className="cms-field-grid">
                <CmsField label="Bağlantı Yazısı" value={draft.atelier?.linkLabel} onChange={(v) => updateField('atelier', 'linkLabel', v)} />
                <CmsField label="Bağlantı Hedefi" value={draft.atelier?.linkHref} onChange={(v) => updateField('atelier', 'linkHref', v)} />
              </div>
            </CmsCard>
          </div>
        )}

        {activeSection === 'collection' && (
          <div className="cms-stack">
            <CmsCard title="Koleksiyon Bölümü" description="Ürün vitrininin üst başlıkları ve arama kutusu metni.">
              <CmsField label="Üst Küçük Başlık (Eyebrow)" value={draft.collection?.eyebrow} onChange={(v) => updateField('collection', 'eyebrow', v)} />
              <div className="cms-field-grid">
                <CmsField label="Başlık 1. Satır" value={draft.collection?.titleLine1} onChange={(v) => updateField('collection', 'titleLine1', v)} />
                <CmsField label="Başlık İtalik 2. Satır" value={draft.collection?.titleEmphasis} onChange={(v) => updateField('collection', 'titleEmphasis', v)} />
              </div>
              <div className="cms-field-grid">
                <CmsField label="Sağ Not 1. Satır" value={draft.collection?.noteLine1} onChange={(v) => updateField('collection', 'noteLine1', v)} />
                <CmsField label="Sağ Not 2. Satır" value={draft.collection?.noteLine2} onChange={(v) => updateField('collection', 'noteLine2', v)} />
              </div>
              <CmsField label="Arama Kutusu Placeholder" value={draft.collection?.searchPlaceholder} onChange={(v) => updateField('collection', 'searchPlaceholder', v)} />
            </CmsCard>

          </div>
        )}

        {activeSection === 'contact' && (
          <div className="cms-stack">
            <CmsCard title="Manifesto / Alıntı Bandı" description="Sayfa ortasında tam genişlikte görünen marka sözü.">
              <div className="cms-field-grid">
                <CmsField label="Alıntı 1. Satır" value={draft.quote?.line1} onChange={(v) => updateField('quote', 'line1', v)} />
                <CmsField label="Alıntı İtalik 2. Satır" value={draft.quote?.emphasis} onChange={(v) => updateField('quote', 'emphasis', v)} />
              </div>
              <CmsField label="Alt İmza" value={draft.quote?.attribution} onChange={(v) => updateField('quote', 'attribution', v)} />
            </CmsCard>

            <CmsCard title="İletişim Bölümü" description="İletişim formu başlığı, açıklaması ve onay mesajı.">
              <CmsField label="Üst Küçük Başlık (Eyebrow)" value={draft.contact?.eyebrow} onChange={(v) => updateField('contact', 'eyebrow', v)} />
              <div className="cms-field-grid">
                <CmsField label="Başlık 1. Satır" value={draft.contact?.titleLine1} onChange={(v) => updateField('contact', 'titleLine1', v)} />
                <CmsField label="Başlık İtalik 2. Satır" value={draft.contact?.titleEmphasis} onChange={(v) => updateField('contact', 'titleEmphasis', v)} />
              </div>
              <CmsField label="Açıklama Metni" multiline rows={2} value={draft.contact?.description} onChange={(v) => updateField('contact', 'description', v)} />
              <div className="cms-field-grid">
                <CmsField label="Gönder Buton Yazısı" value={draft.contact?.buttonLabel} onChange={(v) => updateField('contact', 'buttonLabel', v)} />
                <CmsField label="Başarılı Gönderim Mesajı" value={draft.contact?.successMessage} onChange={(v) => updateField('contact', 'successMessage', v)} />
              </div>
            </CmsCard>
          </div>
        )}

        {activeSection === 'faq' && (
          <div className="cms-stack">
            <CmsCard
              title="Sıkça Sorulan Sorular"
              description="Ana sayfadaki soru ve yanıtları düzenleyin, sıralayın veya yenilerini ekleyin."
              action={
                <button
                  type="button"
                  className="cms-add-btn"
                  onClick={() => addArrayItem('faq', 'items', { question: '', answer: '' })}
                >
                  + Soru Ekle
                </button>
              }
            >
              <div className="cms-faq-list">
                {(draft.faq?.items || []).map((item, idx) => (
                  <div className="cms-faq-row" key={idx}>
                    <div className="cms-faq-fields">
                      <CmsField
                        label={`Soru ${String(idx + 1).padStart(2, '0')}`}
                        value={item.question}
                        onChange={(v) => updateArrayItem('faq', 'items', idx, 'question', v)}
                      />
                      <CmsField
                        label="Yanıt"
                        multiline
                        rows={2}
                        value={item.answer}
                        onChange={(v) => updateArrayItem('faq', 'items', idx, 'answer', v)}
                      />
                    </div>
                    <div className="cms-row-controls">
                      <button type="button" className="cms-mini-btn" title="Yukarı taşı" aria-label="Soruyu yukarı taşı" disabled={idx === 0} onClick={() => moveArrayItem('faq', 'items', idx, -1)}>Üst</button>
                      <button type="button" className="cms-mini-btn" title="Aşağı taşı" aria-label="Soruyu aşağı taşı" disabled={idx === (draft.faq?.items || []).length - 1} onClick={() => moveArrayItem('faq', 'items', idx, 1)}>Alt</button>
                      <button type="button" className="cms-mini-btn danger" title="Sil" aria-label="Soruyu sil" onClick={() => removeArrayItem('faq', 'items', idx)}>×</button>
                    </div>
                  </div>
                ))}
                {!(draft.faq?.items || []).length && <p className="muted-copy">Henüz soru eklenmedi.</p>}
              </div>
            </CmsCard>
          </div>
        )}

        {activeSection === 'footer' && (
          <div className="cms-stack">
            <CmsCard title="Footer Bilgileri" description="Sayfa altındaki koyu şeritte yer alan marka ve telif bilgisi.">
              <div className="cms-field-grid">
                <CmsField label="Marka Adı" value={draft.footer?.brandName} onChange={(v) => updateField('footer', 'brandName', v)} />
                <CmsField label="Slogan (Tagline)" value={draft.footer?.tagline} onChange={(v) => updateField('footer', 'tagline', v)} />
              </div>
              <CmsField label="Telif Hakkı (Copyright)" value={draft.footer?.copyright} onChange={(v) => updateField('footer', 'copyright', v)} />
            </CmsCard>

            <CmsCard
              title="Footer Bağlantıları"
              description="Instagram, e-posta veya diğer hızlı bağlantılar."
              action={
                <button type="button" className="cms-add-btn" onClick={() => addArrayItem('footer', 'links', { label: 'Yeni Link', href: 'https://' })}>
                  + Bağlantı Ekle
                </button>
              }
            >
              {renderLinkRows('footer', 'links', 'URL (https://..., mailto:...)')}
            </CmsCard>
          </div>
        )}

        <footer className="cms-bottom-bar">
          <span className="muted-copy">
            {hasChanges ? 'Kaydedilmemiş değişiklikleriniz var.' : 'Tüm değişiklikler kaydedildi.'}
          </span>
          <div className="cms-bottom-actions">
            {hasChanges && (
              <button type="button" className="button button-outline" onClick={handleDiscard} disabled={saving}>
                Geri Al
              </button>
            )}
            <button type="submit" className="button button-dark" disabled={saving || !hasChanges}>
              {saving ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
            </button>
          </div>
        </footer>
      </form>
    </section>
  );
}
