import request from 'supertest';
import { beforeEach, describe, expect, test } from 'vitest';
import app from '../src/app.js';
import { products } from '../src/data/products.js';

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

describe('Product creation API', () => {
  test('AUTO-006: POST /api/products creates a valid product', async () => {
    const response = await request(app)
      .post('/api/products')
      .send(validProduct);

    expect(response.status).toBe(201);

    expect(response.body.message).toBe('Product created successfully');

    expect(response.body.data).toMatchObject(validProduct);

    expect(response.body.data.id).toEqual(expect.any(String));
  });

  test('AUTO-007: created product can be retrieved', async () => {
    const response1 = await request(app)
      .post('/api/products')
      .send(validProduct);

    expect(response1.status).toBe(201);

    const id = response1.body.data.id;
    const response2 = await request(app).get(`/api/products/${id}`);

    expect(response2.status).toBe(200);
    expect(response2.body.data.id).toBe(id);
    expect(response2.body.data.name).toBe(validProduct.name);
    expect(response2.body.data.price).toBe(validProduct.price);
  });

  test('AUTO-008: every new product gets a different ID', async () => {
    const response1 = await request(app)
      .post('/api/products')
      .send(validProduct);

    expect(response1.status).toBe(201);

    const response2 = await request(app).post('/api/products').send({
      name: 'Mouse Pad',
      category: 'accessories',
      price: 9.99,
      quantity: 6
    });

    expect(response2.status).toBe(201);

    const id1 = response1.body.data.id;
    const id2 = response2.body.data.id;

    expect(id1).not.toBe(id2);
  });

  test('AUTO-009: invalid input never changes the catalogue', async () => {
    const response1 = await request(app).get('/api/products');
    const count = response1.body.count;
    expect(count).toBe(19);

    const response2 = await request(app)
      .post('/api/products')
      .send({ ...validProduct, price: '39.99' });

    const response3 = await request(app)
      .post('/api/products')
      .send({ ...validProduct, quantity: -1 });

    expect(response2.status).toBe(400);
    expect(response3.status).toBe(400);
    expect(response2.body.error).toBe('INVALID_PRODUCT');
    expect(response3.body.error).toBe('INVALID_PRODUCT');

    const response4 = await request(app).get('/api/products');
    const newCount = response4.body.count;
    expect(newCount).toBe(19);
  });

  test('AUTO-010: zero quantity and test isolation', async () => {
    const response1 = await request(app).get('/api/products');
    const count = response1.body.count;
    expect(count).toBe(19);

    const response2 = await request(app)
      .post('/api/products')
      .send({ ...validProduct, quantity: 0 });

    expect(response2.status).toBe(201);
    expect(response2.body.data.quantity).toBe(0);

    const response3 = await request(app).get('/api/products');
    const newCount = response3.body.count;
    expect(newCount).toBe(20);
  });

  test('AUTO-011: Catalogue is reset after AUTO-010 adds a product', async () => {
    const response = await request(app).get('/api/products');

    expect(response.status).toBe(200);

    expect(response.body.data).toHaveLength(19);
    expect(response.body.count).toBe(response.body.data.length);
  });
});
