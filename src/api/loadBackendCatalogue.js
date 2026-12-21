import { fetchBackendProducts } from './mystoreBackend';
import normaliseBackendProduct from '../utils/normaliseBackendProduct';

function isNonBlankString(value) {
  return typeof value === 'string' && value.trim() !== '';
}

function hasUniqueProductIds(products) {
  const uniqueIds = new Set(products.map(product => product.id));
  return uniqueIds.size === products.length;
}

function isValidBackendProduct(product) {
  if (!product || typeof product !== 'object' || Array.isArray(product))
    return false;

  const { id, name, category, price, quantity } = product;

  return (
    isNonBlankString(id) &&
    isNonBlankString(name) &&
    isNonBlankString(category) &&
    Number.isFinite(price) &&
    price > 0 &&
    Number.isSafeInteger(quantity) &&
    quantity >= 0
  );
}

export async function loadBackendCatalogue() {
  const response = await fetchBackendProducts();

  if (
    !response ||
    !Array.isArray(response.data) ||
    response.count !== response.data.length ||
    !response.data.every(isValidBackendProduct) ||
    !hasUniqueProductIds(response.data)
  ) {
    throw new Error('Invalid MyStore backend catalogue response');
  }

  const normalisedProducts = response.data.map(normaliseBackendProduct);

  return normalisedProducts;
}
