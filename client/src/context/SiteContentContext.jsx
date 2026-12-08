import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getSiteContent } from '../api/siteContent';
import { ATELIER_IMAGE, HERO_IMAGE } from '../utils/format';

export const DEFAULT_SITE_CONTENT = {
  announcement: {
    visible: true,
    text: 'Yeni sezon: Işığın sana ait olduğu geceler',
    brandSuffix: 'BSCO',
  },
  header: {
    brandName: 'BSCO',
    navLinks: [
      { label: 'BS Collection', href: '/collection' },
      { label: 'İletişim', href: '/contact' },
    ],
  },
  hero: {
    imageUrl: HERO_IMAGE,
    imageAlt: 'Siyah balık kesim özel davet abiyesi',
    imageLabelPrefix: 'BS COLLECTION / Look 01',
    imageCredit: 'Noir Élan / Special Event',
    kickerNumber: '01',
    kickerText: 'Yeni sezon / 2026',
    eyebrow: 'Özel tasarım abiye',
    titleLine1: 'Gecenin',
    titleEmphasis: 'başrolü.',
    intro: 'Her çizgisi zarafeti, her detayı güçlü bir duruşu yansıtan seçkin tasarımlar.',
    tags: ['Nişan', 'Özel Davet', 'İstanbul'],
    ctaLabel: 'Koleksiyonu gör',
    ctaHref: '/collection',
  },
  intro: {
    eyebrow: 'Bir elbiseden fazlası',
    titleLine1: 'Vücudunla birlikte',
    titleEmphasis: 'hareket eden',
    titleSuffix: 'tasarımlar.',
    description:
      'BSCO, gecenin iz bırakan anları için tasarlanır. Kusursuz oranlar, güçlü siluetler ve zahmetsiz bir zarafet anlayışı tek bir imzada buluşur.',
    linkLabel: 'BSCO dünyasını keşfet',
    linkHref: '/contact',
    stats: [
      { number: '01', line1: 'Özgün', line2: 'siluetler' },
      { number: '02', line1: 'Özenle seçilmiş', line2: 'kumaşlar' },
      { number: '03', line1: 'Sana özel', line2: 'dokunuşlar' },
    ],
  },
  atelier: {
    imageUrl: ATELIER_IMAGE,
    imageAlt: 'BSCO evening gown details',
    imageBadge: 'BSCO / 2026',
    eyebrow: 'Atelier notes / 04',
    titleLine1: 'Kesim,',
    titleEmphasis: 'bir tavırdır.',
    description:
      'Yere kadar uzanan her çizgi, zarafeti güçlü bir duruşa dönüştürür. Biz yalnızca bir elbise değil, gecenin hatırlanacak anını tasarlıyoruz.',
    linkLabel: 'Özel tasarım için yaz',
    linkHref: '/contact',
    verticalLetters: 'BSCO',
  },
  collection: {
    eyebrow: 'BS Collection / 01',
    titleLine1: 'Bu gecenin',
    titleEmphasis: 'favorileri.',
    noteLine1: 'Her parça, ışığı farklı yakalar.',
    noteLine2: 'Sen hangisisin?',
    searchPlaceholder: 'Tasarım veya kumaş ara...',
  },
  quote: {
    line1: 'Bir BSCO kadını',
    emphasis: 'girdiği odayı değiştirir.',
    attribution: '— BSCO manifesto',
  },
  contact: {
    eyebrow: '03 — Buluşalım',
    titleLine1: 'Gecen için',
    titleEmphasis: 'hazır mısın?',
    description: 'Özel ölçü, stil önerisi veya koleksiyon hakkında bilgi için bize yaz.',
    buttonLabel: 'Mesaj gönder',
    successMessage: 'Mesajın için teşekkürler. En kısa sürede sana döneceğiz.',
  },
  faq: {
    items: [
      {
        question: 'Özel tasarım için nasıl iletişime geçebilirim?',
        answer: 'Talebinizi İletişim formundan iletebilirsiniz. Ekibimiz en kısa sürede size dönüş yapacaktır.',
      },
      {
        question: 'Doğru bedenimi nasıl belirleyebilirim?',
        answer: 'Ürün sayfasındaki beden ölçü tablosunu kendi ölçülerinizle karşılaştırabilirsiniz. Ölçüleriniz iki beden arasında kalıyorsa ekibimize ulaşarak doğru beden için öneri alabilirsiniz.',
      },
      {
        question: 'Ödeme seçenekleri nelerdir?',
        answer: 'Havale / EFT’de %5 indirim uygulanır. Kredi kartıyla ödeme yakında eklenecektir.',
      },
      {
        question: 'Siparişimi nereden takip edebilirim?',
        answer: 'Siparişlerinizi Hesabım > Siparişlerim bölümünden takip edebilirsiniz.',
      },
      {
        question: 'İade ve değişim koşulları nelerdir?',
        answer: 'İade yapılmamaktadır. Değişim talebiniz için sipariş bilgilerinizle İletişim bölümünden bize ulaşabilirsiniz.',
      },
      {
        question: 'Ne zaman ürün değerlendirmesi yazabilirim?',
        answer: 'Tamamlanan siparişinizdeki ürünü, ürün sayfasından değerlendirebilirsiniz.',
      },
    ],
  },
  footer: {
    brandName: 'BSCO',
    tagline: 'Geceye iz bırak.',
    links: [
      { label: 'Instagram', href: 'https://www.instagram.com/bscotr/' },
      { label: 'hello@bsco.com', href: 'mailto:hello@bsco.com' },
    ],
    copyright: '© 2026 BSCO',
  },
};

function mergeContent(base, incoming) {
  if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
    return base;
  }
  const result = { ...base };
  for (const key of Object.keys(base)) {
    const baseVal = base[key];
    const incomingVal = incoming[key];
    if (incomingVal === undefined || incomingVal === null) continue;
    if (Array.isArray(baseVal)) {
      result[key] = Array.isArray(incomingVal) ? incomingVal : baseVal;
    } else if (typeof baseVal === 'object' && baseVal !== null) {
      result[key] = mergeContent(baseVal, incomingVal);
    } else {
      result[key] = incomingVal;
    }
  }
  if (Array.isArray(base.items) && Array.isArray(result.items)) {
    const paymentFaq = base.items.find((item) => /ödeme seçenekleri/i.test(item.question || ''));
    if (paymentFaq) {
      result.items = result.items.map((item) =>
        /ödeme seçenekleri/i.test(item.question || '')
          ? { ...item, answer: paymentFaq.answer }
          : item
      );
    }
  }
  return result;
}

const SiteContentContext = createContext(null);

export function SiteContentProvider({ children }) {
  const [content, setContent] = useState(DEFAULT_SITE_CONTENT);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const refreshContent = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await getSiteContent();
      setContent(mergeContent(DEFAULT_SITE_CONTENT, data));
    } catch (err) {
      setContent(DEFAULT_SITE_CONTENT);
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshContent();
  }, [refreshContent]);

  const applyContent = useCallback((nextContent) => {
    setContent(mergeContent(DEFAULT_SITE_CONTENT, nextContent));
  }, []);

  const value = useMemo(
    () => ({
      content,
      loading,
      loadError,
      refreshContent,
      applyContent,
    }),
    [content, loading, loadError, refreshContent, applyContent]
  );

  return (
    <SiteContentContext.Provider value={value}>
      {children}
    </SiteContentContext.Provider>
  );
}

export function useSiteContent() {
  const ctx = useContext(SiteContentContext);
  if (!ctx) {
    throw new Error('useSiteContent must be used within SiteContentProvider');
  }
  return ctx;
}
