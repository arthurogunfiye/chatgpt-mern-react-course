export default function normaliseApiProduct(apiProduct) {
  // STEP 1: Extract the fields from the API product.
  const { id, title, price, category, stock, discountPercentage } = apiProduct;

  // STEP 2: Calculate available quantity.
  // Invalid values (NaN, undefined, null, Infinity, strings) fall back to 0.
  // Round fractional stock down to a whole number (you can't sell half an item).
  // Never allow a negative stock quantity.
  const quantity =
    typeof stock === 'number' && Number.isFinite(stock)
      ? Math.max(0, Math.floor(stock))
      : 0;

  // STEP 3: Determine stock availability.
  const inStock = quantity > 0;

  // STEP 4: Validate the discount percentage.
  const discount =
    typeof discountPercentage === 'number' &&
    Number.isFinite(discountPercentage) &&
    discountPercentage <= 100 &&
    discountPercentage > 0
      ? discountPercentage
      : 0;

  // STEP 5: Determine sale status.
  const onSale = discount > 0;

  // STEP 6: Return a new MyStore product.
  return {
    id,
    name: title,
    price,
    category,
    quantity,
    inStock,
    onSale,
    discount
  };
}
