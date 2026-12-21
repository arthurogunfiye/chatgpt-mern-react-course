import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadBackendCatalogue } from '../api/loadBackendCatalogue';
import { fetchBackendProducts } from '../api/mystoreBackend';

// Replace the real API function, so no Express server is needed.
// normaliseBackendProduct is deliberately not mocked.
vi.mock('../api/mystoreBackend', () => ({
  fetchBackendProducts: vi.fn()
}));

const gamingMouse = {
  id: 'p101',
  name: 'Gaming Mouse',
  category: 'accessories',
  price: 48,
  quantity: 2
};

const laptop = {
  id: 'p104',
  name: 'HP EliteBook 8 G1i Laptop',
  category: 'Laptops',
  price: 1713.59,
  quantity: 5,
  discount: 15
};

describe('loadBackendCatalogue', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('W10D3-AUTO-008: unwraps the response and returns the normalised product', async () => {
    fetchBackendProducts.mockResolvedValue({ data: [gamingMouse], count: 1 });

    const result = await loadBackendCatalogue();

    expect(fetchBackendProducts).toHaveBeenCalledTimes(1);
    expect(result).toEqual([
      {
        id: 'p101',
        name: 'Gaming Mouse',
        category: 'Accessories',
        price: 48,
        quantity: 2,
        inStock: true,
        onSale: false,
        discount: 0
      }
    ]);
  });

  it('W10D3-AUTO-008: normalises every product and keeps the backend order', async () => {
    fetchBackendProducts.mockResolvedValue({
      data: [laptop, gamingMouse],
      count: 2
    });

    const result = await loadBackendCatalogue();

    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({ id: 'p104', onSale: true, discount: 15 });
    expect(result[1]).toMatchObject({ id: 'p101', onSale: false, discount: 0 });
  });

  it('W10D3-AUTO-009: returns an empty array for a valid empty catalogue', async () => {
    fetchBackendProducts.mockResolvedValue({ data: [], count: 0 });

    await expect(loadBackendCatalogue()).resolves.toEqual([]);
  });

  it.each([
    ['data is missing', { count: 1 }],
    ['data is an object', { data: gamingMouse, count: 1 }],
    ['data is null', { data: null, count: 1 }]
  ])(
    'W10D3-AUTO-010: rejects a malformed response when %s',
    async (_label, response) => {
      fetchBackendProducts.mockResolvedValue(response);

      await expect(loadBackendCatalogue()).rejects.toThrow(
        'Invalid MyStore backend catalogue response'
      );
    }
  );

  it('W10D3-AUTO-011: rejects when the fetch fails, rather than returning an empty array', async () => {
    fetchBackendProducts.mockRejectedValue(
      new Error('Failed to fetch products: 503')
    );

    await expect(loadBackendCatalogue()).rejects.toThrow(
      'Failed to fetch products: 503'
    );
  });

  it('rejects a product with a missing price', async () => {
    const mouseWithoutPrice = { ...gamingMouse };
    delete mouseWithoutPrice.price;
    fetchBackendProducts.mockResolvedValue({
      data: [mouseWithoutPrice],
      count: 1
    });

    await expect(loadBackendCatalogue()).rejects.toThrow(
      'Invalid MyStore backend catalogue response'
    );
  });
});
