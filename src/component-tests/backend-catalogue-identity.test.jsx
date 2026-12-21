import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { loadBackendCatalogue } from '../api/loadBackendCatalogue';
import { fetchBackendProducts } from '../api/mystoreBackend';
import BackendCatalogueContent from '../BackendCatalogueContent';
import { CART_STORAGE_KEYS } from '../utils/storageKeys';

vi.mock('../api/mystoreBackend', () => ({
  fetchBackendProducts: vi.fn()
}));

const ERROR_MESSAGE = 'Invalid MyStore backend catalogue response';

const mockCatalogue = (data, count = data.length) =>
  fetchBackendProducts.mockResolvedValue({ data, count });

const expectRejected = () =>
  expect(loadBackendCatalogue()).rejects.toThrow(new Error(ERROR_MESSAGE));

const seedCart = (key, cart) => {
  const json = JSON.stringify(cart);
  localStorage.setItem(key, json);
  return json;
};

const queryCartSection = () =>
  screen.queryByRole('region', { name: 'Your Shopping Cart' });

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

describe('Backend Catalogue Identity', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('W10D4-AUTO-001: loader rejects two identical products with identical ids', async () => {
    mockCatalogue([gamingMouse, gamingMouse]);

    await expectRejected();
  });

  test('W10D4-AUTO-002: loader rejects two different products with identical ids', async () => {
    mockCatalogue([gamingMouse, { ...laptop, id: 'p101' }]);

    await expectRejected();
  });

  test('W10D4-AUTO-003: entire load rejects for 3 products where the third duplicates the first', async () => {
    mockCatalogue([gamingMouse, laptop, gamingMouse]);

    await expectRejected();
  });

  test('W10D4-AUTO-004: normalised array returned for products with unique ids', async () => {
    mockCatalogue([gamingMouse, laptop]);

    const result = await loadBackendCatalogue();

    expect(result).toEqual([
      {
        category: 'Accessories',
        discount: 0,
        id: 'p101',
        inStock: true,
        name: 'Gaming Mouse',
        onSale: false,
        price: 48,
        quantity: 2
      },
      {
        category: 'Laptops',
        discount: 15,
        id: 'p104',
        inStock: true,
        name: 'HP EliteBook 8 G1i Laptop',
        onSale: true,
        price: 1713.59,
        quantity: 5
      }
    ]);
  });

  test('W10D4-AUTO-005: duplicate IDs show an error and leave all saved carts unchanged', async () => {
    const savedBackendCart = seedCart(CART_STORAGE_KEYS.backend, [
      {
        id: 'p101',
        name: 'Gaming Mouse',
        price: 40,
        originalPrice: 40,
        quantity: 2
      }
    ]);

    const savedStaticCart = seedCart(CART_STORAGE_KEYS.static, [
      {
        id: 'p104',
        name: 'HP EliteBook 8 G1i Laptop',
        category: 'Laptops',
        price: 1499.99,
        quantity: 5,
        discount: 15
      }
    ]);

    const savedApiCart = seedCart(CART_STORAGE_KEYS.api, [
      {
        id: 'p102',
        name: 'Mouse Pad',
        price: 4.59,
        originalPrice: 4.59,
        quantity: 2
      }
    ]);

    mockCatalogue([gamingMouse, { ...laptop, id: 'p101' }]);

    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');

    render(<BackendCatalogueContent />);

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe(`Could not load products: ${ERROR_MESSAGE}`);

    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
    expect(queryCartSection()).not.toBeInTheDocument();

    expect(setItemSpy).not.toHaveBeenCalled();
    expect(localStorage.getItem(CART_STORAGE_KEYS.backend)).toBe(
      savedBackendCart
    );
    expect(localStorage.getItem(CART_STORAGE_KEYS.static)).toBe(
      savedStaticCart
    );
    expect(localStorage.getItem(CART_STORAGE_KEYS.api)).toBe(savedApiCart);
  });
});
