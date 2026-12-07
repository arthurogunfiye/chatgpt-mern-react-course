import { createContext, useContext, useReducer, useEffect } from 'react';
import { cartReducer, initialCart } from '../reducers/cartReducer';
import loadSavedCart from '../utils/loadSavedCart';
import { CART_STORAGE_KEYS } from '../utils/storageKeys';

const CartContext = createContext(null);

export function CartProvider({
  children,
  storageKey = CART_STORAGE_KEYS.static,
  catalogue
}) {
  const [cartItems, dispatch] = useReducer(cartReducer, initialCart, initial =>
    loadSavedCart(initial, { storageKey, catalogue })
  );

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(cartItems));
  }, [cartItems, storageKey]);

  return (
    <CartContext.Provider value={{ cartItems, dispatch }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (context === null)
    throw new Error('useCart hook has to be used within CartProvider');

  return context;
}
