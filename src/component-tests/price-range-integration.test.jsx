import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import ApiCatalogueContent from '../ApiCatalogueContent';
import App from '../App';
import { fetchProducts } from '../api/products';
import { CART_STORAGE_KEYS } from '../utils/storageKeys';

// The API app fetches its products; replace the network call with a mock.
vi.mock('../api/products', () => ({
  fetchProducts: vi.fn()
}));

// Raw products in the shape the API returns (before normaliseApiProduct).
// Selling prices: Gaming Mouse $45.00 (60 with 25% off), Keyboard $30.00,
// Monitor $100.00.
const apiProducts = [
  {
    id: 9001,
    title: 'Gaming Mouse',
    price: 60,
    category: 'electronics',
    stock: 5,
    discountPercentage: 25
  },
  {
    id: 9002,
    title: 'Keyboard',
    price: 30,
    category: 'electronics',
    stock: 10,
    discountPercentage: 0
  },
  {
    id: 9003,
    title: 'Monitor',
    price: 100,
    category: 'displays',
    stock: 8,
    discountPercentage: 0
  }
];

const ALL_PRODUCTS = ['Gaming Mouse', 'Keyboard', 'Monitor'];

// ---------- Helpers ----------

async function renderApiCatalogue() {
  fetchProducts.mockResolvedValue(apiProducts);
  render(<ApiCatalogueContent />);
  // Wait for the catalogue to load before touching any filters.
  await screen.findByRole('heading', { level: 3, name: 'Gaming Mouse' });
}

const minimumPriceInput = () =>
  screen.getByRole('spinbutton', { name: /minimum price/i });

const maximumPriceInput = () =>
  screen.getByRole('spinbutton', { name: /maximum price/i });

const setMinimumPrice = value =>
  fireEvent.change(minimumPriceInput(), { target: { value } });

const setMaximumPrice = value =>
  fireEvent.change(maximumPriceInput(), { target: { value } });

const selectCategory = value =>
  fireEvent.change(screen.getByRole('combobox', { name: 'Category' }), {
    target: { value }
  });

const selectSortOrder = value =>
  fireEvent.change(screen.getByRole('combobox', { name: 'Sort Products' }), {
    target: { value }
  });

// The product catalogue landmark. Product headings are queried inside it,
// so a level-3 heading elsewhere on the page cannot affect these tests.
const catalogue = () =>
  screen.getByRole('region', { name: 'Product Catalogue' });

// Product card titles inside the catalogue, listed in DOM order.
const displayedProductNames = () =>
  within(catalogue())
    .queryAllByRole('heading', { level: 3 })
    .map(heading => heading.textContent);

// Asserts exactly which product headings are shown (and that every other
// product is absent), rather than only counting cards.
function expectDisplayedProducts(expected) {
  expected.forEach(name => {
    expect(
      within(catalogue()).getByRole('heading', { level: 3, name })
    ).toBeInTheDocument();
  });

  ALL_PRODUCTS.filter(name => !expected.includes(name)).forEach(name => {
    expect(
      within(catalogue()).queryByRole('heading', { level: 3, name })
    ).not.toBeInTheDocument();
  });
}

const productCard = name =>
  within(catalogue())
    .getByRole('heading', { level: 3, name })
    .closest('article');

const addToCart = name =>
  fireEvent.click(
    within(productCard(name)).getByRole('button', { name: 'Add To Cart' })
  );

const cart = () => screen.getByRole('region', { name: 'Your Shopping Cart' });

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.removeItem(CART_STORAGE_KEYS.static);
  localStorage.removeItem(CART_STORAGE_KEYS.api);
});

// ---------- Section C3 checklist ----------

