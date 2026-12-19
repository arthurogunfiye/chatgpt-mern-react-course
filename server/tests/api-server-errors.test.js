import express from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import app from '../src/app.js';
import apiErrorHandler from '../src/middleware/apiErrorHandler.js';

let consoleErrorSpy;

function createFailureTestApp() {
  const testApp = express();

  testApp.get('/fail-sync', () => {
    throw new Error('PRIVATE_TEST_DETAIL');
  });

  testApp.get('/fail-async', async () => {
    throw new Error('PRIVATE_TEST_DETAIL');
  });

  testApp.use(apiErrorHandler);

  return testApp;
}

describe('API server errors', () => {
  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  test('AUTO-043: Synchronous errors return safe HTTP 500', async () => {
    const failureApp = createFailureTestApp();

    const response = await request(failureApp).get('/fail-sync');

    expect(response.status).toBe(500);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.body).toEqual({
      error: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected server error occurred'
    });
    expect(consoleErrorSpy).toHaveBeenCalled();
  });

  test('AUTO-044: Async rejection errors return safe HTTP 500', async () => {
    const failureApp = createFailureTestApp();

    const response = await request(failureApp).get('/fail-async');

    expect(response.status).toBe(500);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.body).toEqual({
      error: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected server error occurred'
    });
    expect(consoleErrorSpy).toHaveBeenCalled();
  });

  test('AUTO-045: error responses do not leak internal details', async () => {
    const failureApp = createFailureTestApp();

    const response = await request(failureApp).get('/fail-async');

    expect(response.status).toBe(500);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.text).not.toContain('PRIVATE_TEST_DETAIL');
    expect(JSON.stringify(response.body)).not.toContain('PRIVATE_TEST_DETAIL');
  });

  test('AUTO-046: Malformed JSON still returns HTTP 400', async () => {
    const response = await request(app)
      .post('/api/products')
      .set('Content-Type', 'application/json')
      .send('{"name":');

    expect(response.status).toBe(400);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.body).toEqual({
      error: 'INVALID_JSON',
      message: 'Malformed JSON request body'
    });
  });

  test('AUTO-047: Missing-route returns HTTP 404', async () => {
    const response = await request(app).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.body).toEqual({
      error: 'ROUTE_NOT_FOUND',
      message: 'Cannot GET /api/does-not-exist'
    });
  });

  test('AUTO-048: delegates to next(err) when headers were already sent', () => {
    // Arrange: a fake error, a fake response that has already started, and a fake next
    const err = new Error('PRIVATE_TEST_DETAIL');
    const res = {
      headersSent: true,
      status: vi.fn(),
      json: vi.fn()
    };
    const next = vi.fn();

    // Act: call the middleware directly
    apiErrorHandler(err, {}, res, next);

    // Assert: the error was handed on, unchanged
    expect(next).toHaveBeenCalledWith(err);

    // Assert: the handler did NOT try to send its own response
    expect(res.status).not.toHaveBeenCalled();
    expect(res.json).not.toHaveBeenCalled();

    // Assert: it stopped before reaching the logging step
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });
});
