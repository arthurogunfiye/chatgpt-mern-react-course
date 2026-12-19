import request from 'supertest';
import { describe, expect, test } from 'vitest';
import app from '../src/app.js';

const ALLOWED_ORIGIN = 'http://localhost:5173';
const DISALLOWED_ORIGIN = 'http://evil.example';

describe('CORS policy', () => {
  test('AUTO-049: allows the React development origin', async () => {
    const response = await request(app)
      .get('/api/products')
      .set('Origin', ALLOWED_ORIGIN);

    expect(response.status).toBe(200);
    expect(response.headers['access-control-allow-origin']).toBe(
      ALLOWED_ORIGIN
    );
    expect(response.headers.vary).toMatch(/Origin/);
  });

  test('AUTO-050: does not grant CORS to a disallowed origin', async () => {
    const response = await request(app)
      .get('/api/products')
      .set('Origin', DISALLOWED_ORIGIN);

    expect(response.status).toBe(200);
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  test('AUTO-051: allows PATCH preflight', async () => {
    const response = await request(app)
      .options('/api/products/p101')
      .set('Origin', ALLOWED_ORIGIN)
      .set('Access-Control-Request-Method', 'PATCH')
      .set('Access-Control-Request-Headers', 'content-type');

    expect(response.status).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBe(
      ALLOWED_ORIGIN
    );
    expect(response.headers['access-control-allow-methods']).toContain('PATCH');
    expect(response.headers['access-control-allow-headers']).toMatch(
      /content-type/i
    );
  });

  test('AUTO-052: allows request without Origin header', async () => {
    const response = await request(app).get('/api/products');

    expect(response.status).toBe(200);
    expect(response.body.data).toBeInstanceOf(Array);
    expect(response.body.data).toHaveLength(19);
    expect(response.body.count).toBe(response.body.data.length);
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  test('AUTO-053: malformed JSON returns 400 with CORS headers', async () => {
    const response = await request(app)
      .post('/api/products')
      .set('Content-Type', 'application/json')
      .set('Origin', ALLOWED_ORIGIN)
      .send('{"name":');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'INVALID_JSON',
      message: 'Malformed JSON request body'
    });
    expect(response.headers['access-control-allow-origin']).toBe(
      ALLOWED_ORIGIN
    );
  });
});
