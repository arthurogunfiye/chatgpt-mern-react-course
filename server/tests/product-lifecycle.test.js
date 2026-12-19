import request from 'supertest';
import { beforeEach, describe, expect, test } from 'vitest';
import app from '../src/app.js';
import { products } from '../src/data/products.js';

const originalProducts = structuredClone(products);

const validProduct = {
  name: 'USB-C Hub',
  category: 'accessories',
  price: 39.99,
  quantity: 5
};

const secondProduct = {
  name: 'Mouse Pad',
  category: 'accessories',
  price: 9.99,
  quantity: 6
};

beforeEach(() => {
  products.splice(0, products.length, ...structuredClone(originalProducts));
});

// Returns the full GET /api/products body, so tests compare every product
// and the count, not only the length.
async function getCatalogue() {
  const response = await request(app).get('/api/products');

  expect(response.status).toBe(200);

  return response.body;
}

describe('MyStore product lifecycle and data integrity', () => {
  test('B-TC-005: complete product lifecycle', async () => {
    // POST: create the product
    const created = await request(app).post('/api/products').send(validProduct);

    expect(created.status).toBe(201);
    expect(created.body.data).toEqual({
      ...validProduct,
      id: expect.any(String)
    });

    const { id } = created.body.data;

    // GET: retrieve it by its generated ID
    const retrieved = await request(app).get(`/api/products/${id}`);

    expect(retrieved.status).toBe(200);
    expect(retrieved.body.data).toEqual({ ...validProduct, id });

    // PATCH: set the quantity to zero
    const updated = await request(app)
      .patch(`/api/products/${id}`)
      .send({ quantity: 0 });

    expect(updated.status).toBe(200);
    expect(updated.body.data).toEqual({ ...validProduct, id, quantity: 0 });

    // GET: quantity changed, every other field preserved
    const retrievedAfterUpdate = await request(app).get(`/api/products/${id}`);

    expect(retrievedAfterUpdate.status).toBe(200);
    expect(retrievedAfterUpdate.body.data).toEqual({
      ...validProduct,
      id,
      quantity: 0
    });

    // DELETE: remove the product
    const deleted = await request(app).delete(`/api/products/${id}`);

    expect(deleted.status).toBe(204);
    expect(deleted.text).toBe('');

    // GET: the product is gone and the original catalogue is intact
    const retrievedAfterDelete = await request(app).get(`/api/products/${id}`);

    expect(retrievedAfterDelete.status).toBe(404);
    expect(await getCatalogue()).toEqual({
      data: originalProducts,
      count: originalProducts.length
    });
  });

  test('B-TC-006: validation preview is non-destructive', async () => {
    const before = await getCatalogue();

    const invalidResponse = await request(app)
      .post('/api/products/validate')
      .send({ name: '   ', category: '', price: 0, quantity: -1 });

    expect(invalidResponse.status).toBe(422);
    expect(invalidResponse.body).toEqual({
      valid: false,
      errors: [
        {
          field: 'name',
          code: 'INVALID_NAME',
          message: 'name must be a non-empty string'
        },
        {
          field: 'category',
          code: 'INVALID_CATEGORY',
          message: 'category must be a non-empty string'
        },
        {
          field: 'price',
          code: 'INVALID_PRICE',
          message: 'price must be a positive finite number'
        },
        {
          field: 'quantity',
          code: 'INVALID_QUANTITY',
          message: 'quantity must be a non-negative safe integer'
        }
      ]
    });

    const validResponse = await request(app)
      .post('/api/products/validate')
      .send(validProduct);

    expect(validResponse.status).toBe(200);
    expect(validResponse.body).toEqual({ valid: true, errors: [] });

    expect(await getCatalogue()).toEqual(before);
  });

  test('B-TC-007: rejected mutations leave state unchanged', async () => {
    const before = await getCatalogue();

    const postResponse = await request(app)
      .post('/api/products')
      .send({ ...validProduct, price: -10 });

    expect(postResponse.status).toBe(400);
    expect(postResponse.body).toEqual({
      error: 'INVALID_PRODUCT',
      message: 'Invalid product information'
    });

    const patchResponse = await request(app)
      .patch('/api/products/p101')
      .send({ quantity: 7, price: 0.01 });

    expect(patchResponse.status).toBe(400);
    expect(patchResponse.body).toEqual({
      error: 'INVALID_PATCH_FIELDS',
      message: 'Only quantity can be updated'
    });

    expect(await getCatalogue()).toEqual(before);
  });

  test('B-TC-008: repeated DELETE preserves other products', async () => {
    const firstDelete = await request(app).delete('/api/products/p102');

    expect(firstDelete.status).toBe(204);
    expect(firstDelete.text).toBe('');

    // Snapshot the remaining catalogue: this is the baseline for the repeat
    const afterFirstDelete = await getCatalogue();

    expect(afterFirstDelete.data.map(product => product.id)).toEqual([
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

    const secondDelete = await request(app).delete('/api/products/p102');

    expect(secondDelete.status).toBe(404);
    expect(secondDelete.body).toEqual({
      error: 'PRODUCT_NOT_FOUND',
      message: 'Product with ID p102 not found'
    });

    expect(await getCatalogue()).toEqual(afterFirstDelete);

    // Gaming Mouse and Monitor are still retrievable and unchanged
    for (const id of ['p101', 'p103']) {
      const response = await request(app).get(`/api/products/${id}`);

      expect(response.status).toBe(200);
      expect(response.body.data).toEqual(
        originalProducts.find(product => product.id === id)
      );
    }
  });

  test('B-TC-009: IDs remain unique and unknown DELETE is safe', async () => {
    const start = await getCatalogue();

    expect(start.count).toBe(originalProducts.length);

    const first = await request(app).post('/api/products').send(validProduct);
    const second = await request(app).post('/api/products').send(secondProduct);

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);

    const firstCreated = first.body.data;
    const secondCreated = second.body.data;

    expect(firstCreated.id).not.toBe(secondCreated.id);

    const beforeUnknownDelete = await getCatalogue();

    expect(beforeUnknownDelete).toEqual({
      data: [...originalProducts, firstCreated, secondCreated],
      count: originalProducts.length + 2
    });

    const unknownDelete = await request(app).delete(
      '/api/products/does-not-exist'
    );

    expect(unknownDelete.status).toBe(404);
    expect(unknownDelete.body).toEqual({
      error: 'PRODUCT_NOT_FOUND',
      message: 'Product with ID does-not-exist not found'
    });

    expect(await getCatalogue()).toEqual(beforeUnknownDelete);

    // Both new products are still retrievable through their own IDs
    for (const product of [firstCreated, secondCreated]) {
      const response = await request(app).get(`/api/products/${product.id}`);

      expect(response.status).toBe(200);
      expect(response.body.data).toEqual(product);
    }
  });

  test('B-TC-010: rejected updates mid-lifecycle do not block later valid updates', async () => {
    // Create the product and retrieve it
    const created = await request(app).post('/api/products').send(validProduct);

    expect(created.status).toBe(201);

    const { id } = created.body.data;
    const storedProduct = { ...validProduct, id };

    const retrieved = await request(app).get(`/api/products/${id}`);

    expect(retrieved.status).toBe(200);
    expect(retrieved.body.data).toEqual(storedProduct);

    const catalogueBeforeRejections = await getCatalogue();

    // Attempt an invalid quantity: rejected by the quantity check
    const invalidQuantity = await request(app)
      .patch(`/api/products/${id}`)
      .send({ quantity: -1 });

    expect(invalidQuantity.status).toBe(400);
    expect(invalidQuantity.body).toEqual({
      error: 'INVALID_QUANTITY',
      message: 'quantity must be a non-negative safe integer'
    });

    // Attempt a valid quantity with an unsupported field: rejected by the
    // allowed-fields check, a different path through the handler
    const unsupportedField = await request(app)
      .patch(`/api/products/${id}`)
      .send({ quantity: 3, price: 0.01 });

    expect(unsupportedField.status).toBe(400);
    expect(unsupportedField.body).toEqual({
      error: 'INVALID_PATCH_FIELDS',
      message: 'Only quantity can be updated'
    });

    // Neither rejection changed the product or any other part of the catalogue
    const afterRejections = await request(app).get(`/api/products/${id}`);

    expect(afterRejections.status).toBe(200);
    expect(afterRejections.body.data).toEqual(storedProduct);
    expect(await getCatalogue()).toEqual(catalogueBeforeRejections);

    // A valid update still succeeds and is saved
    const validUpdate = await request(app)
      .patch(`/api/products/${id}`)
      .send({ quantity: 3 });

    expect(validUpdate.status).toBe(200);
    expect(validUpdate.body.data).toEqual({ ...storedProduct, quantity: 3 });

    const afterValidUpdate = await request(app).get(`/api/products/${id}`);

    expect(afterValidUpdate.body.data).toEqual({
      ...storedProduct,
      quantity: 3
    });

    // Delete it: the product is gone and the original catalogue is intact
    const deleted = await request(app).delete(`/api/products/${id}`);

    expect(deleted.status).toBe(204);

    const afterDelete = await request(app).get(`/api/products/${id}`);

    expect(afterDelete.status).toBe(404);
    expect(await getCatalogue()).toEqual({
      data: originalProducts,
      count: originalProducts.length
    });
  });
});
