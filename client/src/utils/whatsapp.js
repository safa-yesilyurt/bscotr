let WHATSAPP_NUMBER = '908503056993';

export function setWhatsAppNumber(number) {
  const normalized = String(number || '').replace(/\D/g, '');
  if (normalized.length >= 8) {
    WHATSAPP_NUMBER = normalized;
  }
}

export const WHATSAPP_MESSAGES = {
  general: 'Merhaba, BSCO hakkında bilgi almak istiyorum.',
  contact: 'Merhaba, BSCO ile iletişim kurmak istiyorum.',
  support: 'Merhaba, destek almak istiyorum.',
  customDesign: 'Merhaba, özel tasarım ve ölçü seçenekleri hakkında bilgi almak istiyorum.',
  passwordReset: 'Merhaba, şifremi sıfırlama konusunda desteğe ihtiyacım var.',
  home: 'Merhaba, BSCO koleksiyonu hakkında bilgi almak istiyorum.',
  login: 'Merhaba, hesabıma giriş yaparken sorun yaşıyorum.',
  registration: 'Merhaba, BSCO üyeliği hakkında bilgi almak istiyorum.',
  emailPreferences: 'Merhaba, e-posta abonelik tercihlerim konusunda destek almak istiyorum.',
};

export function getWhatsAppUrl(message = WHATSAPP_MESSAGES.general) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function getWhatsAppMessageForPath(pathname) {
  switch (pathname) {
    case '/':
      return WHATSAPP_MESSAGES.home;
    case '/login':
      return WHATSAPP_MESSAGES.login;
    case '/register':
      return WHATSAPP_MESSAGES.registration;
    case '/unsubscribe':
      return WHATSAPP_MESSAGES.emailPreferences;
    case '/contact':
      return WHATSAPP_MESSAGES.contact;
    default:
      return WHATSAPP_MESSAGES.general;
  }
}
