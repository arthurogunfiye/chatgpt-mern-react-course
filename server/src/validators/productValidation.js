export function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== '';
}

export function isValidPrice(value) {
  return Number.isFinite(value) && value > 0;
}

export function isValidQuantity(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

export function validateProductInput(input) {
  const { name, category, price, quantity } = input ?? {};

  const errors = [];

  if (!isNonEmptyString(name)) {
    errors.push({
      field: 'name',
      code: 'INVALID_NAME',
      message: 'name must be a non-empty string'
    });
  }

  if (!isNonEmptyString(category)) {
    errors.push({
      field: 'category',
      code: 'INVALID_CATEGORY',
      message: 'category must be a non-empty string'
    });
  }

  if (!isValidPrice(price)) {
    errors.push({
      field: 'price',
      code: 'INVALID_PRICE',
      message: 'price must be a positive finite number'
    });
  }

  if (!isValidQuantity(quantity)) {
    errors.push({
      field: 'quantity',
      code: 'INVALID_QUANTITY',
      message: 'quantity must be a non-negative safe integer'
    });
  }

  return errors;
}
