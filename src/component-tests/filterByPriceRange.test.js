import { describe, expect, test } from 'vitest';
import filterByPriceRange from '../utils/filterByPriceRange';

// Test data.
// Sale prices: product 1 = 45 (60 with 25% off), product 2 = 30, product 3 = 100.
const products = [
  {
    id: 1,
    name: 'Gaming Mouse',
    price: 60,
    onSale: true,
    discount: 25
  },
  {
    id: 2,
    name: 'Keyboard',
    price: 30,
    onSale: false,
    discount: 0
  },
  {
    id: 3,
    name: 'Monitor',
    price: 100,
    onSale: false,
    discount: 0
  }
];

const ids = list => list.map(product => product.id);

describe('filterByPriceRange()', () => {
  test('C1-TC-001: no boundaries returns all products in the original order', () => {
    expect(ids(filterByPriceRange(products))).toEqual([1, 2, 3]);
    expect(ids(filterByPriceRange(products, {}))).toEqual([1, 2, 3]);
  });

  test('C1-TC-002: minimum-only boundary filters correctly', () => {
    expect(ids(filterByPriceRange(products, { minPrice: 40 }))).toEqual([1, 3]);
  });

  test('C1-TC-003: maximum-only boundary filters correctly', () => {
    expect(ids(filterByPriceRange(products, { maxPrice: 45 }))).toEqual([1, 2]);
  });

  test('C1-TC-004: both boundaries are inclusive', () => {
    expect(
      ids(filterByPriceRange(products, { minPrice: 40, maxPrice: 50 }))
    ).toEqual([1]);
    expect(
      ids(filterByPriceRange(products, { minPrice: 45, maxPrice: 45 }))
    ).toEqual([1]);
  });

  test('C1-TC-005: discounted products are filtered using the sale price', () => {
    // Product 1's full price (60) is above 45, but its sale price (45) is not.
    expect(ids(filterByPriceRange(products, { maxPrice: 45 }))).toContain(1);
    // ...and its sale price (45) is below 46, even though its full price is not.
    expect(ids(filterByPriceRange(products, { minPrice: 46 }))).not.toContain(
      1
    );
  });

  describe('C1-TC-006: invalid boundaries return an empty array', () => {
    test.each([
      ['minimum greater than maximum', { minPrice: 80, maxPrice: 50 }],
      ['negative minimum', { minPrice: -1 }],
      ['negative maximum', { maxPrice: -5 }],
      ['non-numeric string', { minPrice: 'abc' }],
      ['NaN', { maxPrice: NaN }],
      ['Infinity', { maxPrice: Infinity }],
      ['boolean', { minPrice: true }],
      ['object', { maxPrice: {} }]
    ])('%s', (_label, range) => {
      expect(filterByPriceRange(products, range)).toEqual([]);
    });
  });

  test('C1-TC-007: the source catalogue and product objects are not mutated', () => {
    const snapshot = structuredClone(products);

    const result = filterByPriceRange(products, { minPrice: 40, maxPrice: 50 });

    expect(products).toEqual(snapshot);
    expect(result).not.toBe(products);
    // Returned items are the same objects, not changed copies.
    expect(result[0]).toBe(products[0]);
  });

  test('returns a new array even when every product matches', () => {
    const result = filterByPriceRange(products);

    expect(result).toEqual(products);
    expect(result).not.toBe(products);
  });

  test.each([null, undefined, 'products', 42, {}])(
    'returns an empty array when products is %s',
    value => {
      expect(filterByPriceRange(value, { minPrice: 10 })).toEqual([]);
    }
  );

  test('returns an empty array for an empty catalogue', () => {
    expect(filterByPriceRange([], { minPrice: 0, maxPrice: 100 })).toEqual([]);
  });

  test('treats null, undefined and empty string as "no boundary"', () => {
    expect(
      ids(filterByPriceRange(products, { minPrice: null, maxPrice: undefined }))
    ).toEqual([1, 2, 3]);
    expect(
      ids(filterByPriceRange(products, { minPrice: '', maxPrice: '' }))
    ).toEqual([1, 2, 3]);
  });

  test('accepts numeric strings such as values from an input field', () => {
    expect(
      ids(filterByPriceRange(products, { minPrice: '40', maxPrice: ' 50 ' }))
    ).toEqual([1]);
  });

  test('treats a whitespace-only string as "no boundary", not 0', () => {
    // A whitespace maxPrice proves the point: if it were read as 0,
    // no product would match.
    expect(ids(filterByPriceRange(products, { maxPrice: '   ' }))).toEqual([
      1, 2, 3
    ]);
    expect(
      ids(filterByPriceRange(products, { minPrice: ' \t ', maxPrice: '\n' }))
    ).toEqual([1, 2, 3]);
  });

  test('a minimum of 0 is a real boundary, not "no boundary"', () => {
    expect(ids(filterByPriceRange(products, { minPrice: 0 }))).toEqual([
      1, 2, 3
    ]);
    expect(ids(filterByPriceRange(products, { maxPrice: 0 }))).toEqual([]);
  });

  test('returns no products when nothing falls inside a valid range', () => {
    expect(
      filterByPriceRange(products, { minPrice: 50, maxPrice: 79 })
    ).toEqual([]);
  });
});
