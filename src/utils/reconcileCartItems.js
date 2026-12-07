import getSalePrice from './getSalePrice';

export default function reconcileCartItems(savedItems, catalogue) {
  // TODO 1:
  // If savedItems or catalogue is not an array,
  // return an empty array.
  if (!Array.isArray(savedItems) || !Array.isArray(catalogue)) return [];

  const reconciledCart = [];

  for (const savedItem of savedItems) {
    // Reject null, non-objects and non-positive-integer quantities.
    if (!savedItem || typeof savedItem !== 'object') continue;
    if (!Number.isSafeInteger(savedItem.quantity) || savedItem.quantity <= 0)
      continue;

    // TODO 3:
    // Find the matching product in catalogue.
    const product = catalogue.find(product => product.id === savedItem.id);
    // Reject missing and out-of-stock products.
    if (
      !product ||
      !product.inStock ||
      product.quantity <= 0 ||
      !Number.isSafeInteger(product.quantity)
    )
      continue;

    // TODO 4:
    // Determine remaining stock.
    // Clamp saved quantities to available stock.
    // Handle duplicate saved product IDs.
    const existing = reconciledCart.find(item => item.id === product.id);
    const remainingStock = product.quantity - (existing?.quantity ?? 0);
    const quantityToAdd = Math.min(savedItem.quantity, remainingStock);
    if (quantityToAdd <= 0) continue;

    // TODO 5:
    // Build a new cart item using catalogue
    // values, including getSalePrice(product).
    // Never trust the saved name or price.
    if (existing) {
      existing.quantity += quantityToAdd;
    } else {
      reconciledCart.push({
        id: product.id,
        name: product.name,
        price: getSalePrice(product),
        originalPrice: product.price,
        quantity: quantityToAdd
      });
    }
  }

  // TODO 6:
  // Return the reconciled array.
  return reconciledCart;
}
