import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { CART_STORAGE_KEYS } from '../utils/storageKeys';

beforeEach(() => {
  localStorage.removeItem(CART_STORAGE_KEYS.static);
  vi.useFakeTimers();
});

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
});

// ---------- helpers (same conventions as filters.test.jsx) ----------
const cards = () => document.querySelectorAll('article.product-card');
const cardTitles = () =>
  [...cards()].map(
    card => within(card).getByRole('heading', { level: 3 }).textContent
  );

const searchBox = () => screen.getByLabelText('Search Products');
const search = term =>
  fireEvent.change(searchBox(), { target: { value: term } });

const pickCategory = value =>
  fireEvent.change(screen.getByLabelText('Category'), { target: { value } });
const toggle = label => fireEvent.click(screen.getByLabelText(label));
const clearFilters = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Clear Filters' }));

// Advance the fake clock and let React process the resulting state updates
const advance = ms => act(() => vi.advanceTimersByTime(ms));

// ---------- cart helpers (same conventions as cart-requirements.test.jsx) ----------
// Product cards use <h3> titles; cart entries use spans, so these only match the catalogue.
const cardFor = name =>
  screen.getByRole('heading', { level: 3, name }).closest('article');
const isInCatalogue = name =>
  screen.queryByRole('heading', { level: 3, name }) !== null;
const addToCart = (name, times = 1) => {
  for (let i = 0; i < times; i++) {
    fireEvent.click(
      within(cardFor(name)).getByRole('button', { name: 'Add To Cart' })
    );
  }
};

const cartRegion = () =>
  screen.getByRole('region', { name: 'Your Shopping Cart' });
const cartEntries = () =>
  within(cartRegion())
    .queryAllByRole('listitem')
    .map(li => ({
      name: li.querySelector('.cart-item-name').textContent,
      quantity: Number(li.querySelector('.item-quantity').textContent),
      subtotal: li.querySelector('.item-subtotal').textContent
    }));

// Everything a customer can see about the cart, plus what is persisted
const cartSnapshot = () => ({
  entries: cartEntries(),
  total: document.querySelector('#cart-total')?.textContent ?? null,
  counts: screen.getAllByRole('status').map(counter => counter.textContent),
  saved: localStorage.getItem(CART_STORAGE_KEYS.static)
});

const SAMSUNG_PRODUCTS = [
  'Samsung Monitor',
  'Samsung Galaxy S26 Ultra',
  'Samsung Galaxy Tab S12 Ultra'
];

const MONITOR = 'Samsung Monitor'; // £129.00, 10% off → £116.10
const KEYBOARD = 'Toshiba Keyboard'; // £39.00, not on sale

