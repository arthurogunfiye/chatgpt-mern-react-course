const LOCALE_BY_CURRENCY = { GBP: 'en-GB', USD: 'en-US' };

export default function formatPrice(amount, currency = 'GBP') {
  const code = currency.toUpperCase();
  const locale = LOCALE_BY_CURRENCY[code] ?? 'en-GB';
  return amount.toLocaleString(locale, { style: 'currency', currency: code });
}
