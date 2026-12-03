import { describe, expect, it } from 'vitest';
import normaliseApiProduct from '../utils/normaliseApiProduct';

// Build a realistic API product, letting each test override
// only the fields it cares about.
function makeApiProduct(overrides = {}) {
  return {
    id: 1,
    title: 'Wireless Mouse',
    price: 24.99,
    category: 'electronics',
    stock: 10,
    discountPercentage: 0,
    ...overrides
  };
}

describe('normaliseApiProduct — stock and discount rules', () => {
  // Each row: [test id, stock, discountPercentage, expected fields]
  it.each([
    [
      'TC-001',
      8,
      15,
      { quantity: 8, inStock: true, onSale: true, discount: 15 }
    ],
    [
      'TC-002',
      0,
      0,
      { quantity: 0, inStock: false, onSale: false, discount: 0 }
    ],
    [
      'TC-003',
      -5,
      10,
      { quantity: 0, inStock: false, onSale: true, discount: 10 }
    ],
    [
      'TC-004',
      3,
      0,
      { quantity: 3, inStock: true, onSale: false, discount: 0 }
    ],
    [
      'TC-005',
      5,
      NaN,
      { quantity: 5, inStock: true, onSale: false, discount: 0 }
    ]
  ])(
    '%s: stock %d, discount %d → %o',
    (_id, stock, discountPercentage, expected) => {
      const result = normaliseApiProduct(
        makeApiProduct({ stock, discountPercentage })
      );

      expect(result).toMatchObject(expected);
    }
  );
});

describe('normaliseApiProduct — field mapping', () => {
  it('renames title to name and copies id, price and category', () => {
    const result = normaliseApiProduct(makeApiProduct());

    expect(result).toEqual({
      id: 1,
      name: 'Wireless Mouse',
      price: 24.99,
      category: 'electronics',
      quantity: 10,
      inStock: true,
      onSale: false,
      discount: 0
    });
  });

  it('does not leak API-only field names into the result', () => {
    const result = normaliseApiProduct(makeApiProduct());

    expect(result).not.toHaveProperty('title');
    expect(result).not.toHaveProperty('stock');
    expect(result).not.toHaveProperty('discountPercentage');
  });

  it('does not mutate the input object', () => {
    const apiProduct = makeApiProduct({ stock: -5 });
    const snapshot = { ...apiProduct };

    normaliseApiProduct(apiProduct);

    expect(apiProduct).toEqual(snapshot);
  });
});

describe('normaliseApiProduct — invalid stock', () => {
  it.each([
    ['NaN', NaN],
    ['undefined', undefined],
    ['null', null],
    ['Infinity', Infinity],
    ['a numeric string', '8']
  ])('treats a %s stock as 0 and out of stock', (_label, stock) => {
    const result = normaliseApiProduct(makeApiProduct({ stock }));

    expect(result.quantity).toBe(0);
    expect(result.inStock).toBe(false);
  });
});

describe('normaliseApiProduct — fractional stock', () => {
  it.each([
    // [stock, expected quantity, expected inStock]
    [2.5, 2, true],
    [7.9, 7, true],
    [0.5, 0, false],
    [-0.5, 0, false]
  ])('rounds stock %d down to %d (inStock: %s)', (stock, quantity, inStock) => {
    const result = normaliseApiProduct(makeApiProduct({ stock }));

    expect(result.quantity).toBe(quantity);
    expect(result.inStock).toBe(inStock);
  });
});

describe('normaliseApiProduct — invalid discounts', () => {
  it.each([
    ['negative', -10],
    ['Infinity', Infinity],
    ['a numeric string', '15'],
    ['undefined', undefined],
    ['null', null]
  ])(
    'treats a %s discount as 0 and not on sale',
    (_label, discountPercentage) => {
      const result = normaliseApiProduct(
        makeApiProduct({ discountPercentage })
      );

      expect(result.discount).toBe(0);
      expect(result.onSale).toBe(false);
    }
  );
});

it('rejects discount percentages above 100', () => {
  const product = makeApiProduct({
    discountPercentage: 150
  });

  const result = normaliseApiProduct(product);

  expect(result.discount).toBe(0);
  expect(result.onSale).toBe(false);
});
