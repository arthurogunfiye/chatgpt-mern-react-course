import request from 'supertest';
import { beforeEach, describe, expect, test } from 'vitest';
import app from '../src/app.js';
import { products } from '../src/data/products.js';
import { validateProductInput } from '../src/validators/productValidation.js';

const validProduct = {
  name: 'USB-C Hub',
  category: 'accessories',
  price: 39.99,
  quantity: 5
};

const invalidProduct = {
  name: '   ',
  category: '',
  price: 0,
  quantity: -1
};

// The expected contract is written out here, not imported from the source,
// so an accidental change to a code or message makes these tests fail.
const nameError = {
  field: 'name',
  code: 'INVALID_NAME',
  message: 'name must be a non-empty string'
};

const categoryError = {
  field: 'category',
  code: 'INVALID_CATEGORY',
  message: 'category must be a non-empty string'
};

const priceError = {
  field: 'price',
  code: 'INVALID_PRICE',
  message: 'price must be a positive finite number'
};

const quantityError = {
  field: 'quantity',
  code: 'INVALID_QUANTITY',
  message: 'quantity must be a non-negative safe integer'
};

const allErrors = [nameError, categoryError, priceError, quantityError];

const originalProducts = structuredClone(products);

beforeEach(() => {
  products.splice(0, products.length, ...structuredClone(originalProducts));
});

describe('validateProductInput()', () => {
  test('AUTO-034: returns an empty array for a valid product', () => {
    expect(validateProductInput(validProduct)).toEqual([]);
  });

  test.each([
    { label: 'every field is invalid', input: invalidProduct },
    { label: 'the input is an empty object', input: {} },
    { label: 'the input is null', input: null },
    { label: 'the input is undefined', input: undefined }
  ])('AUTO-034: reports all four errors when $label', ({ input }) => {
    expect(validateProductInput(input)).toEqual(allErrors);
  });

  test.each([
    { field: 'name', value: '   ', expectedError: nameError },
    { field: 'category', value: '', expectedError: categoryError },
    { field: 'price', value: '39.99', expectedError: priceError },
    { field: 'quantity', value: 1.5, expectedError: quantityError }
  ])(
    'AUTO-034: reports only $field when only $field is invalid',
    ({ field, value, expectedError }) => {
      const input = { ...validProduct, [field]: value };

      expect(validateProductInput(input)).toEqual([expectedError]);
    }
  );

  test('AUTO-034: reports only the invalid fields in a partly valid product', () => {
    const input = { ...validProduct, name: '', quantity: -1 };

    expect(validateProductInput(input)).toEqual([nameError, quantityError]);
  });
});

describe('POST /api/products/validate', () => {
  test.each([
    {
      label: 'every field is invalid',
      body: invalidProduct,
      errors: allErrors
    },
    {
      label: 'one field is invalid',
      body: { ...validProduct, price: 0 },
      errors: [priceError]
    },
    { label: 'no body is sent', body: undefined, errors: allErrors }
  ])(
    'AUTO-035: returns 422 and the expected errors when $label',
    async ({ body, errors }) => {
      const response = await request(app)
        .post('/api/products/validate')
        .send(body);

      expect(response.status).toBe(422);
      expect(response.body).toEqual({ valid: false, errors });
    }
  );

  test('AUTO-036: returns 200, valid: true and no errors for valid input', async () => {
    const response = await request(app)
      .post('/api/products/validate')
      .send(validProduct);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ valid: true, errors: [] });
  });

  test.each([
    { label: 'successful', body: validProduct, status: 200 },
    { label: 'unsuccessful', body: invalidProduct, status: 422 }
  ])(
    'AUTO-037: $label validation leaves the whole catalogue unchanged',
    async ({ body, status }) => {
      const before = await request(app).get('/api/products');

      const response = await request(app)
        .post('/api/products/validate')
        .send(body);

      expect(response.status).toBe(status);

      const after = await request(app).get('/api/products');

      expect(after.body).toEqual(before.body);
    }
  );
});

describe('POST /api/products regression', () => {
  test('AUTO-038: still returns 201 for valid input', async () => {
    const response = await request(app)
      .post('/api/products')
      .send(validProduct);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      message: 'Product created successfully',
      data: { ...validProduct, id: expect.any(String) }
    });
  });

  test('AUTO-038: still returns the exact original 400 response for invalid input', async () => {
    const response = await request(app)
      .post('/api/products')
      .send(invalidProduct);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'INVALID_PRODUCT',
      message: 'Invalid product information'
    });
  });
});
