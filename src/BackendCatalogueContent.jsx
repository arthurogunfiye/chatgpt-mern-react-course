import { useEffect, useState } from 'react';
import { loadBackendCatalogue } from './api/loadBackendCatalogue';
import { AppContent } from './App';
import { CartProvider } from './context/CartContext';
import { CART_STORAGE_KEYS } from './utils/storageKeys';

export default function BackendCatalogueContent() {
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState('loading');
  const [products, setProducts] = useState([]);
  const [error, setError] = useState('');

  const retry = () => {
    setStatus('loading');
    setAttempt(prevCount => prevCount + 1);
  };

  useEffect(() => {
    let ignore = false;

    async function loadProducts() {
      try {
        const normalisedProducts = await loadBackendCatalogue();

        if (!ignore) {
          setProducts(normalisedProducts);
          setStatus('success');
        }
      } catch (error) {
        if (!ignore) {
          setError(error.message);
          setStatus('error');
        }
      }
    }

    loadProducts();

    return () => {
      ignore = true;
    };
  }, [attempt]);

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

  if (status === 'success' && products.length === 0) {
    return <p>No products available.</p>;
  }

  return (
    <CartProvider
      key={CART_STORAGE_KEYS.backend}
      storageKey={CART_STORAGE_KEYS.backend}
      catalogue={products}
    >
      <AppContent activeProducts={products} currency='GBP' />
    </CartProvider>
  );
}
