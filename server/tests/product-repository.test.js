import request from 'supertest';
import { beforeEach, describe, expect, test } from 'vitest';
import app from '../src/app.js';
import { products } from '../src/data/products.js';
import {
  createProduct,
  deleteProductById,
  findProductById,
  listProducts,
  updateProductQuantity
} from '../src/repositories/productRepository.js';

const originalProducts = structuredClone(products);

beforeEach(() => {
  products.splice(0, products.length, ...structuredClone(originalProducts));
});

describe('Product repository', () => {
  test('W10D4-AUTO-015: Returns a new array containing all current products', async () => {
    const result = await listProducts();

    expect(result).not.toBe(products);
    expect(result).toEqual(products);

    result.push({ id: 'extra' });
    expect(products).toHaveLength(originalProducts.length);
  });

  test('W10D4-AUTO-016: filters by exact, case-sensitive category', async () => {
    const snapshot = structuredClone(products);
    const listedProducts1 = await listProducts('accessories');

    const lowercaseIds = listedProducts1.map(product => product.id);

    expect(lowercaseIds).toEqual(['p101', 'p102']);

    const listedProducts2 = await listProducts('Accessories');

    const uppercaseIds = listedProducts2.map(product => product.id);

    expect(uppercaseIds).toEqual(['p105', 'p106', 'p107', 'p115']);

    expect(products).toEqual(snapshot);
  });

  test('W10D4-AUTO-017: Returns an empty array without changing stored products', async () => {
    const snapshot = structuredClone(products);

    const matchingProducts = await listProducts('cameras');

    expect(matchingProducts).toEqual([]);
    expect(products).toEqual(snapshot);
  });

  test('W10D4-AUTO-018: Returns the correct product, or null for unknown ID', async () => {
    const laptop = await findProductById('p104');
    expect(laptop).toMatchObject({
      id: 'p104',
      name: 'HP EliteBook 8 G1i Laptop'
    });

    const unknownProduct = await findProductById('p999');
    expect(unknownProduct).toBeNull();
  });

  const getContracts = [
    {
      label: 'the full catalogue',
      path: '/api/products',
      status: 200,
      body: { data: originalProducts, count: originalProducts.length }
    },
    {
      label: 'lowercase category',
      path: '/api/products?category=accessories',
      status: 200,
      body: {
        data: [
          {
            id: 'p101',
            name: 'Gaming Mouse',
            category: 'accessories',
            price: 48,
            quantity: 2
          },
          {
            id: 'p102',
            name: 'Keyboard',
            category: 'accessories',
            price: 30,
            quantity: 10
          }
        ],
        count: 2
      }
    },
    {
      label: 'product with id p104',
      path: '/api/products/p104',
      status: 200,
      body: {
        message: 'Product with id p104 retrieved successfully',
        data: {
          id: 'p104',
          name: 'HP EliteBook 8 G1i Laptop',
          price: 1713.59,
          category: 'Laptops',
          quantity: 5,
          discount: 15
        }
      }
    },
    {
      label: 'product with unknown id',
      path: '/api/products/p999',
      status: 404,
      body: {
        error: 'PRODUCT_NOT_FOUND',
        message: 'Product with ID p999 not found'
      }
    }
  ];

  test.each(getContracts)(
    'W10D4-AUTO-019: GET keeps the contract for $label',
    async ({ path, status, body }) => {
      const response = await request(app).get(path);

      expect(response.status).toBe(status);
      expect(response.body).toEqual(body);
    }
  );

  test('W10D4-AUTO-020: creates a product', () => {
    const before = structuredClone(products);

    const input = {
      name: 'USB-C Hub',
      category: 'accessories',
      price: 39.99,
      quantity: 5
    };

    const createdProduct = createProduct(input);

    expect(createdProduct).toEqual({ id: expect.any(String), ...input });
    expect(products).toHaveLength(before.length + 1);
    expect(products.slice(0, -1)).toEqual(before);
    expect(products.at(-1)).toEqual(createdProduct);
    expect(products.at(-1)).not.toBe(createdProduct);
  });

  test('W10D4-AUTO-021: updates only the requested quantity', async () => {
    const before = structuredClone(products);

    const updated = updateProductQuantity('p101', 7);

    expect(updated).toEqual({ ...before[0], quantity: 7 });

    const found = await findProductById('p101');

    expect(found.quantity).toBe(7);

    expect(products.filter(p => p.id !== 'p101')).toEqual(
      before.filter(p => p.id !== 'p101')
    );
  });

  test('W10D4-AUTO-022: returns null when updating an unknown product', () => {
    const before = structuredClone(products);

    expect(updateProductQuantity('p999', 7)).toBeNull();
    expect(products).toEqual(before);
  });

  test('W10D4-AUTO-023: deletes a product safely', async () => {
    const before = structuredClone(products);

    const deleted = deleteProductById('p101');

    expect(deleted).toEqual(before[0]);
    expect(await findProductById('p101')).toBeNull();
    expect(products.filter(p => p.id !== 'p101')).toEqual(
      before.filter(p => p.id !== 'p101')
    );

    const afterFirstDelete = structuredClone(products);

    expect(deleteProductById('p101')).toBeNull();
    expect(products).toEqual(afterFirstDelete);
  });

  test('W10D4-AUTO-024: POST, GET, PATCH and DELETE retain existing contracts', async () => {
    const before = structuredClone(products);

    const input = {
      name: 'USB-C Hub',
      category: 'accessories',
      price: 39.99,
      quantity: 5
    };

    const created = await request(app).post('/api/products').send(input);

    expect(created.status).toBe(201);
    expect(created.body).toEqual({
      message: 'Product created successfully',
      data: { id: expect.any(String), ...input }
    });

    const id = created.body.data.id;

    const getProduct = await request(app).get(`/api/products/${id}`);

    expect(getProduct.status).toBe(200);
    expect(getProduct.body).toEqual({
      message: `Product with id ${id} retrieved successfully`,
      data: created.body.data
    });

    const patchProduct = await request(app)
      .patch(`/api/products/${id}`)
      .send({ quantity: 9 });

    expect(patchProduct.status).toBe(200);
    expect(patchProduct.body).toEqual({
      message: 'Product quantity updated successfully',
      data: { ...created.body.data, quantity: 9 }
    });

    const deleteResponse = await request(app).delete(`/api/products/${id}`);
    expect(deleteResponse.status).toBe(204);
    expect(deleteResponse.text).toBe('');

    const notFound = {
      error: 'PRODUCT_NOT_FOUND',
      message: `Product with ID ${id} not found`
    };

    const getProductAfterDelete = await request(app).get(`/api/products/${id}`);

    expect(getProductAfterDelete.status).toBe(404);
    expect(getProductAfterDelete.body).toEqual(notFound);

    const deleteAgainResponse = await request(app).delete(
      `/api/products/${id}`
    );
    expect(deleteAgainResponse.status).toBe(404);
    expect(deleteAgainResponse.body).toEqual(notFound);

    expect(products).toEqual(before);
  });

  test('W10D4-AUTO-025: createProduct does not change its input and ignores extra fields', () => {
    const input = {
      name: 'USB-C Hub',
      category: 'accessories',
      price: 39.99,
      quantity: 5,
      isAdmin: true
    };

    const inputSnapshot = structuredClone(input);

    const created = createProduct(input);

    expect(input).toEqual(inputSnapshot);
    expect(created).not.toHaveProperty('isAdmin');
    expect(created).toEqual({
      id: expect.any(String),
      name: 'USB-C Hub',
      category: 'accessories',
      price: 39.99,
      quantity: 5
    });
  });

  test('W10D4-AUTO-026: returns null when deleting a product with unknown id', () => {
    const before = structuredClone(products);

    expect(deleteProductById('p999')).toBeNull();

    expect(products).toEqual(before);
  });

  test.each([
    { label: 'all products', category: undefined },
    { label: 'a category', category: 'accessories' }
  ])(
    'W10D4-AUTO-027: listing $label returns independent objects',
    async ({ category }) => {
      const before = structuredClone(products);

      const result = await listProducts(category);

      result[0].quantity = 100;
      result[0].name = 'Some random name';

      expect(await findProductById('p101')).toEqual(before[0]);
      expect(products).toEqual(before);
    }
  );

  test('W10D4-AUTO-028: returned product cannot mutate storage', async () => {
    const before = structuredClone(products);

    const mouse = await findProductById('p101');

    mouse.price = 1;
    mouse.quantity = 999;

    expect(await findProductById('p101')).toEqual(before[0]);

    expect(products).toEqual(before);
  });

  test('W10D4-AUTO-029: updating a quantity still persists correctly', async () => {
    const before = structuredClone(products);

    const updated = updateProductQuantity('p101', 7);

    expect(updated).toEqual({ ...before[0], quantity: 7 });

    updated.quantity = 999; // change the returned copy

    // Read back: storage shows 7, so it was saved, and not 999, so the copy is detached.
    expect(await findProductById('p101')).toEqual({
      ...before[0],
      quantity: 7
    });

    // Unrelated products unchanged:
    expect(products.filter(p => p.id !== 'p101')).toEqual(
      before.filter(p => p.id !== 'p101')
    );
  });

  test('W10D4-AUTO-030: creating a product returns a detached copy', async () => {
    const input = {
      name: 'Amazon Fire TV Stick 4K',
      price: 39.99,
      category: 'Accessories',
      quantity: 6
    };

    const createdProduct = createProduct(input);

    expect(products).toHaveLength(originalProducts.length + 1);

    createdProduct.name = 'Changed';
    createdProduct.price = 1;

    expect(await findProductById(createdProduct.id)).toEqual({
      id: createdProduct.id,
      ...input
    });
  });

  test('W10D4-AUTO-031: GET/PATCH/DELETE API regression', async () => {
    const before = structuredClone(products);

    const getProduct = await request(app).get('/api/products/p101');

    expect(getProduct.status).toBe(200);
    expect(getProduct.body).toEqual({
      message: 'Product with id p101 retrieved successfully',
      data: before[0]
    });

    const patchProduct = await request(app)
      .patch('/api/products/p101')
      .send({ quantity: 0 });

    expect(patchProduct.status).toBe(200);
    expect(patchProduct.body).toEqual({
      message: 'Product quantity updated successfully',
      data: { ...before[0], quantity: 0 }
    });

    const secondGetProduct = await request(app).get('/api/products/p101');
    expect(secondGetProduct.status).toBe(200);
    expect(secondGetProduct.body.data.quantity).toBe(0);

    const deleteProduct = await request(app).delete('/api/products/p101');

    expect(deleteProduct.status).toBe(204);
    expect(deleteProduct.text).toBe('');

    const notFound = {
      error: 'PRODUCT_NOT_FOUND',
      message: `Product with ID p101 not found`
    };

    const getAfterDelete = await request(app).get('/api/products/p101');
    expect(getAfterDelete.status).toBe(404);
    expect(getAfterDelete.body).toEqual(notFound);

    const getProductsAfterDelete = await request(app).get(`/api/products`);

    expect(getProductsAfterDelete.status).toBe(200);
    expect(getProductsAfterDelete.body).toEqual({
      data: before.filter(p => p.id !== 'p101'),
      count: before.length - 1
    });

    expect(products).toEqual(before.filter(p => p.id !== 'p101'));
  });

  test('W10D4-REG-001: deleting returns a detached product snapshot', async () => {
    const storedReference = products.find(product => product.id === 'p101');

    const original = structuredClone(storedReference);

    const deleted = deleteProductById('p101');

    // Same product values, different object references.
    expect(deleted).toEqual(original);
    expect(deleted).not.toBe(storedReference);

    // Changing the returned object must not
    // mutate another previously held reference.
    deleted.price = 1;
    deleted.quantity = 999;

    expect(storedReference).toEqual(original);

    // The product is no longer in storage.
    expect(await findProductById('p101')).toBeNull();
  });
});
