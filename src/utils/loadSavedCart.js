import { testProducts } from '../data/sampleProducts';
import reconcileCartItems from './reconcileCartItems';

export default function loadSavedCart(
  initialCart,
  { storageKey = 'mystore-cart', catalogue = testProducts } = {}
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
