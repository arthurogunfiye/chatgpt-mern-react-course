import request from 'supertest';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import app from '../src/app.js';
import { products } from '../src/data/products.js';
import assertCatalogueIdentity from '../src/validators/assertCatalogueIdentity.js';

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

const gamingMouse = {
  id: 'p101',
  name: 'Gaming Mouse',
  category: 'accessories',
  price: 48,
  quantity: 2
};

const laptop = {
  id: 'p104',
  name: 'HP EliteBook 8 G1i Laptop',
  category: 'Laptops',
  price: 1713.59,
  quantity: 5,
  discount: 15
};

const keyboard = {
  id: 'p102',
  name: 'Toshiba Keyboard',
  category: 'accessories',
  price: 29.59,
  quantity: 10,
  discount: 5
};

describe('Catalogue Identity', () => {
  beforeEach(() => {
    resetProducts();
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    resetProducts();
  });

  test('W10D4-AUTO-006: a catalogue with unique ids passes unchanged', () => {
    const catalogue = [gamingMouse, laptop, keyboard];
    const snapshot = structuredClone(catalogue);

    expect(() => assertCatalogueIdentity(catalogue)).not.toThrow();

    expect(catalogue).toEqual(snapshot);
  });

  test('W10D4-AUTO-007: assertion throws when two different products share an ID', () => {
    const catalogue = [gamingMouse, { ...laptop, id: 'p101' }, keyboard];
    const snapshot = structuredClone(catalogue);

    expect(() => assertCatalogueIdentity(catalogue)).toThrow(
      new Error('Duplicate product id "p101" at index 1')
    );

    expect(catalogue).toEqual(snapshot);
  });

  test('W10D4-AUTO-008: GET returns a generic 500 when the catalogue has duplicate ids', async () => {
    products.push(duplicateOf('p101'));

    const response = await request(app).get('/api/products');

    expect(response.status).toBe(500);
    expect(response.body).toEqual(GENERIC_500);
    expect(JSON.stringify(response.body)).not.toContain('Duplicate');

    expect(consoleErrorSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        message: `Duplicate product id "p101" at index ${products.length - 1}`
      })
    );
  });

  test('W10D4-AUTO-009: PATCH returns a generic 500 when the catalogue has duplicate ids', async () => {
    products.push(duplicateOf('p101'));
    const snapshot = structuredClone(products);

    const response = await request(app)
      .patch('/api/products/p101')
      .send({ quantity: 99 });

    expect(response.status).toBe(500);
    expect(response.body).toEqual(GENERIC_500);
    expect(products).toEqual(snapshot);
  });

  test('W10D4-AUTO-010: Existing GET and POST behaviours are preserved after restoration', async () => {
    const validProduct = {
      name: 'USB-C Hub',
      category: 'accessories',
      price: 39.99,
      quantity: 5
    };

    products.push(duplicateOf('p101'));

    const response1 = await request(app).get('/api/products');

    expect(response1.status).toBe(500);
    expect(response1.body).toEqual(GENERIC_500);

    resetProducts();

    const response2 = await request(app).get('/api/products');
    expect(response2.status).toBe(200);
    expect(response2.body.count).toEqual(originalProducts.length);

    const createdProduct = await request(app)
      .post('/api/products')
      .send(validProduct);

    expect(createdProduct.status).toBe(201);
    expect(createdProduct.body.data).toEqual({
      ...validProduct,
      id: expect.any(String)
    });

    const { id } = createdProduct.body.data;

    const retrieveProductById = await request(app).get(`/api/products/${id}`);

    expect(retrieveProductById.status).toBe(200);
    expect(retrieveProductById.body.data).toEqual({ ...validProduct, id });
  });

  const invalid = [
    {
      input: null,
      message: 'Catalogue must be an array',
      label: 'null catalogue'
    },
    {
      input: {},
      message: 'Catalogue must be an array',
      label: 'empty object catalogue'
    },
    {
      input: 'p101',
      message: 'Catalogue must be an array',
      label: 'string catalogue'
    },
    {
      input: [gamingMouse, null],
      message: 'Product at index 1 is not an object',
      label: 'null product in the catalogue'
    },
    {
      input: [{ name: 'No id' }],
      message: 'Product at index 0 has an invalid id',
      label: 'no id product in catalogue'
    },
    {
      input: [{ ...gamingMouse, id: 999 }],
      message: 'Product at index 0 has an invalid id',
      label: 'numeric id in the product'
    },
    {
      input: [{ ...gamingMouse, id: '     ' }],
      message: 'Product at index 0 has an invalid id',
      label: 'blank id in the product'
    },
    {
      input: [gamingMouse, laptop, { ...keyboard, id: 'p101' }],
      message: 'Duplicate product id "p101" at index 2',
      label: 'duplicate id'
    }
  ];

  test.each(invalid)('W10D4-AUTO-011: rejects $label', ({ input, message }) => {
    const catalogue = input;
    const snapshot = structuredClone(catalogue);

    expect(() => assertCatalogueIdentity(catalogue)).toThrow(
      new Error(message)
    );

    expect(catalogue).toEqual(snapshot);
  });

  test('W10D4-AUTO-012: an empty catalogue passes', () => {
    const catalogue = [];

    expect(() => assertCatalogueIdentity(catalogue)).not.toThrow();
    expect(catalogue).toEqual([]);
  });

  test('W10D4-AUTO-013: POST returns a generic 500 when the catalogue has duplicate ids', async () => {
    const validProduct = {
      name: 'USB-C Hub',
      category: 'accessories',
      price: 39.99,
      quantity: 5
    };

    products.push(duplicateOf('p101'));
    const snapshot = structuredClone(products);

    const createdProduct = await request(app)
      .post('/api/products')
      .send(validProduct);

    expect(createdProduct.status).toBe(500);
    expect(createdProduct.body).toEqual(GENERIC_500);
    expect(products).toEqual(snapshot);
  });

  test('W10D4-AUTO-014: DELETE returns a generic 500 when the catalogue has duplicate ids', async () => {
    products.push(duplicateOf('p101'));
    const snapshot = structuredClone(products);

    const response = await request(app).delete('/api/products/p101');

    expect(response.status).toBe(500);
    expect(response.body).toEqual(GENERIC_500);
    expect(products).toEqual(snapshot);
  });
});
