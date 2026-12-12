import imagePlaceholder from '../assets/image-placeholder.svg';

export const SIZES = ['34', '36', '38', '40', '42', '44'];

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
    timeZone: 'Europe/Istanbul',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function dateTimeParts(date, timeZone = 'Europe/Istanbul') {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date).reduce((parts, part) => {
    if (part.type !== 'literal') parts[part.type] = part.value;
    return parts;
  }, {});
}

export function formatDateTimeLocal(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const parts = dateTimeParts(date);
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

export function dateTimeLocalToIso(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value || '');
  if (!match) return null;
  const [, year, month, day, hour, minute] = match;
  const desiredTime = Date.UTC(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute)
  );
  let timestamp = desiredTime;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const parts = dateTimeParts(new Date(timestamp));
    const zonedTime = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour),
      Number(parts.minute)
    );
    timestamp = desiredTime - (zonedTime - timestamp);
  }
  const result = new Date(timestamp);
  const parts = dateTimeParts(result);
  if (
    parts.year !== year || parts.month !== month || parts.day !== day
    || parts.hour !== hour || parts.minute !== minute
  ) return null;
  return result.toISOString();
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