describe('Price-range filtering — API catalogue', () => {
  test('shows all three products before any price filter is applied', async () => {
    await renderApiCatalogue();

    expectDisplayedProducts(ALL_PRODUCTS);
    expect(minimumPriceInput()).toHaveValue(null);
    expect(maximumPriceInput()).toHaveValue(null);
  });

  test('C3-TC-001: minimum-only filter hides products below the minimum', async () => {
    await renderApiCatalogue();

    setMinimumPrice('40');

    expect(minimumPriceInput()).toHaveValue(40);
    expectDisplayedProducts(['Gaming Mouse', 'Monitor']);
  });

  test('C3-TC-002: maximum-only filter hides products above the maximum', async () => {
    await renderApiCatalogue();

    setMaximumPrice('45');

    expect(maximumPriceInput()).toHaveValue(45);
    expectDisplayedProducts(['Gaming Mouse', 'Keyboard']);
  });

  test('C3-TC-003: boundaries are inclusive', async () => {
    await renderApiCatalogue();

    setMinimumPrice('45');
    setMaximumPrice('45');

    expectDisplayedProducts(['Gaming Mouse']);
  });

  test('C3-TC-004: filtering uses the sale price, not the original price', async () => {
    await renderApiCatalogue();

    setMaximumPrice('50');

    // Original price $60.00 is above 50, but the $45.00 sale price is not.
    expectDisplayedProducts(['Gaming Mouse', 'Keyboard']);
    const mouse = productCard('Gaming Mouse');
    expect(mouse).toHaveTextContent('Original Price: $60.00');
    expect(mouse).toHaveTextContent('Sale Price: $45.00');
  });

  test('C3-TC-005: category and price filters combine', async () => {
    await renderApiCatalogue();

    selectCategory('electronics');
    setMinimumPrice('40');

    // Keyboard is electronics but too cheap; Monitor is pricey enough but a display.
    expectDisplayedProducts(['Gaming Mouse']);
  });

  test('C3-TC-006: sorting applies to the price-filtered results', async () => {
    await renderApiCatalogue();

    setMinimumPrice('40');
    setMaximumPrice('100');
    selectSortOrder('price-desc');

    expectDisplayedProducts(['Gaming Mouse', 'Monitor']);
    expect(displayedProductNames()).toEqual(['Monitor', 'Gaming Mouse']);

    // Switching to ascending reverses the order of the same filtered set.
    selectSortOrder('price-asc');
    expect(displayedProductNames()).toEqual(['Gaming Mouse', 'Monitor']);
  });

  test('C3-TC-007: Clear Filters resets both price inputs and restores all products', async () => {
    await renderApiCatalogue();

    setMinimumPrice('40');
    setMaximumPrice('45');
    expectDisplayedProducts(['Gaming Mouse']);

    fireEvent.click(screen.getByRole('button', { name: 'Clear Filters' }));

    expect(minimumPriceInput()).toHaveValue(null);
    expect(maximumPriceInput()).toHaveValue(null);
    expectDisplayedProducts(ALL_PRODUCTS);
    expect(displayedProductNames()).toEqual(ALL_PRODUCTS);
  });

  test('C3-TC-008: a cart item stays in the cart when it is filtered out of the catalogue', async () => {
    await renderApiCatalogue();

    addToCart('Keyboard');
    expect(within(cart()).getByText('Keyboard')).toBeInTheDocument();

    setMinimumPrice('40');

    // Gone from the catalogue...
    expect(
      within(catalogue()).queryByRole('heading', { level: 3, name: 'Keyboard' })
    ).not.toBeInTheDocument();
    // ...but still in the cart, with its quantity and total unchanged.
    expect(within(cart()).getByText('Keyboard').closest('li')).toHaveTextContent(
      '1 * $30.00 = $30.00'
    );
    expect(within(cart()).getByText(/^Total:/)).toHaveTextContent(
      'Total:$30.00'
    );
  });

  test('C3-TC-010: a minimum greater than the maximum shows no products without crashing', async () => {
    await renderApiCatalogue();

    setMinimumPrice('80');
    setMaximumPrice('50');

    expectDisplayedProducts([]);
    expect(
      screen.getByText('No products match your search or filters.')
    ).toBeInTheDocument();
    expect(screen.getByText('Showing 0 of 3 products')).toBeInTheDocument();
    // The rest of the app is still rendered and usable.
    expect(minimumPriceInput()).toHaveValue(80);
    expect(cart()).toBeInTheDocument();
  });

  // ---------- Additional scenarios ----------

  test('Clear Filters restores every control to its default after several filters are active', async () => {
    await renderApiCatalogue();

    const searchInput = screen.getByRole('searchbox', {
      name: 'Search Products'
    });
    const categorySelect = screen.getByRole('combobox', { name: 'Category' });
    const sortSelect = screen.getByRole('combobox', { name: 'Sort Products' });
    const inStockCheckbox = screen.getByRole('checkbox', {
      name: 'In Stock Only'
    });
    const onSaleCheckbox = screen.getByRole('checkbox', {
      name: 'On Sale Only'
    });

    // Activate every filter control at once.
    fireEvent.change(searchInput, { target: { value: 'mouse' } });
    selectCategory('electronics');
    fireEvent.click(inStockCheckbox);
    fireEvent.click(onSaleCheckbox);
    setMinimumPrice('40');
    setMaximumPrice('50');
    selectSortOrder('price-desc');

    expect(searchInput).toHaveValue('mouse');
    expect(categorySelect).toHaveValue('electronics');
    expect(inStockCheckbox).toBeChecked();
    expect(onSaleCheckbox).toBeChecked();
    expect(minimumPriceInput()).toHaveValue(40);
    expect(maximumPriceInput()).toHaveValue(50);
    expect(sortSelect).toHaveValue('price-desc');
    expectDisplayedProducts(['Gaming Mouse']);

    fireEvent.click(screen.getByRole('button', { name: 'Clear Filters' }));

    // Every control is back to its default...
    expect(searchInput).toHaveValue('');
    expect(categorySelect).toHaveValue('all');
    expect(inStockCheckbox).not.toBeChecked();
    expect(onSaleCheckbox).not.toBeChecked();
    expect(minimumPriceInput()).toHaveValue(null);
    expect(maximumPriceInput()).toHaveValue(null);
    expect(sortSelect).toHaveValue('default');

    // ...and all products are back, in their original (unsorted) order.
    expect(displayedProductNames()).toEqual(ALL_PRODUCTS);
    expect(screen.getByText('Showing 3 of 3 products')).toBeInTheDocument();
  });

  test('correcting an invalid range brings the matching products back', async () => {
    await renderApiCatalogue();

    setMinimumPrice('80');
    setMaximumPrice('50');
    expectDisplayedProducts([]);

    setMaximumPrice('100');
    expectDisplayedProducts(['Monitor']);
  });

  test('clearing a single price input removes only that boundary', async () => {
    await renderApiCatalogue();

    setMinimumPrice('40');
    setMaximumPrice('45');
    expectDisplayedProducts(['Gaming Mouse']);

    setMinimumPrice('');
    expect(minimumPriceInput()).toHaveValue(null);
    expect(maximumPriceInput()).toHaveValue(45);
    expectDisplayedProducts(['Gaming Mouse', 'Keyboard']);
  });

  test('decimal boundaries are respected', async () => {
    await renderApiCatalogue();

    // $44.99 is one cent below the Gaming Mouse's $45.00 sale price.
    setMaximumPrice('44.99');

    expectDisplayedProducts(['Keyboard']);
  });

  test('price filter combines with On Sale Only', async () => {
    await renderApiCatalogue();

    fireEvent.click(screen.getByRole('checkbox', { name: 'On Sale Only' }));
    setMaximumPrice('40');

    // The only sale item sells for $45.00, above the maximum.
    expectDisplayedProducts([]);

    setMaximumPrice('45');
    expectDisplayedProducts(['Gaming Mouse']);
  });

  test('the results message reflects the price-filtered count', async () => {
    await renderApiCatalogue();

    setMinimumPrice('40');

    expect(screen.getByText('Showing 2 of 3 products')).toBeInTheDocument();
  });
});

