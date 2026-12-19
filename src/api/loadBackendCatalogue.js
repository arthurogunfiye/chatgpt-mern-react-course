import { fetchBackendProducts } from './mystoreBackend';
import normaliseBackendProduct from '../utils/normaliseBackendProduct';

export async function loadBackendCatalogue() {
  const response = await fetchBackendProducts();

  if (!response || !Array.isArray(response.data)) {
    throw new Error('Invalid MyStore backend catalogue response');
  }

  const normalisedProducts = response.data.map(normaliseBackendProduct);

  return normalisedProducts;
}
