import { randomUUID } from 'node:crypto';
import { products } from '../data/products.js';

export function listProducts(category) {
  if (!category) return [...products];

  return products.filter(product => product.category === category);
}

export function findProductById(id) {
  return products.find(product => product.id === id) ?? null;
}

export function createProduct({ name, category, price, quantity }) {
  const newProduct = { id: randomUUID(), name, category, price, quantity };

  products.push(newProduct);

  return newProduct;
}

export function updateProductQuantity(id, quantity) {
  const existingProduct = findProductById(id);

  if (!existingProduct) return null;

  existingProduct.quantity = quantity;

  return existingProduct;
}

export function deleteProductById(id) {
  const index = products.findIndex(product => product.id === id);

  if (index === -1) return null;

  const [deletedProduct] = products.splice(index, 1);

  return deletedProduct;
}
