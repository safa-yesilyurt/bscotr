import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getSiteContent } from '../api/siteContent';
import { getWhatsAppUrl, setWhatsAppNumber, WHATSAPP_MESSAGES } from '../utils/whatsapp';
import { ATELIER_IMAGE, HERO_IMAGE } from '../utils/format';

export const DEFAULT_SITE_CONTENT = {
  contact: {
    whatsappNumber: '908503056993',
    instagramUrl: 'https://www.instagram.com/bscotr/',
  },
  whatsapp: {
    number: '908503056993',
  },
  announcement: {
    visible: true,
    text: 'Açılışa özel indirim kodu: BS10',
    brandSuffix: '',
  },
  header: {
    brandName: 'BSCO',
    navLinks: [
      { label: 'Hakkımızda', href: '/about' },
      { label: 'BS Collection', href: '/collection' },
    ],
  },
  hero: {
    imageUrl: HERO_IMAGE,
    imageAlt: 'Siyah balık kesim özel davet abiyesi',
    imageLabelPrefix: 'BS COLLECTION / Look 01',
    imageCredit: 'Noir Élan / Special Event',
    kickerNumber: '01',
    kickerText: 'Yeni sezon / 2027',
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
    imageBadge: 'BSCO / 2027',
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
  about: {
    imageUrl: '/media/20000000-0000-4000-8000-000000000110.jpg',
    imageAlt: 'BSCO özel tasarım abiye koleksiyonu',
    imageLabelPrefix: 'BS COLLECTION / 2027',
    eyebrow: 'Hakkımızda / BS Collection',
    titleLine1: 'Özel anlara,',
    titleEmphasis: 'özel bir imza.',
    lead: 'Her davette kendini iyi hissettiren tasarımlar.',
    description: 'BSCO, özel davet ve gece giyimine odaklanan bir moda markasıdır. Seçkin abiye koleksiyonlarımızı dijital mağazamız aracılığıyla sunuyor; ürün seçkisinden sipariş sürecine uzanan alışveriş deneyimini özenli sunum, şeffaf iletişim ve müşteri memnuniyeti ilkeleriyle şekillendiriyoruz.',
    faqEyebrow: 'Size yardımcı olalım',
    faqTitleLine1: 'Sıkça sorulan',
    faqTitleEmphasis: 'sorular',
    faqDescription: 'Sipariş sürecinden teslimata, merak ettikleriniz.',
    collectionLinkLabel: 'Öne çıkan tasarımları inceleyin',
  },
  quote: {
    line1: 'Bir BSCO kadını',
    emphasis: 'girdiği odayı değiştirir.',
    attribution: '— BSCO manifesto',
  },
  faq: {
    items: [
      {
        question: 'Siparişimle ilgili destek için size nasıl ulaşabilirim?',
        answer: 'WhatsApp üzerinden sipariş numaranızla birlikte talebinizi iletin. Konuyu daha hızlı inceleyebilmemiz için mesajınıza sipariş numaranızı ekleyin.',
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
        question: 'Beden seçerken nelere dikkat etmeliyim?',
        answer: 'Her ürünün sayfasındaki beden ve stok seçeneklerini kontrol edin. Beden konusunda kararsız kalırsanız WhatsApp üzerinden bize danışabilirsiniz.',
      },
    ],
  },
  footer: {
    brandName: 'BSCO',
    tagline: 'Geceye iz bırak.',
    links: [
      { label: 'Instagram', href: 'https://www.instagram.com/bscotr/' },
      { label: 'WhatsApp', href: getWhatsAppUrl(WHATSAPP_MESSAGES.support) },
    ],
    copyright: '© 2027 BSCO',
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
  const legacyFooterEmail = result.footer?.links?.find((item) =>
    item?.label === 'hello@bsco.com' && item?.href === 'mailto:hello@bsco.com'
  );
  if (legacyFooterEmail) {
    result.footer = {
      ...result.footer,
      links: result.footer.links.map((item) =>
        item === legacyFooterEmail
          ? { label: 'WhatsApp', href: getWhatsAppUrl(WHATSAPP_MESSAGES.support) }
          : item
      ),
    };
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
  const whatsappNumber = String(
    result.contact?.whatsappNumber ||
    result.whatsapp?.number ||
    DEFAULT_SITE_CONTENT.contact.whatsappNumber
  ).replace(/\D/g, '');
  const instagramUrl = String(
    result.contact?.instagramUrl ||
    DEFAULT_SITE_CONTENT.contact.instagramUrl
  ).trim();
  result.contact = {
    whatsappNumber,
    instagramUrl,
  };
  setWhatsAppNumber(whatsappNumber);
  if (result.atelier?.linkHref?.includes('wa.me/') || result.atelier?.linkHref?.includes('api.whatsapp.com')) {
    result.atelier = {
      ...result.atelier,
      linkHref: getWhatsAppUrl(WHATSAPP_MESSAGES.customDesign),
    };
  }
  if (Array.isArray(result.header?.navLinks)) {
    result.header = {
      ...result.header,
      navLinks: result.header.navLinks.map((item) =>
        item?.label === 'WhatsApp'
          ? { ...item, href: getWhatsAppUrl(WHATSAPP_MESSAGES.support) }
          : item
      ),
    };
  }
  if (Array.isArray(result.footer?.links)) {
    result.footer = {
      ...result.footer,
      links: result.footer.links.map((item) =>
        item?.label === 'WhatsApp'
          ? { ...item, href: getWhatsAppUrl(WHATSAPP_MESSAGES.support) }
          : item?.label === 'Instagram'
            ? { ...item, href: instagramUrl }
            : item
      ),
    };
  }
  return result;
}

const SiteContentContext = createContext(null);

export function SiteContentProvider({ children, initialContent }) {
  const [content, setContent] = useState(() => (
    initialContent ? mergeContent(DEFAULT_SITE_CONTENT, initialContent) : DEFAULT_SITE_CONTENT
  ));
  const [loading, setLoading] = useState(!initialContent);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    setWhatsAppNumber(content?.whatsapp?.number);
  }, [content]);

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
