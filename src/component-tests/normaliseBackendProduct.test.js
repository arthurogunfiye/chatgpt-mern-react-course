import { describe, expect, it } from 'vitest';
import getSalePrice from '../utils/getSalePrice';
import normaliseBackendProduct from '../utils/normaliseBackendProduct';

// Matches p101 in server/src/data/products.js, which has no discount field.
// Each test overrides only the fields it cares about.
function makeBackendProduct(overrides = {}) {
  return {
    id: 'p101',
    name: 'Gaming Mouse',
    category: 'accessories',
    price: 48,
    quantity: 2,
    ...overrides
  };
}

describe('normaliseBackendProduct', () => {
  it('W10D3-AUTO-001: gives the original Gaming Mouse the correct default fields', () => {
    const result = normaliseBackendProduct(makeBackendProduct());

    expect(result).toEqual({
      id: 'p101',
      name: 'Gaming Mouse',
      category: 'Accessories',
      price: 48,
      quantity: 2,
      inStock: true,
      onSale: false,
      discount: 0
    });
  });

  it('W10D3-AUTO-002: preserves the price and discount of a discounted laptop', () => {
    const result = normaliseBackendProduct(
      makeBackendProduct({
        id: 'p104',
        name: 'HP EliteBook 8 G1i Laptop',
        category: 'Laptops',
        price: 1713.59,
        quantity: 5,
        discount: 15
      })
    );

    expect(result.price).toBe(1713.59);
    expect(result.discount).toBe(15);
    expect(result.onSale).toBe(true);

    // The discount is applied once, by getSalePrice, not by the normaliser.
    expect(getSalePrice(result)).toBe(1456.55);
  });

  it('W10D3-AUTO-003: marks a product with quantity 0 as out of stock', () => {
    const result = normaliseBackendProduct(makeBackendProduct({ quantity: 0 }));

    expect(result.quantity).toBe(0);
    expect(result.inStock).toBe(false);
  });

  it('W10D3-AUTO-004: derives inStock from quantity, ignoring a supplied false flag', () => {
    const result = normaliseBackendProduct(
      makeBackendProduct({ quantity: 5, inStock: false })
    );

    expect(result.inStock).toBe(true);
  });

  it.each([
    ['false with a valid discount', { onSale: false, discount: 15 }, true, 15],
    ['true with no discount', { onSale: true, discount: 0 }, false, 0]
  ])(
    'W10D3-REG-002: derives onSale from discount, ignoring a supplied flag (%s)',
    (_label, overrides, expectedOnSale, expectedDiscount) => {
      const result = normaliseBackendProduct(makeBackendProduct(overrides));

      expect(result.onSale).toBe(expectedOnSale);
      expect(result.discount).toBe(expectedDiscount);
    }
  );

  it.each([
    ['missing', undefined],
    ['null', null],
    ['NaN', NaN],
    ['Infinity', Infinity],
    ['negative', -10],
    ['above 100', 150],
    ['numeric string', '15']
  ])(
    'W10D3-AUTO-005: converts a discount to 0 when it is invalid (%s)',
    (_label, discount) => {
      const result = normaliseBackendProduct(makeBackendProduct({ discount }));

      expect(result.discount).toBe(0);
      expect(result.onSale).toBe(false);
    }
  );

  it.each([
    ['accessories', 'Accessories'],
    ['Accessories', 'Accessories'],
    ['displays', 'Displays']
  ])(
    'W10D3-AUTO-006: formats the category "%s" as "%s"',
    (category, expected) => {
      const result = normaliseBackendProduct(makeBackendProduct({ category }));

      expect(result.category).toBe(expected);
    }
  );

  it('W10D3-AUTO-007: returns a new object and leaves the input unchanged', () => {
    const backendProduct = makeBackendProduct({ discount: 15 });
    const original = structuredClone(backendProduct);

    const result = normaliseBackendProduct(backendProduct);

    expect(backendProduct).toEqual(original);
    expect(result).not.toBe(backendProduct);
  });

  it('W10D3-REG-001: trims product names without mutating the input', () => {
    const backendProduct = makeBackendProduct({
      name: '  Gaming Mouse  '
    });

    const original = structuredClone(backendProduct);

    const result = normaliseBackendProduct(backendProduct);

    expect(result.name).toBe('Gaming Mouse');
    expect(backendProduct).toEqual(original);
  });
});
