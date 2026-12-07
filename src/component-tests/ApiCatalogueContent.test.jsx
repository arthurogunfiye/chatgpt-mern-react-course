import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import ApiCatalogueContent from '../ApiCatalogueContent';
import { fetchProducts } from '../api/products';
import { CART_STORAGE_KEYS } from '../utils/storageKeys';

// Replace the real network call with a mock we control per test.
vi.mock('../api/products', () => ({
  fetchProducts: vi.fn()
}));

const API_KEY = CART_STORAGE_KEYS.api;
const STATIC_KEY = CART_STORAGE_KEYS.static;

// Raw products in the shape dummyjson returns (before normaliseApiProduct).
const apiProducts = [
  {
    id: 1,
    title: 'Essence Mascara',
    price: 10,
    category: 'beauty',
    stock: 3,
    discountPercentage: 0
  },
  {
    id: 2,
    title: 'Calvin Klein Perfume',
    price: 50,
    category: 'fragrances',
    stock: 10,
    discountPercentage: 0
  }
];

const readCart = key => JSON.parse(localStorage.getItem(key));

const expectCart = n =>
  screen
    .getAllByRole('status')
    .forEach(c => expect(c).toHaveTextContent(`Cart: ${n}`));

const addToCart = name =>
  fireEvent.click(
    within(
      screen.getByRole('heading', { level: 3, name }).closest('article')
    ).getByRole('button', { name: 'Add To Cart' })
  );

// Products appear only after the mocked fetch resolves, so wait for one.
const waitForCatalogue = () =>
  screen.findByRole('heading', { level: 3, name: 'Essence Mascara' });

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.removeItem(API_KEY);
  localStorage.removeItem(STATIC_KEY);
});

describe('ApiCatalogueContent — loading states', () => {
  test('shows a loading message, then the API products', async () => {
    fetchProducts.mockResolvedValue(apiProducts);

    render(<ApiCatalogueContent />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading products...');

    await waitForCatalogue();
    expect(
      screen.getByRole('heading', { level: 3, name: 'Calvin Klein Perfume' })
    ).toBeInTheDocument();
    expect(screen.queryByText('Loading products...')).not.toBeInTheDocument();
  });

  test('shows the error with a Retry button that refetches', async () => {
    fetchProducts
      .mockRejectedValueOnce(new Error('HTTP error: 500'))
      .mockResolvedValueOnce(apiProducts);

    render(<ApiCatalogueContent />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load products: HTTP error: 500'
    );

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    await waitForCatalogue();
    expect(fetchProducts).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  test('shows "No products available." for an empty response', async () => {
    fetchProducts.mockResolvedValue([]);

    render(<ApiCatalogueContent />);

    expect(
      await screen.findByText('No products available.')
    ).toBeInTheDocument();
  });
});

describe('ApiCatalogueContent — cart storage', () => {
  test('restores a saved API cart once products have loaded', async () => {
    // Stale name and price: reconciliation should replace them with API values.
    localStorage.setItem(
      API_KEY,
      JSON.stringify([
        { id: 2, name: 'Old Perfume Name', price: 1, quantity: 2 }
      ])
    );
    fetchProducts.mockResolvedValue(apiProducts);

    render(<ApiCatalogueContent />);
    await waitForCatalogue();

    expectCart(2);
    expect(readCart(API_KEY)).toEqual([
      expect.objectContaining({
        id: 2,
        name: 'Calvin Klein Perfume',
        price: 50,
        quantity: 2
      })
    ]);
  });

  test('adding an item writes to the API key and leaves the static cart alone', async () => {
    const staticCart = JSON.stringify([{ id: 104, quantity: 1 }]);
    localStorage.setItem(STATIC_KEY, staticCart);
    fetchProducts.mockResolvedValue(apiProducts);

    render(<ApiCatalogueContent />);
    await waitForCatalogue();

    addToCart('Essence Mascara');

    expectCart(1);
    expect(readCart(API_KEY)).toEqual([
      expect.objectContaining({ id: 1, quantity: 1 })
    ]);
    expect(localStorage.getItem(STATIC_KEY)).toBe(staticCart);
  });

  test('does not load items saved by the static app', async () => {
    // id 1 exists in the API catalogue, so only the storage key keeps it out.
    localStorage.setItem(STATIC_KEY, JSON.stringify([{ id: 1, quantity: 2 }]));
    fetchProducts.mockResolvedValue(apiProducts);

    render(<ApiCatalogueContent />);
    await waitForCatalogue();

    expectCart(0);
  });

  test('drops saved items that are no longer in the API catalogue', async () => {
    localStorage.setItem(
      API_KEY,
      JSON.stringify([
        { id: 1, quantity: 1 },
        { id: 999, quantity: 4 } // discontinued product
      ])
    );
    fetchProducts.mockResolvedValue(apiProducts);

    render(<ApiCatalogueContent />);
    await waitForCatalogue();

    expectCart(1);
    expect(readCart(API_KEY)).toEqual([
      expect.objectContaining({ id: 1, quantity: 1 })
    ]);
  });

  test('an empty API response does not erase the saved cart', async () => {
    const savedCart = JSON.stringify([{ id: 1, quantity: 2 }]);
    localStorage.setItem(API_KEY, savedCart);
    fetchProducts.mockResolvedValue([]);

    render(<ApiCatalogueContent />);
    await screen.findByText('No products available.');

    expect(localStorage.getItem(API_KEY)).toBe(savedCart);
  });

  test('a failed fetch does not erase the saved cart', async () => {
    const savedCart = JSON.stringify([{ id: 1, quantity: 2 }]);
    localStorage.setItem(API_KEY, savedCart);
    fetchProducts.mockRejectedValue(new Error('HTTP error: 503'));

    render(<ApiCatalogueContent />);
    await screen.findByRole('alert');

    expect(localStorage.getItem(API_KEY)).toBe(savedCart);
  });
});
