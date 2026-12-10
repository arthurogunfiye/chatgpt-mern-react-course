import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within
} from '@testing-library/react';

import ApiCatalogueContent from '../ApiCatalogueContent';
import App from '../App';
import { fetchProducts } from '../api/products';
import { CART_STORAGE_KEYS } from '../utils/storageKeys';

vi.mock('../api/products', () => ({
  fetchProducts: vi.fn()
}));

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const STORAGE_KEY = CART_STORAGE_KEYS.api; // 'mystore-api-cart'

const savedCart = [
  {
    id: 9001,
    name: 'Gaming Mouse',
    quantity: 4,
    price: 45,
    originalPrice: 60
  },
  {
    id: 9002,
    name: 'Keyboard',
    quantity: 2,
    price: 30,
    originalPrice: 30
  }
];

// Updated API catalogue:
// Mouse stock reduced from 5 to 2.
// Mouse discount reduced from 25% to 20%.
// Keyboard is discontinued and is absent.
const updatedApiProducts = [
  {
    id: 9001,
    title: 'Gaming Mouse',
    price: 60,
    category: 'electronics',
    stock: 2,
    discountPercentage: 20
  }
];

const expectedReconciledCart = [
  {
    id: 9001,
    name: 'Gaming Mouse',
    quantity: 2,
    price: 48,
    originalPrice: 60
  }
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const seedCart = (key, cart) => {
  const json = JSON.stringify(cart);
  localStorage.setItem(key, json);
  return json;
};

const readCart = key => JSON.parse(localStorage.getItem(key));

// <section aria-labelledby='cart-heading'> is exposed as a named region.
const findCartSection = () =>
  screen.findByRole('region', { name: 'Your Shopping Cart' });

// The cart count is rendered twice (desktop + mobile nav).
const expectCartCount = n =>
  screen
    .getAllByRole('status')
    .forEach(el => expect(el).toHaveTextContent(`Cart: ${n}`));

// Asserts one cart line's quantity, unit price and subtotal.
const expectCartLine = (cartSection, name, { quantity, price, subtotal }) => {
  const line = within(cartSection).getByText(name).closest('li');
  expect(line.querySelector('.item-quantity')).toHaveTextContent(
    String(quantity)
  );
  expect(line.querySelector('.item-price')).toHaveTextContent(price);
  expect(line.querySelector('.item-subtotal')).toHaveTextContent(subtotal);
  return line;
};

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.removeItem(CART_STORAGE_KEYS.static);
  localStorage.removeItem(CART_STORAGE_KEYS.api);
});