describe('C3-TC-009: currency integration', () => {
  test('API price inputs and filtered price labels use USD', async () => {
    await renderApiCatalogue();

    expect(
      screen.getByRole('spinbutton', { name: 'Minimum price (USD)' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('spinbutton', { name: 'Maximum price (USD)' })
    ).toBeInTheDocument();

    setMinimumPrice('40');

    expect(productCard('Gaming Mouse')).toHaveTextContent('Sale Price: $45.00');
    expect(productCard('Monitor')).toHaveTextContent('Price: $100.00');
    within(catalogue()).getAllByRole('article').forEach(card => {
      expect(card).not.toHaveTextContent('£');
    });
  });

  test('static MyStore price inputs and filtered price labels still use GBP', () => {
    render(<App />);

    expect(
      screen.getByRole('spinbutton', { name: 'Minimum price (GBP)' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('spinbutton', { name: 'Maximum price (GBP)' })
    ).toBeInTheDocument();

    // Toshiba Keyboard (£39.00) is the only static product between £30 and £40.
    setMinimumPrice('30');
    setMaximumPrice('40');

    expect(displayedProductNames()).toEqual(['Toshiba Keyboard']);
    expect(productCard('Toshiba Keyboard')).toHaveTextContent('Price: £39.00');
    expect(productCard('Toshiba Keyboard')).not.toHaveTextContent('$');
  });
});
