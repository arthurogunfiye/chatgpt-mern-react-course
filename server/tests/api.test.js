import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';

describe('MyStore API', () => {
  test('GET /api/health returns HTTP 200', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      status: 'ok',
      service: 'mystore-api'
    });
  });

  test('GET /api/info returns HTTP 200', async () => {
    const response = await request(app).get('/api/info');

    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      name: 'MyStore API',
      version: '1.0.0',
      environment: 'development'
    });
  });

  test('GET /api/products returns HTTP 200 and 19 products', async () => {
    const response = await request(app).get('/api/products');

    expect(response.status).toBe(200);

    expect(response.body.data).toHaveLength(19);
    expect(response.body.count).toBe(response.body.data.length);
  });

  test('GET /api/products/p101 returns HTTP 200 and Gaming Mouse product', async () => {
    const response = await request(app).get('/api/products/p101');

    expect(response.status).toBe(200);

    expect(response.body.data.name).toBe('Gaming Mouse');
    expect(response.body.data.id).toBe('p101');
  });

  test('GET /api/products?category=accessories returns HTTP 200 and only accessories', async () => {
    const response = await request(app).get(
      '/api/products?category=accessories'
    );

    expect(response.status).toBe(200);

    expect(response.body.data).toHaveLength(2);
    expect(response.body.data.every(p => p.category === 'accessories')).toBe(
      true
    );
    expect(response.body.count).toBe(response.body.data.length);
  });

  test('GET /api/products?category=unknown returns HTTP 200 and empty array', async () => {
    const response = await request(app).get('/api/products?category=unknown');

    expect(response.status).toBe(200);

    expect(response.body.data).toHaveLength(0);
  });

  test('GET /api/products/p999 returns HTTP 404 and PRODUCT_NOT_FOUND', async () => {
    const response = await request(app).get('/api/products/p999');

    expect(response.status).toBe(404);

    expect(response.body.error).toBe('PRODUCT_NOT_FOUND');
    expect(response.body.message).toContain('p999');
  });
});
