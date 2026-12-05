import useProductSearch from './hooks/useProductSearch';
import normaliseApiProduct from './utils/normaliseApiProduct';
import { AppContent } from './App';

export default function ApiCatalogueContent() {
  // TODO 1:
  // Call useProductSearch().
  // Destructure products, status, error and retry.
  const { products, status, error, retry } = useProductSearch();
  // TODO 2:
  // Transform products using .map()
  // and normaliseApiProduct().
  const normalisedProducts = products.map(product =>
    normaliseApiProduct(product)
  );
  // TODO 3:
  // If status is 'loading', display
  // an accessible loading message.
  if (status === 'loading') {
    return <p role='status'>Loading products...</p>;
  }
  // TODO 4:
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
  // TODO 5:
  // If status is 'success' and the
  // normalised array is empty,
  // display "No products available."
  if (status === 'success' && normalisedProducts.length === 0) {
    return <p>No products available.</p>;
  }
  // TODO 6:
  // If products loaded successfully,
  // return AppContent with the
  // normalised products as activeProducts.
  return <AppContent activeProducts={normalisedProducts} />;
}
