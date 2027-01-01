import { afterEach, describe, expect, test, vi } from 'vitest';
import Product from '../src/models/Product.js';
import { products } from '../src/data/products.js';

import {
  prepareSeedOperations,
  seedProducts
} from '../src/seeds/seedProducts.js';

afterEach(() => {
  vi.restoreAllMocks();
});

const validProduct = {
  id: 'p101',
  name: 'Gaming Mouse',
  category: 'accessories',
  price: 48,
  quantity: 2
};

describe('MyStore database seeding', () => {
  test('W10D4-AUTO-062: prepares seed operations for all 19 products', async () => {
    const operations = await prepareSeedOperations(products);

    expect(operations).toHaveLength(19);

    expect(operations.map(operation => operation.updateOne.filter.id)).toEqual(
      products.map(product => product.id)
    );

    expect(operations[0]).toEqual({
      updateOne: {
        filter: {
          id: 'p101'
        },
        update: {
          $setOnInsert: {
            id: 'p101',
            name: 'Gaming Mouse',
            category: 'accessories',
            price: 48,
            quantity: 2
          }
        },
        upsert: true
      }
    });
  });

  test('W10D4-AUTO-063: preserves existing discount values and omits missing discounts', async () => {
    const operations = await prepareSeedOperations(products);

    const gamingMouse = operations[0].updateOne.update.$setOnInsert;
    expect(gamingMouse).not.toHaveProperty('discount');

    const laptop = operations[3].updateOne.update.$setOnInsert;
    expect(laptop.discount).toBe(15);

    const boseHeadphones = operations[4].updateOne.update.$setOnInsert;
    expect(boseHeadphones.discount).toBe(0);
  });

  test.each([
    {
      label: 'non-array',
      catalogue: {},
      message: 'Catalogue must be an array'
    },
    {
      label: 'empty',
      catalogue: [],
      message: 'Seed catalogue must not be empty'
    }
  ])(
    'W10D4-AUTO-064: rejects $label catalogue',
    async ({ catalogue, message }) => {
      await expect(prepareSeedOperations(catalogue)).rejects.toThrow(message);
    }
  );

  test('W10D4-AUTO-065: rejects duplicated seed product ID', async () => {
    const catalogue = [
      { ...validProduct },
      {
        id: 'p101',
        name: 'Towel',
        category: 'accessories',
        price: 8,
        quantity: 5
      }
    ];

    await expect(prepareSeedOperations(catalogue)).rejects.toThrow(
      'Duplicate product id "p101" at index 1'
    );
  });

  test('W10D4-AUTO-066: rejects ID surrounded with whitespace', async () => {
    const catalogue = [{ ...validProduct, id: '    p101   ' }];

    await expect(prepareSeedOperations(catalogue)).rejects.toThrow(
      'Seed product ID must not contain surrounding whitespace:     p101   '
    );
  });

  test('W10D4-AUTO-067: rejects price supplied as string before Mongoose coercion', async () => {
    const catalogue = [{ ...validProduct, price: '48' }];

    await expect(prepareSeedOperations(catalogue)).rejects.toThrow(
      'price must be a positive finite number'
    );
  });

  test.each([
    { label: 'negative', quantity: -1 },
    { label: 'fractional', quantity: 1.5 },
    { label: 'string', quantity: '1' }
  ])('W10D4-AUTO-068: rejects $label quantity', async ({ quantity }) => {
    const catalogue = [{ ...validProduct, quantity }];

    await expect(prepareSeedOperations(catalogue)).rejects.toThrow(
      'quantity must be a non-negative safe integer'
    );
  });

  test('W10D4-AUTO-069: rejects discount greater than 100 by schema validation', async () => {
    const catalogue = [{ ...validProduct, discount: 101 }];

    await expect(prepareSeedOperations(catalogue)).rejects.toThrow(
      'Product validation failed: discount: discount must be between 0 and 100'
    );
  });

  test('W10D4-AUTO-070: rejects discount supplied as string by raw-data validation', async () => {
    const catalogue = [{ ...validProduct, discount: '15' }];

    await expect(prepareSeedOperations(catalogue)).rejects.toThrow(
      'Invalid discount for seed product p101'
    );
  });

  test('W10D4-AUTO-071: does not bulk write with invalid product later in the catalogue', async () => {
    const initSpy = vi.spyOn(Product, 'init').mockResolvedValue(Product);
    const bulkWriteSpy = vi.spyOn(Product, 'bulkWrite').mockResolvedValue({});

    const catalogue = [
      { ...validProduct },
      {
        id: 'p102',
        name: 'Keyboard',
        category: 'accessories',
        price: -30,
        quantity: 10
      }
    ];

    await expect(seedProducts(catalogue)).rejects.toThrow(
      'price must be a positive finite number'
    );

    expect(bulkWriteSpy).not.toHaveBeenCalled();
    expect(initSpy).not.toHaveBeenCalled();
  });

  test('W10D4-AUTO-072: waits for model initialisation before starting the bulk write', async () => {
    const { promise, resolve } = Promise.withResolvers();
    const initSpy = vi.spyOn(Product, 'init').mockReturnValue(promise);
    const bulkWriteSpy = vi.spyOn(Product, 'bulkWrite').mockResolvedValue({
      upsertedCount: 19,
      matchedCount: 0,
      modifiedCount: 0
    });

    const seeding = seedProducts(products);

    await new Promise(r => setImmediate(r));

    expect(initSpy).toHaveBeenCalledOnce();
    expect(bulkWriteSpy).not.toHaveBeenCalled();

    resolve(Product);
    await seeding;

    expect(bulkWriteSpy).toHaveBeenCalledOnce();
  });

  test('W10D4-AUTO-073: has successful initial seeding for correct inserted and existing counts', async () => {
    const initSpy = vi.spyOn(Product, 'init').mockResolvedValue(Product);
    const bulkWriteSpy = vi.spyOn(Product, 'bulkWrite').mockResolvedValue({
      upsertedCount: 19,
      matchedCount: 0,
      modifiedCount: 0
    });

    const result = await seedProducts(products);

    expect(result).toEqual({
      requested: 19,
      inserted: 19,
      existing: 0,
      modified: 0
    });

    expect(initSpy).toHaveBeenCalledOnce();
    expect(bulkWriteSpy).toHaveBeenCalledExactlyOnceWith(expect.any(Array), {
      ordered: true
    });
    expect(bulkWriteSpy.mock.calls[0][0]).toHaveLength(19);
  });

  test('W10D4-AUTO-074: reports 19 existing and zero inserted for a simulated repeat seeding', async () => {
    const initSpy = vi.spyOn(Product, 'init').mockResolvedValue(Product);
    const bulkWriteSpy = vi.spyOn(Product, 'bulkWrite').mockResolvedValue({
      upsertedCount: 0,
      matchedCount: 19,
      modifiedCount: 0
    });

    const result = await seedProducts(products);

    expect(result).toEqual({
      requested: 19,
      inserted: 0,
      existing: 19,
      modified: 0
    });

    expect(initSpy).toHaveBeenCalledOnce();
    expect(bulkWriteSpy).toHaveBeenCalledExactlyOnceWith(expect.any(Array), {
      ordered: true
    });
    expect(bulkWriteSpy.mock.calls[0][0]).toHaveLength(19);
  });

  test('W10D4-AUTO-075: original database error propagates to the caller for bulk write rejection', async () => {
    const databaseError = new Error('Bulk write failed');
    vi.spyOn(Product, 'init').mockResolvedValueOnce(Product);
    vi.spyOn(Product, 'bulkWrite').mockRejectedValueOnce(databaseError);

    await expect(seedProducts(products)).rejects.toBe(databaseError);
  });
});
