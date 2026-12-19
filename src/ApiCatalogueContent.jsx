import { AppContent } from './App';
import { CartProvider } from './context/CartContext';
import useProductSearch from './hooks/useProductSearch';
import normaliseApiProduct from './utils/normaliseApiProduct';
import { CART_STORAGE_KEYS } from './utils/storageKeys';

export default function ApiCatalogueContent() {
  const { products, status, error, retry } = useProductSearch();

  const normalisedProducts = products.map(normaliseApiProduct);

  if (status === 'loading') {
    return <p role='status'>Loading products...</p>;
  }

  if (status === 'error') {
    return (
      <>
        <p role='alert'>Could not load products: {error}</p>
        <button type='button' onClick={retry}>
          Retry
        </button>
      </>
    );
  }

  if (status === 'success' && normalisedProducts.length === 0) {
    return <p>No products available.</p>;
  }

  return (
    <CartProvider
      storageKey={CART_STORAGE_KEYS.api}
      catalogue={normalisedProducts}
    >
      <AppContent activeProducts={normalisedProducts} currency='USD' />
    </CartProvider>
  );
}
