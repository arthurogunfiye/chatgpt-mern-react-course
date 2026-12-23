import { products } from '../data/products.js';

export function listProducts(category) {
  if (!category) return [...products];

  return products.filter(product => product.category === category);
}

export function findProductById(id) {
  return products.find(product => product.id === id) ?? null;
}
