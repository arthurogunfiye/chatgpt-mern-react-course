import { describe, expect, test } from 'vitest';
import reconcileCartItems from '../utils/reconcileCartItems';

// Catalogue in MyStore's normalised product shape (what normaliseApiProduct returns).
const catalogue = [
  {
    id: 1,
    name: 'Laptop',
    price: 1000,
    category: 'laptops',
    quantity: 5,
    inStock: true,
    onSale: true,
    discount: 10
  },
  {
    id: 2,
    name: 'Keyboard',
    price: 40,
    category: 'accessories',
    quantity: 3,
    inStock: true,
    onSale: false,
    discount: 0
  },
  {
    id: 3,
    name: 'Headphones',
    price: 200,
    category: 'accessories',
    quantity: 0,
    inStock: false,
    onSale: false,
    discount: 0
  }
];

describe('reconcileCartItems()', () => {
  test('W9D4-TC-029: keeps a valid saved product and its quantity', () => {
    const savedItems = [
      { id: 2, name: 'Keyboard', price: 40, originalPrice: 40, quantity: 2 }
    ];

    expect(reconcileCartItems(savedItems, catalogue)).toEqual([
      { id: 2, name: 'Keyboard', price: 40, originalPrice: 40, quantity: 2 }
    ]);
  });

  test('W9D4-TC-030: reduces a saved quantity that exceeds stock to the stock limit', () => {
    const savedItems = [{ id: 2, quantity: 10 }]; // only 3 in stock

    const result = reconcileCartItems(savedItems, catalogue);

    expect(result).toHaveLength(1);
    expect(result[0].quantity).toBe(3);
  });

  test('W9D4-TC-031: removes a saved item whose product is no longer in the catalogue', () => {
    const savedItems = [
      { id: 999, name: 'Discontinued', price: 10, quantity: 1 },
      { id: 2, quantity: 1 }
    ];

    const result = reconcileCartItems(savedItems, catalogue);

    expect(result.map(item => item.id)).toEqual([2]);
  });

  test('W9D4-TC-032: removes a saved item whose product is now out of stock', () => {
    const savedItems = [
      { id: 3, name: 'Headphones', price: 200, quantity: 1 },
      { id: 2, quantity: 1 }
    ];

    const result = reconcileCartItems(savedItems, catalogue);

    expect(result.map(item => item.id)).toEqual([2]);
  });

  test('W9D4-TC-033: uses the current catalogue price, not the saved price', () => {
    // Saved price/name are stale (or tampered with) and must be ignored.
    const savedItems = [
      { id: 1, name: 'Old Laptop', price: 1, originalPrice: 1, quantity: 1 }
    ];

    const [item] = reconcileCartItems(savedItems, catalogue);

    expect(item.name).toBe('Laptop');
    expect(item.originalPrice).toBe(1000);
    expect(item.price).toBe(900); // 1000 with the 10% catalogue discount
  });

  test('W9D4-TC-034: merges duplicate saved product IDs without exceeding stock', () => {
    const savedItems = [
      { id: 1, quantity: 3 },
      { id: 1, quantity: 4 } // 3 + 4 = 7, but only 5 in stock
    ];

    const result = reconcileCartItems(savedItems, catalogue);

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ id: 1, quantity: 5 });
  });

  describe('W9D4-TC-035: rejects malformed saved data safely', () => {
    test.each([
      ['null', null],
      ['undefined', undefined],
      ['an object', { id: 1, quantity: 1 }],
      ['a string', '[{"id":1,"quantity":1}]'],
      ['a number', 42]
    ])('returns [] when savedItems is %s', (_label, savedItems) => {
      expect(reconcileCartItems(savedItems, catalogue)).toEqual([]);
    });

    test.each([
      ['null', null],
      ['undefined', undefined],
      ['an object', {}]
    ])('returns [] when catalogue is %s', (_label, badCatalogue) => {
      expect(reconcileCartItems([{ id: 1, quantity: 1 }], badCatalogue)).toEqual(
        []
      );
    });

    test('skips malformed entries and keeps the valid ones', () => {
      const savedItems = [
        null,
        undefined,
        'string',
        42,
        { id: 1 }, // missing quantity
        { id: 1, quantity: 0 },
        { id: 1, quantity: -2 },
        { id: 1, quantity: 1.5 },
        { id: 1, quantity: '2' },
        { id: 1, quantity: NaN },
        { id: 1, quantity: Infinity },
        { id: 2, quantity: 1 } // the only valid entry
      ];

      expect(() => reconcileCartItems(savedItems, catalogue)).not.toThrow();
      expect(reconcileCartItems(savedItems, catalogue)).toEqual([
        { id: 2, name: 'Keyboard', price: 40, originalPrice: 40, quantity: 1 }
      ]);
    });

    test('skips null and undefined catalogue entries without throwing', () => {
      const catalogueWithGaps = [null, catalogue[1], undefined];
      const savedItems = [{ id: 2, quantity: 1 }];

      expect(() =>
        reconcileCartItems(savedItems, catalogueWithGaps)
      ).not.toThrow();
      expect(reconcileCartItems(savedItems, catalogueWithGaps)).toEqual([
        { id: 2, name: 'Keyboard', price: 40, originalPrice: 40, quantity: 1 }
      ]);
    });
  });

  test('W9D4-TC-036: leaves the original inputs unchanged', () => {
    const savedItems = [
      { id: 1, name: 'Old Laptop', price: 1, quantity: 3 },
      { id: 1, quantity: 4 },
      { id: 999, quantity: 1 }
    ];
    const savedSnapshot = structuredClone(savedItems);
    const catalogueSnapshot = structuredClone(catalogue);

    const result = reconcileCartItems(savedItems, catalogue);

    expect(savedItems).toEqual(savedSnapshot);
    expect(catalogue).toEqual(catalogueSnapshot);
    // The result must be new objects, not references to the inputs.
    expect(result).not.toBe(savedItems);
    expect(result[0]).not.toBe(savedItems[0]);
  });
});
