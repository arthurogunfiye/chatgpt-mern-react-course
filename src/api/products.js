export async function fetchProducts(signal) {
  // Added to elicit an empty products array response
  // const response = await fetch(
  //   'https://dummyjson.com/products?limit=8&skip=1000'
  // );

  const response = await fetch('https://dummyjson.com/products?limit=16', {
    signal
  });

  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }

  const data = await response.json();
  const products = data.products;

  if (!Array.isArray(products)) {
    throw new Error('Invalid API response: products must be an array');
  }

  return products;
}
