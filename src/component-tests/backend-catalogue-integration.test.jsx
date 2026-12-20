import { StrictMode } from 'react';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import BackendCatalogueContent from '../BackendCatalogueContent';
import { loadBackendCatalogue } from '../api/loadBackendCatalogue';
import { CART_STORAGE_KEYS } from '../utils/storageKeys';

// Only the request is mocked. CartProvider, the reducer, reconciliation and
// every UI component are real.
vi.mock('../api/loadBackendCatalogue', () => ({
  loadBackendCatalogue: vi.fn()
}));

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const BACKEND_KEY = CART_STORAGE_KEYS.backend;

// loadBackendCatalogue() resolves to products that are already normalised.
const backendProducts = [
  {
    id: 501,
    name: 'Backend Mouse',
    price: 60,
    category: 'Electronics',
    quantity: 3,
    inStock: true,
    onSale: true,
    discount: 25
  },
  {
    id: 502,
    name: 'Backend Notebook',
    price: 12.5,
    category: 'Stationery',
    quantity: 10,
    inStock: true,
    onSale: false,
    discount: 0
  }
];

// Deliberately out of date: the old name and price, more than is in stock, and
// a discontinued product. Any unwanted reconciliation would change this data.
const staleBackendCart = [
  { id: 501, name: 'Old Mouse', price: 1, originalPrice: 1, quantity: 5 },
  { id: 999, name: 'Discontinued', price: 5, originalPrice: 5, quantity: 1 }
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

// A promise that settles only when the test says so.
const createDeferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const findProductCard = async name =>
  (await screen.findByRole('heading', { level: 3, name })).closest('article');

const getCartSection = () =>
  screen.getByRole('region', { name: 'Your Shopping Cart' });

const expectNoCartSection = () =>
  expect(
    screen.queryByRole('region', { name: 'Your Shopping Cart' })
  ).not.toBeInTheDocument();

// The cart count is rendered twice (desktop + mobile nav).
const expectCartCount = n => {
  const counts = screen.getAllByRole('status');
  expect(counts).toHaveLength(2);
  counts.forEach(el => expect(el).toHaveTextContent(`Cart: ${n}`));
};

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
});

