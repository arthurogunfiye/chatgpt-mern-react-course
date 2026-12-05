import useProductSearch from '../../../hooks/useProductSearch';
import normaliseApiProduct from '../../../utils/normaliseApiProduct';

export default function ApiProductsPractice() {
  const { products, status, error, retry } = useProductSearch();

  const normalisedProducts = products.map(product =>
    normaliseApiProduct(product)
  );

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

  if (products.length === 0) {
    return <p>No products available.</p>;
  }

  return (
    <section>
      <h1>MyStore — API Practice</h1>
      <p>Products loaded: {products.length}</p>

      <ul>
        {normalisedProducts.map(product => (
          <li key={product.id}>
            {product.name} — ${product.price} —{' '}
            {product.inStock ? `${product.quantity} in stock` : 'Out of stock'}
            {' — '}
            {product.onSale
              ? `On sale (${product.discount}% off)`
              : 'Not on sale'}
          </li>
        ))}
      </ul>
    </section>
  );
}
