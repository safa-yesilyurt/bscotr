import imagePlaceholder from '../assets/image-placeholder.svg';

export const SIZES = ['34', '36', '38', '40', '42'];

export const FALLBACK_IMAGE = imagePlaceholder;
export const HERO_IMAGE = '/media/20000000-0000-4000-8000-000000000001.jpg';
export const ATELIER_IMAGE = '';
export const BANK_TRANSFER_DETAILS = {
  accountHolder: 'BS Collection',
  iban: 'TR11 1111 1111 1111 1111 1111 11',
};

const currencyFormatter = new Intl.NumberFormat('tr-TR', {
  style: 'currency',
  currency: 'TRY',
  maximumFractionDigits: 0,
});

export function formatCurrency(value) {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return '₺0';
  return currencyFormatter.format(num);
}

export function formatDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function getStatusLabel(status) {
  switch (status) {
    case 'WAITING_PAYMENT':
      return 'Ödeme Bekleniyor';
    case 'NEW':
      return 'Yeni';
    case 'PREPARING':
      return 'Hazırlanıyor';
    case 'SHIPPED':
      return 'Kargoda';
    case 'COMPLETED':
      return 'Tamamlandı';
    case 'PENDING':
      return 'Hazırlanıyor';
    case 'CANCELLED':
      return 'İptal Edildi';
    default:
      return status || 'Bilinmiyor';
  }
}

export function getPaymentMethodLabel(paymentMethod) {
  switch (paymentMethod) {
    case 'BANK_TRANSFER':
      return 'Havale / EFT';
    default:
      return paymentMethod ? 'Ödeme yöntemi artık kullanılamıyor' : 'Bilinmiyor';
  }
}

export function getFirstAvailableSize(stock) {
  if (!stock) return SIZES[0];
  const found = SIZES.find((size) => (stock[size] ?? 0) > 0);
  return found || SIZES[0];
}

export function getTotalStock(stock) {
  if (!stock) return 0;
  return SIZES.reduce((sum, size) => sum + (Number(stock[size]) || 0), 0);
}