afterEach(() => {
  // Restores any vi.spyOn() spies (e.g. on Storage.prototype.setItem).
  vi.restoreAllMocks();
});

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('API cart recovery and reconciliation', () => {
  test('D2-TC-001: failure preserves saved cart', async () => {
    const seeded = seedCart(STORAGE_KEY, savedCart);
    // Spy only after seeding, so the seed write isn't counted.
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    fetchProducts.mockRejectedValue(new Error('HTTP error: 503'));

    const { unmount } = render(<ApiCatalogueContent />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load products: HTTP error: 503'
    );
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
    expect(
      screen.queryByRole('region', { name: 'Your Shopping Cart' })
    ).not.toBeInTheDocument();
    expect(localStorage.getItem(STORAGE_KEY)).toBe(seeded);

    // A retry that fails again must still leave the cart untouched.
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(fetchProducts).toHaveBeenCalledTimes(2));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'HTTP error: 503'
    );
    expect(localStorage.getItem(STORAGE_KEY)).toBe(seeded);

    // Simulate a page reload while the API is still down.
    unmount();
    render(<ApiCatalogueContent />);
    await screen.findByRole('alert');
    expect(localStorage.getItem(STORAGE_KEY)).toBe(seeded);

    expect(setItemSpy).not.toHaveBeenCalledWith(STORAGE_KEY, expect.anything());
  });

  test('D2-TC-002: retry restores updated cart', async () => {
    seedCart(STORAGE_KEY, savedCart);
    fetchProducts
      .mockRejectedValueOnce(new Error('HTTP error: 503'))
      .mockResolvedValueOnce(updatedApiProducts);

    render(<ApiCatalogueContent />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'HTTP error: 503'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    const cart = await findCartSection();

    expect(fetchProducts).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Retry' })
    ).not.toBeInTheDocument();

    expect(within(cart).getAllByRole('listitem')).toHaveLength(1);
    expectCartLine(cart, 'Gaming Mouse', {
      quantity: 2,
      price: '$48.00',
      subtotal: '$96.00'
    });
    expect(cart.querySelector('#cart-total')).toHaveTextContent('$96.00');
    expectCartCount(2);

    // Cart holds all available stock, so Increase must be disabled.
    expect(
      within(cart).getByRole('button', {
        name: 'Increase quantity of Gaming Mouse'
      })
    ).toBeDisabled();

    await waitFor(() =>
      expect(readCart(STORAGE_KEY)).toEqual(expectedReconciledCart)
    );
  });

  test('D2-TC-003: tampered saved data is corrected', async () => {
    seedCart(STORAGE_KEY, [{ ...savedCart[0], price: 0.01, quantity: 99 }]);
    fetchProducts.mockResolvedValue(updatedApiProducts);

    render(<ApiCatalogueContent />);
    const cart = await findCartSection();

    const line = expectCartLine(cart, 'Gaming Mouse', {
      quantity: 2,
      price: '$48.00',
      subtotal: '$96.00'
    });
    expect(line).not.toHaveTextContent('$0.01');
    expect(cart.querySelector('#cart-total')).toHaveTextContent('$96.00');
    expectCartCount(2);
    expect(
      within(cart).getByRole('button', {
        name: 'Increase quantity of Gaming Mouse'
      })
    ).toBeDisabled();

    await waitFor(() =>
      expect(readCart(STORAGE_KEY)).toEqual(expectedReconciledCart)
    );
  });

  test('D2-TC-004: discontinued item is removed', async () => {
    seedCart(STORAGE_KEY, savedCart);
    fetchProducts.mockResolvedValue(updatedApiProducts);

    render(<ApiCatalogueContent />);
    const cart = await findCartSection();

    expect(within(cart).getAllByRole('listitem')).toHaveLength(1);
    expect(within(cart).queryByText('Keyboard')).not.toBeInTheDocument();
    expect(
      within(cart).queryByRole('button', { name: 'Remove Keyboard' })
    ).not.toBeInTheDocument();

    // The valid item survives the removal.
    expectCartLine(cart, 'Gaming Mouse', {
      quantity: 2,
      price: '$48.00',
      subtotal: '$96.00'
    });

    await waitFor(() =>
      expect(readCart(STORAGE_KEY)).toEqual(expectedReconciledCart)
    );
    expect(readCart(STORAGE_KEY).some(item => item.id === 9002)).toBe(false);
  });

  test('D2-TC-005: storage keys remain isolated', async () => {
    const staticCart = [
      {
        id: 103,
        name: 'Toshiba Keyboard',
        price: 39,
        originalPrice: 39,
        quantity: 1
      }
    ];
    const staticSeeded = seedCart(CART_STORAGE_KEYS.static, staticCart);
    seedCart(STORAGE_KEY, savedCart);
    fetchProducts
      .mockRejectedValueOnce(new Error('HTTP error: 503'))
      .mockResolvedValueOnce(updatedApiProducts);

    // Part 1: API reconciliation must not touch the static cart.
    const { unmount } = render(<ApiCatalogueContent />);
    await screen.findByRole('alert');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    const apiCart = await findCartSection();

    expect(
      within(apiCart).queryByText('Toshiba Keyboard')
    ).not.toBeInTheDocument();
    await waitFor(() =>
      expect(readCart(STORAGE_KEY)).toEqual(expectedReconciledCart)
    );
    expect(localStorage.getItem(CART_STORAGE_KEYS.static)).toBe(staticSeeded);

    const apiSaved = localStorage.getItem(STORAGE_KEY);
    unmount();

    // Part 2: static cart updates must not touch the API cart.
    render(<App />);
    const staticCartSection = await findCartSection();
    expect(
      within(staticCartSection).queryByText('Gaming Mouse')
    ).not.toBeInTheDocument();

    fireEvent.click(
      within(staticCartSection).getByRole('button', {
        name: 'Increase quantity of Toshiba Keyboard'
      })
    );

    await waitFor(() =>
      expect(readCart(CART_STORAGE_KEYS.static)).toEqual([
        expect.objectContaining({ id: 103, quantity: 2 })
      ])
    );
    expect(localStorage.getItem(STORAGE_KEY)).toBe(apiSaved);
  });

  test('Bonus: empty catalogue shows a message and leaves the saved cart untouched', async () => {
    const seeded = seedCart(STORAGE_KEY, savedCart);
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    fetchProducts.mockResolvedValue([]);

    render(<ApiCatalogueContent />);

    expect(
      await screen.findByText('No products available.')
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('region', { name: 'Your Shopping Cart' })
    ).not.toBeInTheDocument();
    expect(localStorage.getItem(STORAGE_KEY)).toBe(seeded);
    expect(setItemSpy).not.toHaveBeenCalledWith(STORAGE_KEY, expect.anything());
  });
});
