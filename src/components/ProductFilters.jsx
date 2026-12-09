import formatCategoryLabel from '../utils/formatCategoryLabels';

const ProductFilters = ({
  category,
  inStockOnly,
  onSaleOnly,
  sortOrder,
  onCategoryChange,
  onStockChange,
  onSaleChange,
  onSortChange,
  onClearFilters,
  visibleProducts,
  allProducts,
  minPrice,
  maxPrice,
  onMinPriceChange,
  onMaxPriceChange,
  currency = 'GBP'
}) => {
  const categories = [
    ...new Set(allProducts.map(product => product.category).filter(Boolean))
  ];

  return (
    <div className='product-filters'>
      <label htmlFor='category-filter'>Category</label>

      <select
        id='category-filter'
        value={category}
        onChange={event => onCategoryChange(event.target.value)}
      >
        <option value='all'>All Categories</option>

        {categories.map(category => (
          <option key={category} value={category}>
            {formatCategoryLabel(category)}
          </option>
        ))}
      </select>

      <label>
        <input
          type='checkbox'
          checked={inStockOnly}
          onChange={event => onStockChange(event.target.checked)}
        />
        In Stock Only
      </label>

      <label>
        <input
          type='checkbox'
          checked={onSaleOnly}
          onChange={event => onSaleChange(event.target.checked)}
        />
        On Sale Only
      </label>

      <label htmlFor='sort-order'>Sort Products</label>

      <select
        id='sort-order'
        value={sortOrder}
        onChange={event => onSortChange(event.target.value)}
      >
        <option value='default'>Default Order</option>
        <option value='price-asc'>Price: Low to High</option>
        <option value='price-desc'>Price: High to Low</option>
        <option value='a-z'>A-Z</option>
      </select>

      <label htmlFor='min-price'>Minimum price ({currency})</label>
      <input
        id='min-price'
        type='number'
        min='0'
        step='0.01'
        value={minPrice}
        onChange={event => onMinPriceChange(event.target.value)}
      />

      <label htmlFor='max-price'>Maximum price ({currency})</label>
      <input
        id='max-price'
        type='number'
        min='0'
        step='0.01'
        value={maxPrice}
        onChange={event => onMaxPriceChange(event.target.value)}
      />

      <button type='button' onClick={onClearFilters}>
        Clear Filters
      </button>
      <p className='results-message'>
        Showing {visibleProducts.length} of {allProducts.length} products
      </p>
    </div>
  );
};

export default ProductFilters;
