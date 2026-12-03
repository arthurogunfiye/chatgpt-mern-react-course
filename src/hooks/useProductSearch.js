import { useEffect, useState } from 'react';
import { fetchProducts } from '../api/products';

export default function useProductSearch() {
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const retry = () => {
    setRetryCount(prevCount => prevCount + 1);
  };

  useEffect(() => {
    let ignore = false;

    const controller = new AbortController();

    setStatus('loading');
    setError('');

    async function loadProducts() {
      try {
        const fetchedProducts = await fetchProducts(controller.signal);

        if (!ignore) {
          setProducts(fetchedProducts);
          setStatus('success');
        }
      } catch (err) {
        if (err.name === 'AbortError') {
          console.debug('Obsolete API request cancelled');
          return;
        }

        if (!ignore) {
          setError(err.message);
          setStatus('error');
        }
      }
    }

    loadProducts();

    return () => {
      ignore = true;
      controller.abort();
    };
  }, [retryCount]);

  return {
    products,
    status,
    error,
    retry
  };
}
