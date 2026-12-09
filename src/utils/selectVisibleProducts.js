import getSalePrice from './getSalePrice';
import filterByPriceRange from './filterByPriceRange';

export default function selectProducts(products, filters) {
  const {
    searchTerm = '',
    category = 'all',
    inStockOnly = false,
    onSaleOnly = false,
    sortOrder = 'default',
    minPrice = '',
    maxPrice = ''
  } = filters;

  const normalisedSearchTerm = searchTerm.trim().toLowerCase();

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name
      .toLowerCase()
      .includes(normalisedSearchTerm);

    const matchesCategory = category === 'all' || product.category === category;

    const matchesStock = !inStockOnly || product.inStock;

    const matchesSale = !onSaleOnly || product.onSale;

    return matchesSearch && matchesCategory && matchesStock && matchesSale;
  });

  const priceFilteredProducts = filterByPriceRange(filteredProducts, {
    minPrice,
    maxPrice
  });

  if (sortOrder === 'price-asc') {
    return [...priceFilteredProducts].sort(
      (a, b) => getSalePrice(a) - getSalePrice(b)
    );
  }

  if (sortOrder === 'price-desc') {
    return [...priceFilteredProducts].sort(
      (a, b) => getSalePrice(b) - getSalePrice(a)
    );
  }

  if (sortOrder === 'a-z') {
    return [...priceFilteredProducts].sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }

  return priceFilteredProducts;
}
