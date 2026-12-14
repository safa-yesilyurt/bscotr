import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getSiteContent } from '../api/siteContent';
import { getWhatsAppUrl, WHATSAPP_MESSAGES } from '../utils/whatsapp';
import { ATELIER_IMAGE, HERO_IMAGE } from '../utils/format';

export const DEFAULT_SITE_CONTENT = {
  announcement: {
    visible: true,
    text: 'Açılışa özel indirim kodu: BS10',
    brandSuffix: '',
  },
  header: {
    brandName: 'BSCO',
    navLinks: [
      { label: 'BS Collection', href: '/collection' },
      { label: 'İletişim', href: getWhatsAppUrl(WHATSAPP_MESSAGES.contact) },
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
    linkHref: getWhatsAppUrl(WHATSAPP_MESSAGES.customDesign),
    verticalLetters: 'BSCO',
  },
  collection: {
    searchPlaceholder: 'Tasarım ara...',
    description: 'BS Collection özel günler için abiye ve gece elbisesi tasarımları sunar. Koleksiyonda nişan elbiseleri ve balık kesim modeller yer alır. Tasarımları inceleyerek size uygun modeli ve bedeni keşfedin.',
  },
  quote: {
    line1: 'Bir BSCO kadını',
    emphasis: 'girdiği odayı değiştirir.',
    attribution: '— BSCO manifesto',
  },
  faq: {
    items: [
      {
        question: 'Beden seçerken nelere dikkat etmeliyim?',
        answer: 'Her ürünün sayfasındaki beden ve stok seçeneklerini kontrol edin. Beden konusunda kararsız kalırsanız WhatsApp üzerinden bize danışabilirsiniz.',
      },
      {
        question: 'Hangi ödeme yöntemlerini kullanabilirim?',
        answer: 'Şu anda havale / EFT ile ödeme kabul ediyoruz. Bu yöntemde %5 indirim uygulanır; ödeme ve hesap bilgilerini sipariş sırasında ve Hesabım > Siparişlerim bölümünde görebilirsiniz.',
      },
      {
        question: 'Siparişimi nasıl takip edebilirim?',
        answer: 'Siparişiniz kargoya verildiğinde takip numaranız e-posta adresinize gönderilir. Takip kodunu Hesabım > Siparişlerim bölümünde de görüntüleyebilirsiniz.',
      },
      {
        question: 'İade ve değişim koşulları nelerdir?',
        answer: 'Tasarımlarımızın özel dikim ve siparişe göre hazırlanan ürünlerden oluşması nedeniyle iade kabul edemiyoruz. Değişim talebiniz için WhatsApp üzerinden bize ulaşın.',
      },
      {
        question: 'Siparişimle ilgili destek için size nasıl ulaşabilirim?',
        answer: 'WhatsApp üzerinden sipariş numaranızla birlikte talebinizi iletin. Konuyu daha hızlı inceleyebilmemiz için mesajınıza sipariş numaranızı ekleyin.',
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
  if (/Açılışa özel (indirim|kampanya) kodu(?:nuz)?/i.test(result.announcement?.text || '')) {
    result.announcement = {
      ...result.announcement,
      text: 'Açılışa özel indirim kodu: BS10',
    };
  }
  if (result.announcement?.brandSuffix === 'BSCO') {
    result.announcement = {
      ...result.announcement,
      brandSuffix: '',
    };
  }
  const incomingFaqItems = incoming.faq?.items;
  if (Array.isArray(incomingFaqItems) && incomingFaqItems.length > 0) {
    const legacyFaqQuestions = new Set([
      'Özel tasarım için nasıl iletişime geçebilirim?',
      'Doğru bedenimi nasıl belirleyebilirim?',
      'Ödeme seçenekleri nelerdir?',
      'Siparişimi nereden takip edebilirim?',
      'İade ve değişim koşulları nelerdir?',
      'Ne zaman ürün değerlendirmesi yazabilirim?',
    ]);
    const isLegacyDefaultFaq = incomingFaqItems.length === 6 && incomingFaqItems.every((item) =>
      legacyFaqQuestions.has(item?.question)
    );
    result.faq = {
      ...result.faq,
      items: isLegacyDefaultFaq ? base.faq.items : incomingFaqItems.slice(0, 5),
    };
    const returnFaq = base.faq.items.find((item) => item.question === 'İade ve değişim koşulları nelerdir?');
    if (returnFaq) {
      result.faq.items = result.faq.items.map((item) =>
        item.question === returnFaq.question ? { ...item, answer: returnFaq.answer } : item
      );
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
