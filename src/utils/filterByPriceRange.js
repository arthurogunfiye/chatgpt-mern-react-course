import getSalePrice from './getSalePrice';

// null, undefined, '' and whitespace-only strings (e.g. '   ')
// all mean "no boundary".
function isSupplied(value) {
  return (
    value !== null &&
    value !== undefined &&
    !(typeof value === 'string' && value.trim() === '')
  );
}

// Converts a supplied boundary to a number.
// Accepts numeric strings (e.g. '10' from an <input>) as well as numbers.
// Returns null if the boundary is not a finite, non-negative number.
function toBoundary(value) {
  const number = typeof value === 'string' ? Number(value.trim()) : value;

  if (typeof number !== 'number' || !Number.isFinite(number)) return null;

  if (number < 0) return null;

  return number;
}

export default function filterByPriceRange(
  products,
  { minPrice = null, maxPrice = null } = {}
) {
  if (!Array.isArray(products)) return [];

  const hasMin = isSupplied(minPrice);
  const hasMax = isSupplied(maxPrice);

  const min = hasMin ? toBoundary(minPrice) : null;
  const max = hasMax ? toBoundary(maxPrice) : null;

  // Invalid boundaries match nothing.
  if (hasMin && min === null) return [];
  if (hasMax && max === null) return [];
  if (hasMin && hasMax && min > max) return [];

  // Array.prototype.filter always returns a new array,
  // so the source catalogue is never mutated.
  return products.filter(product => {
    const price = getSalePrice(product);

    if (hasMin && price < min) return false;
    if (hasMax && price > max) return false;

    return true;
  });
}
