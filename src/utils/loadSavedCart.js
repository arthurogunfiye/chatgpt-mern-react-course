import { testProducts } from '../data/sampleProducts';
import reconcileCartItems from './reconcileCartItems';
import { CART_STORAGE_KEYS } from './storageKeys';

export default function loadSavedCart(
  initialCart,
  { storageKey = CART_STORAGE_KEYS.static, catalogue = testProducts } = {}
) {
  try {
    const savedJSON = localStorage.getItem(storageKey);

    if (savedJSON === null) {
      return initialCart;
    }

    const parsedCart = JSON.parse(savedJSON);

    if (!Array.isArray(parsedCart)) {
      return initialCart;
    }

    const normalisedCart = reconcileCartItems(parsedCart, catalogue);

    return normalisedCart;
  } catch (error) {
    return initialCart;
  }
}
