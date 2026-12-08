import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import ApiCatalogueContent from '../ApiCatalogueContent';
import App from '../App';
import { fetchProducts } from '../api/products';
import CartSummary from '../components/CartSummary';
import ProductCard from '../components/ProductCard';
import { CART_STORAGE_KEYS } from '../utils/storageKeys';

// The API app fetches its products; replace the network call with a mock.
vi.mock('../api/products', () => ({
  fetchProducts: vi.fn()
}));

// Raw products in the shape the API returns (before normaliseApiProduct).
const apiProducts = [
  {
    id: 1,
    title: 'Essence Mascara',
    price: 10,
    category: 'beauty',
    stock: 10,
    discountPercentage: 0
  },
  {
    id: 2,
    title: 'Gaming Chair',
    price: 499.99,
    category: 'furniture',
    stock: 10,
    discountPercentage: 0
  },
  {
    id: 3,
    title: 'Calvin Klein Perfume',
    price: 20,
    category: 'fragrances',
    stock: 10,
    discountPercentage: 25 // sale price $15.00
  }
];

// Every price shown on a product card: "Price:", "Original Price:", "Sale Price:".
// Scoped to the cards (<article>), so the "Price: Low to High" sort option is ignored.
const productPriceTexts = () =>
  screen
    .getAllByRole('article')
    .flatMap(card => within(card).queryAllByText(/Price:/))
    .map(el => el.textContent);

const cart = () => screen.getByRole('region', { name: 'Your Shopping Cart' });

const cartItem = name => within(cart()).getByText(name).closest('li');

const cartTotal = () => within(cart()).getByText(/^Total:/);

const addToCart = name =>
  fireEvent.click(
    within(
      screen.getByRole('heading', { level: 3, name }).closest('article')
    ).getByRole('button', { name: 'Add To Cart' })
  );

const click = label =>
  fireEvent.click(screen.getByRole('button', { name: label }));

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.removeItem(CART_STORAGE_KEYS.static);
  localStorage.removeItem(CART_STORAGE_KEYS.api);
});

describe('Currency display — components', () => {
  const product = {
    id: 3,
    name: 'Calvin Klein Perfume',
    category: 'fragrances',
    price: 20,
    quantity: 10,
    inStock: true,
    onSale: true,
    discount: 25
  };

  test('ProductCard shows USD prices when currency="USD"', () => {
    render(
      <ProductCard product={product} onAddToCart={vi.fn()} currency='USD' />
    );

    expect(screen.getByText(/Original Price:/)).toHaveTextContent(
      'Original Price: $20.00'
    );
    expect(screen.getByText(/Sale Price:/)).toHaveTextContent(
      'Sale Price: $15.00'
    );
  });

  test('ProductCard still shows GBP when no currency is passed', () => {
    render(<ProductCard product={product} onAddToCart={vi.fn()} />);

    expect(screen.getByText(/Original Price:/)).toHaveTextContent(
      'Original Price: £20.00'
    );
    expect(screen.getByText(/Sale Price:/)).toHaveTextContent(
      'Sale Price: £15.00'
    );
  });

  test('CartSummary shows a dollar-denominated item line and total', () => {
    render(
      <CartSummary
        cartItems={[
          { id: 2, name: 'Gaming Chair', price: 499.99, quantity: 3 }
        ]}
        cartTotal={1499.97}
        onResetCart={vi.fn()}
        onIncreaseQty={vi.fn()}
        onDecreaseQty={vi.fn()}
        removeFromCart={vi.fn()}
        getAvailableQuantity={() => 7}
        currency='USD'
      />
    );

    expect(cartItem('Gaming Chair')).toHaveTextContent(
      '3 * $499.99 = $1,499.97'
    );
    expect(cartTotal()).toHaveTextContent('Total:$1,499.97');
  });
});

describe('Currency display — static and API apps', () => {
  test('W9D4-TC-052: static MyStore product prices still display GBP', () => {
    render(<App />);

    const prices = productPriceTexts();
    expect(prices.length).toBeGreaterThan(0);
    prices.forEach(text => {
      expect(text).toContain('£');
      expect(text).not.toContain('$');
    });

    // The static cart stays in GBP too.
    addToCart('Toshiba Keyboard');
    expect(cartItem('Toshiba Keyboard')).toHaveTextContent(
      '1 * £39.00 = £39.00'
    );
    expect(cartTotal()).toHaveTextContent('Total:£39.00');
  });

  test('W9D4-TC-053: API MyStore product prices display USD', async () => {
    fetchProducts.mockResolvedValue(apiProducts);

    render(<ApiCatalogueContent />);
    await screen.findByRole('heading', { level: 3, name: 'Essence Mascara' });

    const prices = productPriceTexts();
    expect(prices.length).toBeGreaterThan(0);
    prices.forEach(text => {
      expect(text).toContain('$');
      expect(text).not.toContain('£');
    });

    // Spot-check exact values, including a sale price.
    expect(prices).toContain('Price: $10.00');
    expect(prices).toContain('Original Price: $20.00');
    expect(prices).toContain('Sale Price: $15.00');
  });

  test('W9D4-TC-054: adding an API product shows unit price, subtotal and total in USD', async () => {
    fetchProducts.mockResolvedValue(apiProducts);

    render(<ApiCatalogueContent />);
    await screen.findByRole('heading', { level: 3, name: 'Essence Mascara' });

    addToCart('Essence Mascara');

    const item = cartItem('Essence Mascara');
    expect(
      within(item).getByText('$10.00', { selector: '.item-price' })
    ).toBeInTheDocument();
    expect(
      within(item).getByText('$10.00', { selector: '.item-subtotal' })
    ).toBeInTheDocument();
    expect(cartTotal()).toHaveTextContent('Total:$10.00');
    expect(cart()).not.toHaveTextContent('£');
  });

  test('W9D4-TC-055: changing quantities keeps cart calculations correct and in USD', async () => {
    fetchProducts.mockResolvedValue(apiProducts);

    render(<ApiCatalogueContent />);
    await screen.findByRole('heading', { level: 3, name: 'Essence Mascara' });

    addToCart('Gaming Chair');
    addToCart('Calvin Klein Perfume'); // on sale: $15.00

    // Increase the chair to 3: crosses $1,000, so the separator must appear.
    click('Increase quantity of Gaming Chair');
    click('Increase quantity of Gaming Chair');
    expect(cartItem('Gaming Chair')).toHaveTextContent(
      '3 * $499.99 = $1,499.97'
    );
    expect(cartItem('Calvin Klein Perfume')).toHaveTextContent(
      '1 * $15.00 = $15.00'
    );
    expect(cartTotal()).toHaveTextContent('Total:$1,514.97');

    // Decrease the chair to 2.
    click('Decrease quantity of Gaming Chair');
    expect(cartItem('Gaming Chair')).toHaveTextContent('2 * $499.99 = $999.98');
    expect(cartTotal()).toHaveTextContent('Total:$1,014.98');

    // Remove the chair entirely.
    click('Remove Gaming Chair');
    expect(cartTotal()).toHaveTextContent('Total:$15.00');
    expect(cart()).not.toHaveTextContent('£');
  });
});
