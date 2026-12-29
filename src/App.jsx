import { useState } from 'react';
import CartSummary from './components/CartSummary';
import Footer from './components/Footer';
import Header from './components/Header';
import ProductCatalogue from './components/ProductCatalogue';
import ProductFilters from './components/ProductFilters';
import SearchBar from './components/SearchBar';
import { CartProvider } from './context/CartContext';
import { useCart } from './context/useCart';
import { testProducts } from './data/sampleProducts';
import useDebouncedValue from './hooks/useDebouncedValue';
import useSearchTerm from './hooks/useSearchTerm';
import selectVisibleProducts from './utils/selectVisibleProducts';

export function AppContent({ activeProducts, currency = 'GBP' }) {
  const { cartItems, dispatch } = useCart();
  const { searchTerm, updateSearch, clearSearch } = useSearchTerm();
  const debouncedSearchTerm = useDebouncedValue(searchTerm, 300);
  const [category, setCategory] = useState('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [onSaleOnly, setOnSaleOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState('default');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  function handleAddToCart(productId) {
    const selectedProduct = activeProducts.find(
      product => product.id === productId
    );

    if (
      !selectedProduct ||
      !selectedProduct.inStock ||
      selectedProduct.quantity <= 0
    ) {
      console.warn(`Product with ID ${productId} is out of stock`);
      return;
    }

    dispatch({
      type: 'ADD_ITEM',
      payload: selectedProduct,
      catalogue: activeProducts
    });
  }

  function getCartCount() {
    return cartItems.reduce((total, item) => total + item.quantity, 0);
  }

  function getAvailableQuantity(productId) {
    const product = activeProducts.find(product => product.id === productId);

    if (!product) return 0;

    const itemInCart = cartItems.find(item => item.id === productId);
    const quantityOfItemInCart = itemInCart ? itemInCart.quantity : 0;

    return Math.max(0, product.quantity - quantityOfItemInCart);
  }

  function getCartTotal() {
    return cartItems.reduce(
      (total, item) => total + item.price * item.quantity,
      0
    );
  }

  function handleResetCart() {
    dispatch({ type: 'RESET_CART' });
  }

  function handleClearFilters() {
    clearSearch();
    setCategory('all');
    setInStockOnly(false);
    setOnSaleOnly(false);
    setSortOrder('default');
    setMinPrice('');
    setMaxPrice('');
  }

  function increaseCartItemQuantity(productId) {
    dispatch({
      type: 'INCREASE_QUANTITY',
      payload: productId,
      catalogue: activeProducts
    });
  }

  function decreaseCartItemQuantity(productId) {
    dispatch({
      type: 'DECREASE_QUANTITY',
      payload: productId
    });
  }

  function removeFromCart(productId) {
    dispatch({
      type: 'REMOVE_ITEM',
      payload: productId
    });
  }

  function onMinPriceChange(minPriceValue) {
    setMinPrice(minPriceValue);
  }

  function onMaxPriceChange(maxPriceValue) {
    setMaxPrice(maxPriceValue);
  }

  const filters = {
    searchTerm: debouncedSearchTerm,
    category,
    inStockOnly,
    onSaleOnly,
    sortOrder,
    minPrice,
    maxPrice
  };

  const visibleProducts = selectVisibleProducts(activeProducts, filters);

  return (
    <>
      <Header cartCount={getCartCount()} onResetCart={handleResetCart} />
      <main id='products'>
        <SearchBar searchTerm={searchTerm} onSearchTerm={updateSearch} />
        <ProductFilters
          category={category}
          inStockOnly={inStockOnly}
          onSaleOnly={onSaleOnly}
          sortOrder={sortOrder}
          onCategoryChange={setCategory}
          onStockChange={setInStockOnly}
          onSaleChange={setOnSaleOnly}
          onSortChange={setSortOrder}
          onClearFilters={handleClearFilters}
          visibleProducts={visibleProducts}
          allProducts={activeProducts}
          minPrice={minPrice}
          maxPrice={maxPrice}
          currency={currency}
          onMinPriceChange={onMinPriceChange}
          onMaxPriceChange={onMaxPriceChange}
        />
        <ProductCatalogue
          visibleProducts={visibleProducts}
          allProducts={activeProducts}
          onAddToCart={handleAddToCart}
          getAvailableQuantity={getAvailableQuantity}
          currency={currency}
        />
        <CartSummary
          cartItems={cartItems}
          cartTotal={getCartTotal()}
          onResetCart={handleResetCart}
          onIncreaseQty={increaseCartItemQuantity}
          onDecreaseQty={decreaseCartItemQuantity}
          removeFromCart={removeFromCart}
          getAvailableQuantity={getAvailableQuantity}
          currency={currency}
        />
      </main>
      <Footer />
    </>
  );
}

function App() {
  return (
    <CartProvider>
      <AppContent activeProducts={testProducts} />
    </CartProvider>
  );
}

export default App;
