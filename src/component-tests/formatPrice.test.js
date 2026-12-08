import { describe, expect, test } from 'vitest';
import formatPrice from '../utils/formatPrice';

describe('formatPrice() — currency presentation', () => {
  test('W9D4-TC-048: default currency is GBP', () => {
    expect(formatPrice(129)).toBe('£129.00');
  });

  test('W9D4-TC-049: explicit GBP produces a pound symbol', () => {
    expect(formatPrice(129, 'GBP')).toBe('£129.00');
  });

  test('W9D4-TC-050: USD produces a dollar symbol', () => {
    // Exact match also proves there is no "US$" prefix (what en-GB would show).
    expect(formatPrice(19.99, 'USD')).toBe('$19.99');
  });

  test('W9D4-TC-051: USD formatting supports thousands separators and two decimals', () => {
    expect(formatPrice(1200.5, 'USD')).toBe('$1,200.50');
  });
});

describe('formatPrice() — extra cases', () => {
  test('GBP formatting supports thousands separators and two decimals', () => {
    expect(formatPrice(1200.5)).toBe('£1,200.50');
  });

  test('a currency missing from the locale map falls back to en-GB', () => {
    expect(formatPrice(10, 'EUR')).toBe('€10.00');
  });

  test('lowercase currency codes are treated like uppercase ones', () => {
    // Without normalising, 'usd' misses the map and en-GB shows "US$5.00".
    expect(formatPrice(5, 'usd')).toBe('$5.00');
    expect(formatPrice(5, 'gbp')).toBe('£5.00');
  });

  test('an invalid currency code throws a RangeError', () => {
    expect(() => formatPrice(5, 'XYZ1')).toThrow(RangeError);
  });
});
