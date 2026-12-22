import { isNonEmptyString } from './productValidation.js';

export default function assertCatalogueIdentity(products) {
  if (!Array.isArray(products)) throw new Error('Catalogue must be an array');

  const seenIds = new Set();

  for (const [index, product] of products.entries()) {
    if (!product || typeof product !== 'object')
      throw new Error(`Product at index ${index} is not an object`);

    if (!isNonEmptyString(product.id))
      throw new Error(`Product at index ${index} has an invalid id`);

    if (seenIds.has(product.id))
      throw new Error(`Duplicate product id "${product.id}" at index ${index}`);

    seenIds.add(product.id);
  }
}
