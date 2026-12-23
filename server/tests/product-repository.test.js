import request from 'supertest';
import { beforeEach, describe, expect, test } from 'vitest';
import app from '../src/app.js';
import { products } from '../src/data/products.js';
import {
  findProductById,
  listProducts
} from '../src/repositories/productRepository.js';

const originalProducts = structuredClone(products);

beforeEach(() => {
  products.splice(0, products.length, ...structuredClone(originalProducts));
});

describe('Product repository', () => {
  test('W10D4-AUTO-015: Returns a new array containing all current products', () => {
    const result = listProducts();

    expect(result).not.toBe(products);
    expect(result).toEqual(products);

    result.push({ id: 'extra' });
    expect(products).toHaveLength(originalProducts.length);
  });

  test('W10D4-AUTO-016: filters by exact, case-sensitive category', () => {
    const snapshot = structuredClone(products);
    const lowercaseIds = listProducts('accessories').map(product => product.id);

    expect(lowercaseIds).toEqual(['p101', 'p102']);

    const uppercaseIds = listProducts('Accessories').map(product => product.id);

    expect(uppercaseIds).toEqual(['p105', 'p106', 'p107', 'p115']);

    expect(products).toEqual(snapshot);
  });

  test('W10D4-AUTO-017: Returns an empty array without changing stored products', () => {
    const snapshot = structuredClone(products);

    const matchingProducts = listProducts('cameras');

    expect(matchingProducts).toEqual([]);
    expect(products).toEqual(snapshot);
  });

  test('W10D4-AUTO-018: Returns the correct product, or null for unknown ID', () => {
    const laptop = findProductById('p104');
    expect(laptop).toMatchObject({
      id: 'p104',
      name: 'HP EliteBook 8 G1i Laptop'
    });

    const unknownProduct = findProductById('p999');
    expect(unknownProduct).toBeNull();
  });

  const getContracts = [
    {
      label: 'the full catalogue',
      path: '/api/products',
      status: 200,
      body: { data: originalProducts, count: originalProducts.length }
    },
    {
      label: 'lowercase category',
      path: '/api/products?category=accessories',
      status: 200,
      body: {
        data: [
          {
            id: 'p101',
            name: 'Gaming Mouse',
            category: 'accessories',
            price: 48,
            quantity: 2
          },
          {
            id: 'p102',
            name: 'Keyboard',
            category: 'accessories',
            price: 30,
            quantity: 10
          }
        ],
        count: 2
      }
    },
    {
      label: 'product with id p104',
      path: '/api/products/p104',
      status: 200,
      body: {
        message: 'Product with id p104 retrieved successfully',
        data: {
          id: 'p104',
          name: 'HP EliteBook 8 G1i Laptop',
          price: 1713.59,
          category: 'Laptops',
          quantity: 5,
          discount: 15
        }
      }
    },
    {
      label: 'product with unknown id',
      path: '/api/products/p999',
      status: 404,
      body: {
        error: 'PRODUCT_NOT_FOUND',
        message: 'Product with ID p999 not found'
      }
    }
  ];

  test.each(getContracts)(
    'W10D4-AUTO-019: GET keeps the contract for $label',
    async ({ path, status, body }) => {
      const response = await request(app).get(path);

      expect(response.status).toBe(status);
      expect(response.body).toEqual(body);
    }
  );
});
