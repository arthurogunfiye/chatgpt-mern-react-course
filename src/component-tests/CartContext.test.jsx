import { beforeEach, describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CartProvider } from '../context/CartContext';
import { useCart } from '../context/useCart';
import { testProducts } from '../data/sampleProducts';
import normaliseApiProduct from '../utils/normaliseApiProduct';
import { CART_STORAGE_KEYS } from '../utils/storageKeys';

const DEFAULT_KEY = CART_STORAGE_KEYS.static;
const CUSTOM_KEY = 'test-cart-key';

function CartDisplay() {
  const { cartItems } = useCart();

  const cartCount = cartItems.reduce((total, item) => total + item.quantity, 0);

  return <p>Cart: {cartCount}</p>;
}

function AddButton() {
  const { dispatch } = useCart();

  function handleAdd() {
    dispatch({
      type: 'ADD_ITEM',
      payload: {
        id: 104,
        name: 'Samsung Monitor'
      },
      catalogue: testProducts
    });
  }

  return (
    <button type='button' onClick={handleAdd}>
      Add Monitor
    </button>
  );
}

function CartItemsList() {
  const { cartItems } = useCart();

  return (
    <ul>
      {cartItems.map(item => (
        <li key={item.id}>
          {item.name} x{item.quantity} @ {item.price}
        </li>
      ))}
    </ul>
  );
}

function UnwrappedConsumer() {
  useCart();
  return <p>Unwrapped consumer</p>;
}

describe('CartContext integration', () => {
  beforeEach(() => {
    localStorage.removeItem(DEFAULT_KEY);
    localStorage.removeItem(CUSTOM_KEY);
  });

  it('starts with an empty cart', () => {
    // TODO 1:
    // Render CartDisplay inside CartProvider.
    render(
      <CartProvider>
        <CartDisplay />
      </CartProvider>
    );
    // TODO 2:
    // Assert "Cart: 0" appears.
    const cartCountEl = screen.getByRole('paragraph');
    expect(cartCountEl).toHaveTextContent('Cart: 0');
  });

  it('shares cart updates between components', () => {
    // TODO 3:
    // Render CartDisplay and AddButton
    // inside the SAME CartProvider.
    render(
      <CartProvider>
        <CartDisplay />
        <AddButton />
      </CartProvider>
    );
    // TODO 4:
    // Click Add Monitor.
    const addButton = screen.getByRole('button', { name: 'Add Monitor' });
    fireEvent.click(addButton);
    // TODO 5:
    // Assert "Cart: 1" appears.
    const cartCountEl = screen.getByRole('paragraph');
    expect(cartCountEl).toHaveTextContent('Cart: 1');
  });

  it('throws an error for component without provider', () => {
    expect(() => {
      render(<UnwrappedConsumer />);
    }).toThrow('useCart hook has to be used within CartProvider');
  });

  it('saves the cart under the custom storageKey', () => {
    render(
      <CartProvider storageKey={CUSTOM_KEY} catalogue={testProducts}>
        <CartDisplay />
        <AddButton />
      </CartProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Add Monitor' }));

    const saved = JSON.parse(localStorage.getItem(CUSTOM_KEY));
    expect(saved).toEqual([
      {
        id: 104,
        name: 'Samsung Monitor',
        price: 116.1, // 129 with the 10% discount
        originalPrice: 129,
        quantity: 1
      }
    ]);

    // Nothing should leak into the default key.
    expect(localStorage.getItem(DEFAULT_KEY)).toBeNull();
  });

  it('restores a saved API product against the supplied catalogue', () => {
    const apiCatalogue = [
      normaliseApiProduct({
        id: 1,
        title: 'Wireless Mouse',
        price: 50,
        category: 'electronics',
        stock: 5,
        discountPercentage: 10
      })
    ];

    // Stale name and price: reconciliation must replace them with catalogue values.
    localStorage.setItem(
      CUSTOM_KEY,
      JSON.stringify([
        {
          id: 1,
          name: 'Old Mouse Name',
          price: 1,
          originalPrice: 1,
          quantity: 2
        }
      ])
    );

    render(
      <CartProvider storageKey={CUSTOM_KEY} catalogue={apiCatalogue}>
        <CartItemsList />
      </CartProvider>
    );

    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent('Wireless Mouse x2 @ 45');
    expect(screen.queryByText(/Old Mouse Name/)).not.toBeInTheDocument();

    // The reconciled cart is written back under the same key.
    expect(JSON.parse(localStorage.getItem(CUSTOM_KEY))).toEqual([
      {
        id: 1,
        name: 'Wireless Mouse',
        price: 45,
        originalPrice: 50,
        quantity: 2
      }
    ]);
  });
});
