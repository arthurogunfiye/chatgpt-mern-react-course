import useProductSearch from './hooks/useProductSearch';
import normaliseApiProduct from './utils/normaliseApiProduct';
import { AppContent } from './App';
import { CartProvider } from './context/CartContext';
import { CART_STORAGE_KEYS } from './utils/storageKeys';

export default function ApiCatalogueContent() {
  // Call useProductSearch().
  // Destructure products, status, error and retry.
  const { products, status, error, retry } = useProductSearch();

  // Transform products using .map()
  // and normaliseApiProduct().
  const normalisedProducts = products.map(normaliseApiProduct);

  // If status is 'loading', display
  // an accessible loading message.
  if (status === 'loading') {
    return <p role='status'>Loading products...</p>;
  }

  // If status is 'error', display
  // the error and a Retry button.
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

  // If status is 'success' and the
  // normalised array is empty,
  // display "No products available."
  if (status === 'success' && normalisedProducts.length === 0) {
    return <p>No products available.</p>;
  }

  // Wrap AppContent within CartProvider.
  // If products loaded successfully,
  // return AppContent with the
  // normalised products as activeProducts.
  // Mounted only after products load so the
  // saved cart reconciles against the real catalogue.
  return (
    <CartProvider
      storageKey={CART_STORAGE_KEYS.api}
      catalogue={normalisedProducts}
    >
      <AppContent activeProducts={normalisedProducts} currency='USD' />
    </CartProvider>
  );
}
