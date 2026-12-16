import request from 'supertest';
import { beforeEach, describe, expect, test } from 'vitest';
import app from '../src/app.js';
import { products } from '../src/data/products.js';

const originalProducts = structuredClone(products);

const invalidFieldsError = {
  error: 'INVALID_PATCH_FIELDS',
  message: 'Only quantity can be updated'
};

const originalMouse = {
  id: 'p101',
  name: 'Gaming Mouse',
  category: 'accessories',
  price: 48,
  quantity: 2
};

beforeEach(() => {
  products.splice(0, products.length, ...structuredClone(originalProducts));
});

describe('Product quantity update API', () => {
  test('AUTO-012: PATCH /api/products/:id updates the quantity', async () => {
    const response = await request(app)
      .patch('/api/products/p101')
      .send({ quantity: 7 });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Product quantity updated successfully');
    expect(response.body.data).toEqual({
      id: 'p101',
      name: 'Gaming Mouse',
      category: 'accessories',
      price: 48,
      quantity: 7
    });
  });

  test('AUTO-013: updated quantity is saved and visible to GET', async () => {
    await request(app).patch('/api/products/p101').send({ quantity: 7 });

    const response = await request(app).get('/api/products/p101');

    expect(response.status).toBe(200);
    expect(response.body.data.quantity).toBe(7);
  });

  test('AUTO-014: quantity can be set to zero', async () => {
    const response = await request(app)
      .patch('/api/products/p101')
      .send({ quantity: 0 });

    expect(response.status).toBe(200);
    expect(response.body.data.quantity).toBe(0);
  });

  test('AUTO-015: unknown product returns 404', async () => {
    const response = await request(app)
      .patch('/api/products/does-not-exist')
      .send({ quantity: 7 });

    expect(response.status).toBe(404);
    expect(response.body.error).toBe('PRODUCT_NOT_FOUND');
  });

  test.each([
    {
      id: 'AUTO-016a',
      label: 'negative number',
      body: { quantity: -1 }
    },
    { id: 'AUTO-016b', label: 'decimal', body: { quantity: 2.5 } },
    { id: 'AUTO-016c', label: 'string', body: { quantity: '7' } },
    { id: 'AUTO-016d', label: 'null', body: { quantity: null } },
    { id: 'AUTO-016e', label: 'missing quantity', body: {} }
  ])(
    '$id: rejects $label and leaves the product unchanged',
    async ({ body }) => {
      const before = await request(app).get('/api/products/p101');

      const response = await request(app)
        .patch('/api/products/p101')
        .send(body);

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('INVALID_QUANTITY');

      const after = await request(app).get('/api/products/p101');
      expect(after.body.data).toEqual(before.body.data);
    }
  );

  test('AUTO-017: repeating the same PATCH leaves quantity at 7', async () => {
    await request(app).patch('/api/products/p101').send({ quantity: 7 });
    const response = await request(app)
      .patch('/api/products/p101')
      .send({ quantity: 7 });

    expect(response.status).toBe(200);
    expect(response.body.data.quantity).toBe(7);
  });

  test('AUTO-024: rejects quantity submitted with a manipulated price', async () => {
    const response = await request(app).patch('/api/products/p101').send({
      quantity: 7,
      price: 0.01
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual(invalidFieldsError);

    const getProductResponse = await request(app).get('/api/products/p101');

    expect(getProductResponse.body.data).toEqual(originalMouse);
  });

  test('AUTO-025: rejects quantity and manipulated ID submitted together', async () => {
    const response = await request(app).patch('/api/products/p101').send({
      quantity: 7,
      id: 'p999'
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual(invalidFieldsError);

    const getProductResponse = await request(app).get('/api/products/p101');

    expect(getProductResponse.body.data).toEqual(originalMouse);
  });

  test('AUTO-026: rejects only price submitted', async () => {
    const response = await request(app).patch('/api/products/p101').send({
      price: 0.01
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual(invalidFieldsError);

    const getProductResponse = await request(app).get('/api/products/p101');

    expect(getProductResponse.body.data).toEqual(originalMouse);
  });

  test('AUTO-027: Accepts valid quantity-only PATCH', async () => {
    const response = await request(app).patch('/api/products/p101').send({
      quantity: 7
    });

    expect(response.status).toBe(200);

    const getProductResponse = await request(app).get('/api/products/p101');

    expect(getProductResponse.body.data).toEqual({
      ...originalMouse,
      quantity: 7
    });
  });
});
