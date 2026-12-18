import request from 'supertest';
import { describe, expect, test } from 'vitest';
import app from '../src/app.js';

describe('Unknown routes and existing error handling', () => {
  test('AUTO-039: unknown GET route returns JSON 404', async () => {
    const response = await request(app).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.body).toEqual({
      error: 'ROUTE_NOT_FOUND',
      message: 'Cannot GET /api/does-not-exist'
    });
  });

  test('AUTO-040: unknown POST route includes the method in its message', async () => {
    const response = await request(app).post('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.body).toEqual({
      error: 'ROUTE_NOT_FOUND',
      message: 'Cannot POST /api/does-not-exist'
    });
  });

  test('AUTO-041: unknown product ID is still handled by the product router', async () => {
    const response = await request(app).get('/api/products/p999');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: 'PRODUCT_NOT_FOUND',
      message: 'Product with ID p999 not found'
    });
  });

  test('AUTO-042: malformed JSON to an existing route still returns INVALID_JSON', async () => {
    const response = await request(app)
      .post('/api/echo')
      .set('Content-Type', 'application/json')
      .send('{"message":');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'INVALID_JSON',
      message: 'Malformed JSON request body'
    });
  });
});
