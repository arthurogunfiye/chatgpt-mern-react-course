import { randomUUID } from 'node:crypto';
import { products } from '../data/products.js';

export async function listProducts(category) {
  const matching = category
    ? products.filter(product => product.category === category)
    : products;

  return matching.map(product => ({ ...product }));
}

export async function findProductById(id) {
  const product = products.find(product => product.id === id);

  return product ? { ...product } : null;
}

export function createProduct({ name, category, price, quantity }) {
  const newProduct = { id: randomUUID(), name, category, price, quantity };

  products.push(newProduct);

  return { ...newProduct };
}

export function updateProductQuantity(id, quantity) {
  const storedProduct = products.find(product => product.id === id);

  if (!storedProduct) return null;

  storedProduct.quantity = quantity;

  return { ...storedProduct };
}

export function deleteProductById(id) {
  const index = products.findIndex(product => product.id === id);

  if (index === -1) return null;

  const [deletedProduct] = products.splice(index, 1);

  return { ...deletedProduct };
}
