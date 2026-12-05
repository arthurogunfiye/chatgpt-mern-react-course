import { describe, expect, test } from 'vitest';
import normaliseApiProduct from '../utils/normaliseApiProduct';
import selectVisibleProducts from '../utils/selectVisibleProducts';

const apiTestProducts = [
  {
    id: 9001,
    title: 'Product A',
    price: 100,
    category: 'electronics',
    stock: 5,
    discountPercentage: 10
  },
  {
    id: 9002,
    title: 'Product B',
    price: 100,
    category: 'electronics',
    stock: 0,
    discountPercentage: 0
  },
  {
    id: 9003,
    title: 'Product C',
    price: 100,
    category: 'accessories',
    stock: 8,
    discountPercentage: 0
  },
  {
    id: 9004,
    title: 'Product D',
    price: 100,
    category: 'accessories',
    stock: 0,
    discountPercentage: 20
  }
];

// Run the raw API fixtures through the production adapter, exactly as the app does.
const products = apiTestProducts.map(normaliseApiProduct);

// Helper: apply filters with the production selector and return the names of the visible products.
const visibleNames = filters =>
  selectVisibleProducts(products, filters).map(product => product.name);

describe('Normalised API fixtures', () => {
  // Guard test: if this fails, the adapter is at fault, not the selector.
  test('produce the expected inStock / onSale flags for scenarios A–D', () => {
    const flags = products.map(({ name, inStock, onSale }) => ({
      name,
      inStock,
      onSale
    }));

    expect(flags).toEqual([
      { name: 'Product A', inStock: true, onSale: true },
      { name: 'Product B', inStock: false, onSale: false },
      { name: 'Product C', inStock: true, onSale: false },
      { name: 'Product D', inStock: false, onSale: true }
    ]);
  });
});

describe('In Stock / On Sale filters with normalised API fixtures', () => {
  test('W9D4-TC-025: In Stock Only shows A and C', () => {
    expect(visibleNames({ inStockOnly: true })).toEqual([
      'Product A',
      'Product C'
    ]);
  });

  test('W9D4-TC-026: On Sale Only shows A and D', () => {
    expect(visibleNames({ onSaleOnly: true })).toEqual([
      'Product A',
      'Product D'
    ]);
  });

  test('W9D4-TC-027: In Stock + On Sale shows only A', () => {
    expect(visibleNames({ inStockOnly: true, onSaleOnly: true })).toEqual([
      'Product A'
    ]);
  });

  test('W9D4-TC-028: Neither filter shows A, B, C and D', () => {
    expect(visibleNames({ inStockOnly: false, onSaleOnly: false })).toEqual([
      'Product A',
      'Product B',
      'Product C',
      'Product D'
    ]);
  });
});