afterEach(() => {
  // Restores the Storage.prototype.setItem spies.
  vi.restoreAllMocks();
});

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('Backend catalogue integration', () => {
  test('W10D3-INT-001: successful loading displays products in GBP', async () => {
    loadBackendCatalogue.mockResolvedValue(backendProducts);

    render(<BackendCatalogueContent />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading products...');

    const mouse = await findProductCard('Backend Mouse');
    const notebook = await findProductCard('Backend Notebook');

    expect(screen.queryByText('Loading products...')).not.toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(2);
    expect(mouse).toHaveTextContent('Original Price: £60.00');
    expect(mouse).toHaveTextContent('Sale Price: £45.00');
    expect(notebook).toHaveTextContent('Price: £12.50');
    expect(screen.getByLabelText('Minimum price (GBP)')).toBeInTheDocument();
    expect(getCartSection()).toHaveTextContent('£0.00');
    expect(loadBackendCatalogue).toHaveBeenCalledTimes(1);
  });

  test('W10D3-INT-002: rejected request shows error and Retry, saved cart unchanged', async () => {
    const seeded = seedCart(BACKEND_KEY, staleBackendCart);
    // Spy only after seeding, so the seed write isn't counted.
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    loadBackendCatalogue.mockRejectedValue(new Error('Failed to fetch'));

    render(<BackendCatalogueContent />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load products: Failed to fetch'
    );
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
    expect(screen.queryByText('Loading products...')).not.toBeInTheDocument();
    expectNoCartSection();

    expect(localStorage.getItem(BACKEND_KEY)).toBe(seeded);
    expect(setItemSpy).not.toHaveBeenCalled();
  });

  test('W10D3-INT-003: retry after failure renders products and the reconciled cart', async () => {
    seedCart(BACKEND_KEY, staleBackendCart);
    loadBackendCatalogue
      .mockRejectedValueOnce(new Error('Failed to fetch'))
      .mockResolvedValueOnce(backendProducts);

    render(<BackendCatalogueContent />);
    await screen.findByRole('alert');

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    // The error gives way to the loading message while the retry is pending.
    expect(screen.getByRole('status')).toHaveTextContent('Loading products...');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    const mouse = await findProductCard('Backend Mouse');
    await findProductCard('Backend Notebook');

    expect(loadBackendCatalogue).toHaveBeenCalledTimes(2);
    expect(
      screen.queryByRole('button', { name: 'Retry' })
    ).not.toBeInTheDocument();

    // Quantity is clamped from 5 to the stock of 3, the name and price come
    // from the catalogue, and the discontinued product is dropped.
    const cart = getCartSection();
    const lines = within(cart).getAllByRole('listitem');
    expect(lines).toHaveLength(1);
    expect(within(lines[0]).getByText('Backend Mouse')).toBeInTheDocument();
    expect(lines[0].querySelector('.item-quantity')).toHaveTextContent('3');
    expect(lines[0].querySelector('.item-price')).toHaveTextContent('£45.00');
    expect(cart.querySelector('#cart-total')).toHaveTextContent('£135.00');
    expectCartCount(3);

    // All the stock is in the cart, so no more can be added.
    expect(
      within(mouse).getByRole('button', { name: 'Unavailable' })
    ).toBeDisabled();

    await waitFor(() =>
      expect(readCart(BACKEND_KEY)).toEqual([
        {
          id: 501,
          name: 'Backend Mouse',
          price: 45,
          originalPrice: 60,
          quantity: 3
        }
      ])
    );
  });

  test('W10D3-INT-004: empty catalogue shows a message, saved cart unchanged', async () => {
    const seeded = seedCart(BACKEND_KEY, staleBackendCart);
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    loadBackendCatalogue.mockResolvedValue([]);

    render(<BackendCatalogueContent />);

    expect(
      await screen.findByText('No products available.')
    ).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expectNoCartSection();

    expect(localStorage.getItem(BACKEND_KEY)).toBe(seeded);
    expect(setItemSpy).not.toHaveBeenCalled();
  });

  test('W10D3-INT-005: backend cart changes leave the static and DummyJSON carts unchanged', async () => {
    // All three carts share id 501, which the backend catalogue stocks, so only
    // the storage key keeps them apart. The quantities identify each cart.
    const staticSeeded = seedCart(CART_STORAGE_KEYS.static, [
      { id: 501, name: 'STATIC CART ITEM', price: 11, quantity: 3 }
    ]);
    const apiSeeded = seedCart(CART_STORAGE_KEYS.api, [
      { id: 501, name: 'DUMMYJSON CART ITEM', price: 22, quantity: 2 }
    ]);
    seedCart(BACKEND_KEY, [
      { id: 501, name: 'BACKEND CART ITEM', price: 33, quantity: 1 }
    ]);
    const expectOtherCartsUnchanged = () => {
      expect(localStorage.getItem(CART_STORAGE_KEYS.static)).toBe(staticSeeded);
      expect(localStorage.getItem(CART_STORAGE_KEYS.api)).toBe(apiSeeded);
    };
    loadBackendCatalogue.mockResolvedValue(backendProducts);

    render(<BackendCatalogueContent />);
    const notebook = await findProductCard('Backend Notebook');

    // A quantity of 1 shows that the backend cart was the one loaded.
    expectCartCount(1);
    expectOtherCartsUnchanged();

    fireEvent.click(
      within(notebook).getByRole('button', { name: 'Add To Cart' })
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Increase quantity of Backend Mouse' })
    );

    expectCartCount(3);
    await waitFor(() =>
      expect(readCart(BACKEND_KEY)).toEqual([
        expect.objectContaining({ id: 501, quantity: 2 }),
        expect.objectContaining({ id: 502, quantity: 1 })
      ])
    );
    expectOtherCartsUnchanged();

    // Resetting must empty the backend cart only.
    fireEvent.click(
      within(getCartSection()).getByRole('button', { name: 'Reset Cart' })
    );

    await waitFor(() => expect(readCart(BACKEND_KEY)).toEqual([]));
    expectOtherCartsUnchanged();
  });

  test('W10D3-INT-006: a result arriving after unmount does not restore the obsolete view', async () => {
    const seeded = seedCart(BACKEND_KEY, staleBackendCart);
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    const request = createDeferred();
    loadBackendCatalogue.mockReturnValue(request.promise);

    const { rerender } = render(<BackendCatalogueContent />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading products...');

    // Navigate away: React unmounts the catalogue and shows another view.
    rerender(<p>Another page</p>);
    expect(screen.queryByText('Loading products...')).not.toBeInTheDocument();

    // act() flushes the component's await continuation and any state updates.
    await act(async () => {
      request.resolve(backendProducts);
    });

    expect(screen.getByText('Another page')).toBeInTheDocument();
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    expectNoCartSection();
    expect(localStorage.getItem(BACKEND_KEY)).toBe(seeded);
    expect(setItemSpy).not.toHaveBeenCalled();
  });

  // React silently discards state updates on an unmounted component, so the
  // test above passes even without the effect's `ignore` flag. StrictMode runs
  // the effect, its cleanup, then the effect again on a component that stays
  // mounted, so here only `ignore` can stop the first request's late result.
  test('W10D3-INT-006 (supplementary): a late result from a cleaned-up effect is ignored', async () => {
    const obsoleteRequest = createDeferred();
    const currentRequest = createDeferred();
    loadBackendCatalogue
      .mockReturnValueOnce(obsoleteRequest.promise)
      .mockReturnValueOnce(currentRequest.promise);

    render(
      <StrictMode>
        <BackendCatalogueContent />
      </StrictMode>
    );
    expect(loadBackendCatalogue).toHaveBeenCalledTimes(2);

    await act(async () => {
      currentRequest.resolve([backendProducts[0]]);
    });
    await findProductCard('Backend Mouse');

    await act(async () => {
      obsoleteRequest.resolve([backendProducts[1]]);
    });

    expect(
      screen.getByRole('heading', { level: 3, name: 'Backend Mouse' })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { level: 3, name: 'Backend Notebook' })
    ).not.toBeInTheDocument();
  });

  // The `catch` block needs its own `ignore` check: without it, a late failure
  // would replace a working catalogue with the error message.
  test('W10D3-INT-006 (supplementary): a late failure from a cleaned-up effect is ignored', async () => {
    const obsoleteRequest = createDeferred();
    const currentRequest = createDeferred();
    loadBackendCatalogue
      .mockReturnValueOnce(obsoleteRequest.promise)
      .mockReturnValueOnce(currentRequest.promise);

    render(
      <StrictMode>
        <BackendCatalogueContent />
      </StrictMode>
    );
    expect(loadBackendCatalogue).toHaveBeenCalledTimes(2);

    await act(async () => {
      currentRequest.resolve(backendProducts);
    });
    await findProductCard('Backend Mouse');

    await act(async () => {
      obsoleteRequest.reject(new Error('Failed to fetch'));
    });

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Retry' })
    ).not.toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(2);
    expect(getCartSection()).toBeInTheDocument();
  });
});
