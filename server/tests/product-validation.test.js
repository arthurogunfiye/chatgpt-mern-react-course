import request from 'supertest';
import { beforeEach, describe, expect, test } from 'vitest';
import app from '../src/app.js';
import { products } from '../src/data/products.js';
import {
  isNonEmptyString,
  isValidPrice,
  isValidQuantity
} from '../src/validators/productValidation.js';

const validProduct = {
  name: 'USB-C Hub',
  category: 'accessories',
  price: 39.99,
  quantity: 5
};

const originalProducts = structuredClone(products);

beforeEach(() => {
  products.splice(0, products.length, ...structuredClone(originalProducts));
});

describe('Product validators', () => {
  test.each([
    { label: 'a normal string', value: 'Keyboard', expected: true },
    { label: 'a padded string', value: '  Keyboard  ', expected: true },
    { label: 'a numeric string', value: '0', expected: true },
    { label: 'an empty string', value: '', expected: false },
    { label: 'spaces only', value: '   ', expected: false },
    { label: 'tabs and newlines only', value: '\t\n', expected: false },
    { label: 'a number', value: 5, expected: false },
    { label: 'a boolean', value: true, expected: false },
    { label: 'an array', value: ['Keyboard'], expected: false },
    { label: 'an object', value: {}, expected: false },
    { label: 'null', value: null, expected: false },
    { label: 'undefined', value: undefined, expected: false }
  ])(
    'AUTO-028: isNonEmptyString() returns $expected for $label',
    ({ value, expected }) => {
      expect(isNonEmptyString(value)).toBe(expected);
    }
  );

  test.each([
    { label: 'a positive integer', value: 48, expected: true },
    { label: 'a positive decimal', value: 39.99, expected: true },
    { label: 'a price just above zero', value: 0.01, expected: true },
    { label: 'zero', value: 0, expected: false },
    { label: 'a negative number', value: -1, expected: false },
    { label: 'a numeric string', value: '39.99', expected: false },
    { label: 'NaN', value: NaN, expected: false },
    { label: 'Infinity', value: Infinity, expected: false },
    { label: '-Infinity', value: -Infinity, expected: false },
    { label: 'null', value: null, expected: false },
    { label: 'undefined', value: undefined, expected: false }
  ])(
    'AUTO-029: isValidPrice() returns $expected for $label',
    ({ value, expected }) => {
      expect(isValidPrice(value)).toBe(expected);
    }
  );

  test.each([
    { label: 'zero', value: 0, expected: true },
    { label: 'a positive integer', value: 5, expected: true },
    {
      label: 'the largest safe integer',
      value: Number.MAX_SAFE_INTEGER,
      expected: true
    },
    {
      label: 'an unsafe integer',
      value: Number.MAX_SAFE_INTEGER + 1,
      expected: false
    },
    { label: 'a negative integer', value: -1, expected: false },
    { label: 'a decimal', value: 1.5, expected: false },
    { label: 'a numeric string', value: '5', expected: false },
    { label: 'NaN', value: NaN, expected: false },
    { label: 'Infinity', value: Infinity, expected: false },
    { label: 'null', value: null, expected: false },
    { label: 'undefined', value: undefined, expected: false }
  ])(
    'AUTO-030: isValidQuantity() returns $expected for $label',
    ({ value, expected }) => {
      expect(isValidQuantity(value)).toBe(expected);
    }
  );
});

describe('Product validation through the API', () => {
  test('AUTO-031: POST creates a valid product and trims its text fields', async () => {
    const response = await request(app)
      .post('/api/products')
      .send({
        ...validProduct,
        name: '  USB-C Hub  ',
        category: '  accessories  '
      });

    expect(response.status).toBe(201);
    expect(response.body.data).toEqual({
      ...validProduct,
      id: expect.any(String)
    });
  });

  test.each([
    { label: 'a missing name', field: 'name', value: undefined },
    { label: 'a blank name', field: 'name', value: '   ' },
    { label: 'a missing category', field: 'category', value: undefined },
    { label: 'a blank category', field: 'category', value: '   ' },
    { label: 'a missing price', field: 'price', value: undefined },
    { label: 'a zero price', field: 'price', value: 0 },
    { label: 'a string price', field: 'price', value: '39.99' },
    { label: 'a missing quantity', field: 'quantity', value: undefined },
    { label: 'a negative quantity', field: 'quantity', value: -1 },
    { label: 'a decimal quantity', field: 'quantity', value: 1.5 }
  ])('AUTO-031: POST rejects $label', async ({ field, value }) => {
    // JSON leaves out undefined values, so undefined sends a missing field.
    const response = await request(app)
      .post('/api/products')
      .send({ ...validProduct, [field]: value });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'INVALID_PRODUCT',
      message: 'Invalid product information'
    });
  });

  test('AUTO-031: POST rejects a request with no body', async () => {
    const response = await request(app).post('/api/products');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'INVALID_PRODUCT',
      message: 'Invalid product information'
    });
  });

  test.each([
    { label: 'zero', quantity: 0 },
    { label: 'a positive integer', quantity: 7 }
  ])('AUTO-032: PATCH accepts $label', async ({ quantity }) => {
    const response = await request(app)
      .patch('/api/products/p101')
      .send({ quantity });

    expect(response.status).toBe(200);
    expect(response.body.data.quantity).toBe(quantity);
  });

  test.each([
    {
      label: 'a negative quantity',
      body: { quantity: -1 },
      error: 'INVALID_QUANTITY'
    },
    {
      label: 'an unsafe integer quantity',
      body: { quantity: Number.MAX_SAFE_INTEGER + 1 },
      error: 'INVALID_QUANTITY'
    },
    { label: 'an empty object', body: {}, error: 'INVALID_QUANTITY' },
    {
      label: 'an unsupported field',
      body: { name: 'Renamed' },
      error: 'INVALID_PATCH_FIELDS'
    },
    {
      label: 'a valid quantity sent with an unsupported field',
      body: { quantity: 7, price: 0.01 },
      error: 'INVALID_PATCH_FIELDS'
    }
  ])('AUTO-032: PATCH rejects $label', async ({ body, error }) => {
    const response = await request(app).patch('/api/products/p101').send(body);

    expect(response.status).toBe(400);
    expect(response.body.error).toBe(error);
  });

  test.each([
    {
      label: 'POST with an invalid product',
      method: 'post',
      path: '/api/products',
      body: { ...validProduct, quantity: -1 },
      status: 400
    },
    {
      label: 'PATCH with an invalid quantity',
      method: 'patch',
      path: '/api/products/p101',
      body: { quantity: -1 },
      status: 400
    },
    {
      label: 'PATCH with an unsupported field',
      method: 'patch',
      path: '/api/products/p101',
      body: { quantity: 7, price: 0.01 },
      status: 400
    },
    {
      label: 'PATCH for an unknown product',
      method: 'patch',
      path: '/api/products/does-not-exist',
      body: { quantity: 7 },
      status: 404
    }
  ])(
    'AUTO-033: $label leaves the whole catalogue unchanged',
    async ({ method, path, body, status }) => {
      const response = await request(app)[method](path).send(body);

      expect(response.status).toBe(status);

      const catalogue = await request(app).get('/api/products');

      expect(catalogue.body).toEqual({
        data: originalProducts,
        count: originalProducts.length
      });
    }
  );
});
