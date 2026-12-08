import formatPrice from '../utils/formatPrice';
import CartItem from './CartItem';

const CartSummary = ({
  cartItems,
  cartTotal,
  onResetCart,
  onIncreaseQty,
  onDecreaseQty,
  removeFromCart,
  getAvailableQuantity,
  currency = 'GBP'
}) => {
  return (
    <section aria-labelledby='cart-heading'>
      <h2 id='cart-heading'>Your Shopping Cart</h2>
      {cartItems.length === 0 ? (
        <p>Your cart is empty.</p>
      ) : (
        <ul className='cart-items-list'>
          {cartItems.map(cartItem => {
            return (
              <CartItem
                key={cartItem.id}
                cartItem={cartItem}
                onIncreaseQty={onIncreaseQty}
                onDecreaseQty={onDecreaseQty}
                removeFromCart={removeFromCart}
                canIncrease={getAvailableQuantity(cartItem.id) > 0}
                currency={currency}
              />
            );
          })}
        </ul>
      )}

      <p>
        Total:
        <strong id='cart-total'>{formatPrice(cartTotal, currency)}</strong>
      </p>

      {cartItems.length > 0 && (
        <button type='button' onClick={onResetCart}>
          Reset Cart
        </button>
      )}
    </section>
  );
};

export default CartSummary;
