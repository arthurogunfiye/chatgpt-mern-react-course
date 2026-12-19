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

const errorMsg = {
  error: 'INVALID_JSON',
  message: 'Malformed JSON request body'
};

beforeEach(() => {
  products.splice(0, products.length, ...structuredClone(originalProducts));
});

describe('Malformed JSON', () => {
  test('B-TC-001: malformed JSON to products', async () => {
    const response1 = await request(app).get('/api/products');
    const count1 = response1.body.count;
    expect(count1).toBe(19);

    const response = await request(app)
      .post('/api/products')
      .set('Content-Type', 'application/json')
      .send('{"name":');

    expect(response.status).toBe(400);
    expect(response.body).toEqual(errorMsg);

    const response2 = await request(app).get('/api/products');
    const count2 = response2.body.count;
    expect(count2).toBe(19);
  });

  test('B-TC-002: malformed JSON to echo', async () => {
    const response = await request(app)
      .post('/api/echo')
      .set('Content-Type', 'application/json')
      .send('{"message":');

    expect(response.status).toBe(400);
    expect(response.body).toEqual(errorMsg);
  });

  test('B-TC-003: valid JSON with an invalid price', async () => {
    const response1 = await request(app)
      .post('/api/products')
      .send({ ...validProduct, price: '79.99' });

    expect(response1.status).toBe(400);
    expect(response1.body.error).toBe('INVALID_PRODUCT');

    const response2 = await request(app).get('/api/products');
    const count = response2.body.count;
    expect(count).toBe(19);
  });

  test('B-TC-004: recovery after a malformed request', async () => {
    const response1 = await request(app)
      .post('/api/products')
      .set('Content-Type', 'application/json')
      .send('{"name":');

    expect(response1.status).toBe(400);
    expect(response1.body.error).toBe(errorMsg.error);

    const response2 = await request(app)
      .post('/api/products')
      .send(validProduct);

    expect(response2.status).toBe(201);
    expect(response2.body.message).toBe('Product created successfully');
    expect(response2.body.data).toMatchObject(validProduct);
    expect(response2.body.data.id).toEqual(expect.any(String));

    const response3 = await request(app).get('/api/products');
    expect(response3.body.count).toBe(20);

    const id = response2.body.data.id;
    const response4 = await request(app).get(`/api/products/${id}`);

    expect(response4.status).toBe(200);
    expect(response4.body.data.id).toBe(id);
    expect(response4.body.data.name).toBe(validProduct.name);
    expect(response4.body.data.price).toBe(validProduct.price);
  });
});