describe('D2: Debounced Search Integration', () => {
  it('updates input immediately but delays filtering by 300ms', () => {
    // TODO 1: Render the complete App.
    render(<App />);

    // TODO 2: All 16 product cards are initially visible.
    expect(cards()).toHaveLength(16);

    // TODO 3: Change Search Products to 'Samsung' (single change, t = 0).
    search('Samsung');

    // TODO 4: The input reflects the new value immediately.
    expect(searchBox()).toHaveValue('Samsung');
    expect(screen.getByText('Searching for: Samsung')).toBeInTheDocument();

    // TODO 5: The catalogue has not been filtered yet.
    expect(cards()).toHaveLength(16);

    // TODO 6: Advance to 1ms before the debounce boundary.
    advance(299);

    // TODO 7: Still unfiltered at t = 299ms.
    expect(cards()).toHaveLength(16);
    expect(screen.getByText('Showing 16 of 16 products')).toBeInTheDocument();

    // TODO 8: Advance the final 1ms to reach the boundary (t = 300ms).
    advance(1);

    // TODO 9: Exactly the three Samsung products, by count and by name.
    expect(cards()).toHaveLength(3);
    expect(cardTitles()).toEqual(SAMSUNG_PRODUCTS);
    expect(screen.getByText('Showing 3 of 16 products')).toBeInTheDocument();

    // The input value is unaffected by the debounce completing.
    expect(searchBox()).toHaveValue('Samsung');
  });

  it('preserves the cart during search and filtering', () => {
    // TODO 1: Render App.
    const { unmount } = render(<App />);

    // TODO 2: Add Samsung Monitor twice and Toshiba Keyboard once.
    addToCart(MONITOR, 2);
    addToCart(KEYBOARD, 1);

    // TODO 3: Assert the baseline against the specified values (not just "whatever it is").
    expect(cartEntries()).toEqual([
      { name: MONITOR, quantity: 2, subtotal: '£232.20' },
      { name: KEYBOARD, quantity: 1, subtotal: '£39.00' }
    ]);
    expect(screen.getByText('£271.20')).toHaveAttribute('id', 'cart-total');
    const counters = screen.getAllByRole('status');
    expect(counters).toHaveLength(2); // mobile + desktop header
    counters.forEach(counter => expect(counter).toHaveTextContent('Cart: 3'));

    // TODO 4: Capture the baseline, including the saved cart.
    const baseline = cartSnapshot();
    // Guard: the baseline must be the real cart, or later equality checks prove nothing.
    expect(
      JSON.parse(baseline.saved).map(({ name, quantity }) => ({
        name,
        quantity
      }))
    ).toEqual([
      { name: MONITOR, quantity: 2 },
      { name: KEYBOARD, quantity: 1 }
    ]);

    // TODO 5: Debounced search for 'Samsung'.
    search('Samsung');
    advance(300);
    expect(cardTitles()).toEqual(SAMSUNG_PRODUCTS);
    expect(cartSnapshot()).toEqual(baseline);

    // TODO 6: Category = Smartphones, In Stock Only, On Sale Only (all immediate, no debounce).
    pickCategory('Smartphones');
    toggle('In Stock Only');
    toggle('On Sale Only');
    expect(cardTitles()).toEqual(['Samsung Galaxy S26 Ultra']);

    // TODO 7: Both cart items are hidden from the catalogue but still in the cart.
    expect(isInCatalogue(MONITOR)).toBe(false);
    expect(isInCatalogue(KEYBOARD)).toBe(false);
    expect(cartSnapshot()).toEqual(baseline);

    // TODO 8: Clear Filters, then let the debounced search settle.
    clearFilters();
    expect(cartSnapshot()).toEqual(baseline);
    expect(searchBox()).toHaveValue(''); // input clears immediately
    expect(screen.getByLabelText('Category')).toHaveValue('all');
    expect(screen.getByLabelText('In Stock Only')).not.toBeChecked();
    expect(screen.getByLabelText('On Sale Only')).not.toBeChecked();
    // Filters reset immediately, but the search is still debounced, so it's Samsung-only until 300ms
    expect(cardTitles()).toEqual(SAMSUNG_PRODUCTS);

    advance(300);
    expect(cards()).toHaveLength(16);
    expect(screen.getByText('Showing 16 of 16 products')).toBeInTheDocument();

    // TODO 9: Cart and persisted data are identical to the baseline.
    expect(cartSnapshot()).toEqual(baseline);
    expect(localStorage.getItem(CART_STORAGE_KEYS.static)).toBe(baseline.saved);

    // D1-TC-005 step 5: simulate a browser refresh after all the searching.
    // React state is discarded; only localStorage survives into the new App.
    unmount();
    render(<App />);

    // Search state is not persisted, so the new App starts unfiltered.
    expect(searchBox()).toHaveValue('');
    expect(cards()).toHaveLength(16);

    // The cart is restored exactly as the customer left it.
    const { saved, ...visibleCart } = cartSnapshot();
    const { saved: baselineSaved, ...baselineVisibleCart } = baseline;
    expect(visibleCart).toEqual(baselineVisibleCart);
    // Compare parsed data, not strings: loadSavedCart rebuilds items with a
    // different key order than the reducer, so the JSON text can differ legitimately.
    expect(JSON.parse(saved)).toEqual(JSON.parse(baselineSaved));

    // Stock availability is recalculated from the restored cart.
    expect(
      within(cardFor(MONITOR)).getByText('Available: 5')
    ).toBeInTheDocument(); // 7 - 2
    expect(
      within(cardFor(KEYBOARD)).getByText('Available: 7')
    ).toBeInTheDocument(); // 8 - 1
  });
});
