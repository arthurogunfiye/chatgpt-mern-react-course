import request from 'supertest';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import app from '../src/app.js';
import { products } from '../src/data/products.js';
import {
  listProducts,
  findProductById
} from '../src/repositories/productRepository.js';

const originalProducts = structuredClone(products);

const resetProducts = () =>
  products.splice(0, products.length, ...structuredClone(originalProducts));

const duplicateOf = (id, source = products[1]) => ({
  ...structuredClone(source),
  id
});

const GENERIC_500 = {
  error: 'INTERNAL_SERVER_ERROR',
  message: 'An unexpected server error occurred'
};

let consoleErrorSpy;

describe('Async Repository', () => {
  beforeEach(() => {
    resetProducts();
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    resetProducts();
  });

  test('W10D4-AUTO-032: listProducts resolves to detached products', async () => {
    const before = structuredClone(products);
    const result = listProducts();

    expect(result).toBeInstanceOf(Promise);

    const catalogue = await result;

    expect(catalogue).not.toBe(products);
    expect(catalogue).toEqual(before);

    catalogue[0].quantity = 999;

    expect(products).toEqual(before);
  });

  test('W10D4-AUTO-033: findProductById() is asynchronous', async () => {
    const before = structuredClone(products);

    const result = findProductById('p101');
    const missing = findProductById('p999');

    expect(result).toBeInstanceOf(Promise);
    expect(missing).toBeInstanceOf(Promise);

    await expect(missing).resolves.toBeNull();
    await expect(result).resolves.toEqual(before[0]);
  });

  test('W10D4-AUTO-034: Category filtering remains case-sensitive', async () => {
    const snapshot = structuredClone(products);
    const listedProducts1 = await listProducts('accessories');

    const lowercaseIds = listedProducts1.map(product => product.id);

    expect(lowercaseIds).toEqual(['p101', 'p102']);

    const listedProducts2 = await listProducts('Accessories');

    const uppercaseIds = listedProducts2.map(product => product.id);

    expect(uppercaseIds).toEqual(['p105', 'p106', 'p107', 'p115']);

    expect(products).toEqual(snapshot);
  });

  test('W10D4-AUTO-035: GET endpoints use async repository reads', async () => {
    const before = structuredClone(products);

    const getAllProducts = await request(app).get('/api/products');
    const getKnownIdProduct = await request(app).get('/api/products/p101');
    const getUnknownIdProduct = await request(app).get('/api/products/p999');

    expect(getAllProducts.status).toBe(200);
    expect(getAllProducts.body.data).toEqual(before);
    expect(getAllProducts.body.count).toBe(before.length);
    expect(getKnownIdProduct.status).toBe(200);
    expect(getKnownIdProduct.body.data).toEqual(before[0]);
    expect(getUnknownIdProduct.status).toBe(404);
    expect(getUnknownIdProduct.body).toEqual({
      error: 'PRODUCT_NOT_FOUND',
      message: 'Product with ID p999 not found'
    });
  });

  test('W10D4-AUTO-036: Corrupted catalogue with async identity guard', async () => {
    products.push(duplicateOf('p101'));

    const snapshot = structuredClone(products);

    const getResponse = await request(app).get('/api/products/p101');

    expect(getResponse.status).toBe(500);
    expect(getResponse.body).toEqual(GENERIC_500);
    expect(products).toEqual(snapshot);
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        message: `Duplicate product id "p101" at index ${products.length - 1}`
      })
    );
  });
});
