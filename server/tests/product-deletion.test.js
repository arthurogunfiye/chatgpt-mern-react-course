import request from 'supertest';
import { beforeEach, describe, expect, test } from 'vitest';
import app from '../src/app.js';
import { products } from '../src/data/products.js';

const originalProducts = structuredClone(products);

beforeEach(() => {
  products.splice(0, products.length, ...structuredClone(originalProducts));
});

describe('Product deletion API', () => {
  test('AUTO-018: deletes an existing product', async () => {
    const response = await request(app).delete('/api/products/p102');
    expect(response.status).toBe(204);
    expect(response.text).toBe('');
  });

  test('AUTO-019: deleted product is not retrievable', async () => {
    const deleteResponse = await request(app).delete('/api/products/p102');
    expect(deleteResponse.status).toBe(204);

    const getProductResponse = await request(app).get('/api/products/p102');
    expect(getProductResponse.status).toBe(404);
  });

  test('AUTO-020: deletion preserves other products', async () => {
    const deleteResponse = await request(app).delete('/api/products/p102');
    expect(deleteResponse.status).toBe(204);

    const listProductsResponse = await request(app).get('/api/products');
    expect(listProductsResponse.body.count).toBe(18);

    const ids = listProductsResponse.body.data.map(p => p.id);
    expect(ids).toEqual([
      'p101',
      'p103',
      'p104',
      'p105',
      'p106',
      'p107',
      'p108',
      'p109',
      'p110',
      'p111',
      'p112',
      'p113',
      'p114',
      'p115',
      'p116',
      'p117',
      'p118',
      'p119'
    ]);
    expect(listProductsResponse.body.data).toEqual(
      originalProducts.filter(product => product.id !== 'p102')
    );
  });

  test('AUTO-021: unknown ID returns 404', async () => {
    const deleteResponse = await request(app).delete('/api/products/p999');
    expect(deleteResponse.status).toBe(404);
    expect(deleteResponse.body.error).toBe('PRODUCT_NOT_FOUND');

    const listProductsResponse = await request(app).get('/api/products');
    expect(listProductsResponse.body.count).toBe(19);
    expect(listProductsResponse.body.data).toEqual(originalProducts);
  });

  test('AUTO-022: repeated deletion leaves item absent', async () => {
    const firstDelete = await request(app).delete('/api/products/p102');
    expect(firstDelete.status).toBe(204);
    expect(firstDelete.text).toBe('');

    const secondDelete = await request(app).delete('/api/products/p102');
    expect(secondDelete.status).toBe(404);
    expect(secondDelete.body.error).toBe('PRODUCT_NOT_FOUND');

    const getProduct = await request(app).get('/api/products/p102');
    expect(getProduct.status).toBe(404);
  });

  test('AUTO-023: newly created product can be deleted', async () => {
    const createdPdt = await request(app).post('/api/products').send({
      name: 'Test Lamp',
      category: 'home',
      price: 20,
      quantity: 3
    });

    expect(createdPdt.status).toBe(201);

    const pdtUuid = createdPdt.body.data.id;

    const deletePdtResponse = await request(app).delete(
      `/api/products/${pdtUuid}`
    );
    expect(deletePdtResponse.status).toBe(204);
    expect(deletePdtResponse.text).toBe('');

    const getProductResponse = await request(app).get(
      `/api/products/${pdtUuid}`
    );
    expect(getProductResponse.status).toBe(404);

    const listProductsResponse = await request(app).get('/api/products');
    expect(listProductsResponse.body.data).toEqual(originalProducts);
  });
});
