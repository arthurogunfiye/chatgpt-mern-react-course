import { useReducer, useEffect } from 'react';
import { cartReducer, initialCart } from '../reducers/cartReducer';
import loadSavedCart from '../utils/loadSavedCart';
import { CART_STORAGE_KEYS } from '../utils/storageKeys';
import { CartContext } from './useCart';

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
