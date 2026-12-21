import {
  fireEvent,
  render,
  screen,
  waitFor,
  within
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import BackendCatalogueContent from '../BackendCatalogueContent';
import { CART_STORAGE_KEYS } from '../utils/storageKeys';
import { loadBackendCatalogue } from '../api/loadBackendCatalogue';
import { fetchBackendProducts } from '../api/mystoreBackend';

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

const readCart = key => JSON.parse(localStorage.getItem(key));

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

describe('Backend catalogue contract integrity', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('B-TC-011: missing price is rejected', async () => {
    const gamingMouseWithoutPrice = { ...gamingMouse };
    delete gamingMouseWithoutPrice.price;

    mockCatalogue([gamingMouseWithoutPrice]);

    await expectRejected();
  });

  const invalidFields = [
    { field: 'id', value: '' },
    { field: 'id', value: 101 },
    { field: 'category', value: '   ' },
    { field: 'price', value: -1 },
    { field: 'price', value: '29.99' },
    { field: 'quantity', value: -1 },
    { field: 'quantity', value: 1.5 },
    { field: 'name', value: '      ' }
  ];

  test.each(invalidFields)(
    'B-TC-012: rejects an invalid $field ($value)',
    async ({ field, value }) => {
      const invalidLaptop = { ...laptop, [field]: value };
      mockCatalogue([invalidLaptop]);
      await expectRejected();
    }
  );

  test.each(invalidFields)(
    'B-TC-012: rejects a whole catalogue when one product has an invalid $field ($value)',
    async ({ field, value }) => {
      const invalidLaptop = { ...laptop, [field]: value };
      mockCatalogue([gamingMouse, invalidLaptop]);
      await expectRejected();
    }
  );

  test('B-TC-013a: inconsistent catalogue count is rejected', async () => {
    mockCatalogue([], 19);
    await expectRejected();
  });

  test('B-TC-013b: a genuinely empty catalogue still resolves', async () => {
    mockCatalogue([]);
    await expect(loadBackendCatalogue()).resolves.toEqual([]);
  });

  test('B-TC-014: valid products remain compatible', async () => {
    mockCatalogue([gamingMouse, laptop]);
    const result = await loadBackendCatalogue();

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
      },
      {
        id: 'p104',
        name: 'HP EliteBook 8 G1i Laptop',
        category: 'Laptops',
        price: 1713.59,
        quantity: 5,
        inStock: true,
        onSale: true,
        discount: 15
      }
    ]);
  });

  test('B-TC-015: an invalid response does not erase a saved cart', async () => {
    // Arrange: one shopper's three carts.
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
      { id: 'p101', name: 'STATIC CART ITEM', price: 11, quantity: 3 }
    ]);
    const savedApiCart = seedCart(CART_STORAGE_KEYS.api, [
      { id: 'p101', name: 'DUMMYJSON CART ITEM', price: 22, quantity: 4 }
    ]);

    // Corrupt on the first request, then valid on Retry.
    const mouseWithoutPrice = { ...gamingMouse };
    delete mouseWithoutPrice.price;
    const updatedMouse = { ...gamingMouse, price: 55, quantity: 1 };

    fetchBackendProducts
      .mockResolvedValueOnce({ data: [mouseWithoutPrice], count: 1 })
      .mockResolvedValueOnce({ data: [updatedMouse], count: 1 });

    // Spy only after seeding, so the seed writes aren't counted.
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');

    // Act: open the catalogue page.
    render(<BackendCatalogueContent />);

    // Assert: an error, a Retry button, and no cart.
    expect(await screen.findByRole('alert')).toHaveTextContent(
      `Could not load products: ${ERROR_MESSAGE}`
    );
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
    expect(queryCartSection()).not.toBeInTheDocument();

    // Assert: nothing was written, and all three carts are identical.
    expect(setItemSpy).not.toHaveBeenCalled();
    expect(localStorage.getItem(CART_STORAGE_KEYS.backend)).toBe(
      savedBackendCart
    );
    expect(localStorage.getItem(CART_STORAGE_KEYS.static)).toBe(
      savedStaticCart
    );
    expect(localStorage.getItem(CART_STORAGE_KEYS.api)).toBe(savedApiCart);

    // Act: the shopper clicks Retry.
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    // Assert: the valid catalogue mounts the cart.
    const cart = await screen.findByRole('region', {
      name: 'Your Shopping Cart'
    });
    const lines = within(cart).getAllByRole('listitem');

    expect(lines).toHaveLength(1);
    expect(lines[0].querySelector('.item-quantity')).toHaveTextContent('1');
    expect(lines[0].querySelector('.item-price')).toHaveTextContent('£55.00');
    expect(fetchBackendProducts).toHaveBeenCalledTimes(2);

    // Assert: the corrected backend cart is saved...
    await waitFor(() =>
      expect(readCart(CART_STORAGE_KEYS.backend)).toEqual([
        {
          id: 'p101',
          name: 'Gaming Mouse',
          price: 55,
          originalPrice: 55,
          quantity: 1
        }
      ])
    );

    // ...and the other two carts are untouched.
    expect(localStorage.getItem(CART_STORAGE_KEYS.static)).toBe(
      savedStaticCart
    );
    expect(localStorage.getItem(CART_STORAGE_KEYS.api)).toBe(savedApiCart);
  });

  test('B-TC-016: a null product is rejected', async () => {
    mockCatalogue([gamingMouse, null]);

    await expectRejected();
  });

  test('B-TC-017: quantity 0 is accepted', async () => {
    mockCatalogue([{ ...gamingMouse, quantity: 0 }]);

    const [product] = await loadBackendCatalogue();

    expect(product).toMatchObject({
      quantity: 0,
      inStock: false
    });
  });

  const invalidCounts = [
    { label: 'missing', response: { data: [gamingMouse] } },
    {
      label: 'a string',
      response: {
        data: [gamingMouse],
        count: '1'
      }
    }
  ];

  test.each(invalidCounts)(
    'B-TC-018: rejects when count is $label',
    async ({ response }) => {
      fetchBackendProducts.mockResolvedValue(response);

      await expectRejected();
    }
  );

  test('B-TC-019: missing category is rejected', async () => {
    const gamingMouseWithoutCategory = { ...gamingMouse };
    delete gamingMouseWithoutCategory.category;

    mockCatalogue([gamingMouseWithoutCategory]);

    await expectRejected();
  });
});
