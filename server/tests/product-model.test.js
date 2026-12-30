import mongoose from 'mongoose';
import { describe, expect, test } from 'vitest';
import Product from '../src/models/Product.js';

const validProduct = {
  id: 'p101',
  name: 'Gaming Mouse',
  category: 'accessories',
  price: 48,
  quantity: 2
};

function productWithout(field) {
  const product = { ...validProduct };
  delete product[field];
  return product;
}

// Fails the test if validation unexpectedly passes.
async function getValidationError(input) {
  const error = await new Product(input).validate().catch(reason => reason);

  expect(error).toBeInstanceOf(mongoose.Error.ValidationError);
  return error;
}

function expectOnlyInvalidField(error, field, kind) {
  expect(Object.keys(error.errors)).toEqual([field]);
  expect(error.errors[field].kind).toBe(kind);
}

describe('Product model validation', () => {
  test('W10D4-AUTO-042: valid product document passes validation', async () => {
    const product = new Product(validProduct);

    expect(product.id).toBe('p101');
    expect(product._id).toBeDefined();
    await expect(product.validate()).resolves.toBeUndefined();
  });

  test('W10D4-AUTO-043: rejects missing Product ID', async () => {
    const error = await getValidationError(productWithout('id'));

    expectOnlyInvalidField(error, 'id', 'required');
  });

  test('W10D4-AUTO-044: rejects whitespace-only Product ID', async () => {
    const error = await getValidationError({ ...validProduct, id: '   ' });

    expectOnlyInvalidField(error, 'id', 'required');
  });

  test('W10D4-AUTO-045: rejects missing product name', async () => {
    const error = await getValidationError(productWithout('name'));

    expectOnlyInvalidField(error, 'name', 'required');
  });

  test('W10D4-AUTO-046: rejects missing category', async () => {
    const error = await getValidationError(productWithout('category'));

    expectOnlyInvalidField(error, 'category', 'required');
  });

  test('W10D4-AUTO-047: rejects a price of zero', async () => {
    const error = await getValidationError({ ...validProduct, price: 0 });

    expectOnlyInvalidField(error, 'price', 'user defined');
    expect(error.errors.price.message).toBe(
      'price must be a positive finite number'
    );
  });

  test('W10D4-AUTO-048: rejects an infinite price', async () => {
    const error = await getValidationError({
      ...validProduct,
      price: Infinity
    });

    expectOnlyInvalidField(error, 'price', 'user defined');
    expect(error.errors.price.message).toBe(
      'price must be a positive finite number'
    );
  });

  test('W10D4-AUTO-049: rejects a fractional quantity', async () => {
    const error = await getValidationError({ ...validProduct, quantity: 1.5 });

    expectOnlyInvalidField(error, 'quantity', 'user defined');
    expect(error.errors.quantity.message).toBe(
      'quantity must be a non-negative safe integer'
    );
  });

  test('W10D4-AUTO-050: rejects a negative quantity', async () => {
    const error = await getValidationError({ ...validProduct, quantity: -1 });

    expectOnlyInvalidField(error, 'quantity', 'user defined');
    expect(error.errors.quantity.message).toBe(
      'quantity must be a non-negative safe integer'
    );
  });

  test('W10D4-AUTO-051: rejects a quantity greater than Number.MAX_SAFE_INTEGER', async () => {
    const error = await getValidationError({
      ...validProduct,
      quantity: Number.MAX_SAFE_INTEGER + 1
    });

    expectOnlyInvalidField(error, 'quantity', 'user defined');
    expect(error.errors.quantity.message).toBe(
      'quantity must be a non-negative safe integer'
    );
  });

  test('W10D4-AUTO-052: passes when discount is omitted', async () => {
    const product = new Product(productWithout('discount'));

    await expect(product.validate()).resolves.toBeUndefined();
    expect(product.discount).toBeUndefined();
  });

  test('W10D4-AUTO-053: rejects a discount greater than 100', async () => {
    const error = await getValidationError({ ...validProduct, discount: 101 });

    expectOnlyInvalidField(error, 'discount', 'user defined');
    expect(error.errors.discount.message).toBe(
      'discount must be between 0 and 100'
    );
  });

  // Checks the schema declaration only. It does not prove that the index
  // exists in Atlas or that MongoDB enforces uniqueness.
  test('W10D4-AUTO-054: declares a Product ID unique index in the schema metadata', () => {
    const idIndex = Product.schema
      .indexes()
      .find(([fields]) => Object.keys(fields).length === 1 && fields.id === 1);

    expect(idIndex).toBeDefined();

    const [, options] = idIndex;
    expect(options.unique).toBe(true);
  });

  test('W10D4-AUTO-055: accepts a price of 0.01', async () => {
    const product = new Product({ ...validProduct, price: 0.01 });

    await expect(product.validate()).resolves.toBeUndefined();

    expect(product.price).toBe(0.01);
  });

  test('W10D4-AUTO-056: accepts a quantity of 0', async () => {
    const product = new Product({ ...validProduct, quantity: 0 });

    await expect(product.validate()).resolves.toBeUndefined();

    expect(product.quantity).toBe(0);
  });

  test('W10D4-AUTO-057: accepts a quantity of MAX_SAFE_INTEGER', async () => {
    const product = new Product({
      ...validProduct,
      quantity: Number.MAX_SAFE_INTEGER
    });

    await expect(product.validate()).resolves.toBeUndefined();

    expect(product.quantity).toBe(Number.MAX_SAFE_INTEGER);
  });

  test('W10D4-AUTO-058: accepts a discount of 0', async () => {
    const product = new Product({ ...validProduct, discount: 0 });

    await expect(product.validate()).resolves.toBeUndefined();

    expect(product.discount).toBe(0);
  });

  test('W10D4-AUTO-059: accepts a discount of 100', async () => {
    const product = new Product({ ...validProduct, discount: 100 });

    await expect(product.validate()).resolves.toBeUndefined();

    expect(product.discount).toBe(100);
  });

  test('W10D4-AUTO-060: rejects a discount of -1', async () => {
    const error = await getValidationError({ ...validProduct, discount: -1 });

    expectOnlyInvalidField(error, 'discount', 'user defined');
    expect(error.errors.discount.message).toBe(
      'discount must be between 0 and 100'
    );
  });

  test('W10D4-AUTO-061: trims spaces around the Product ID', async () => {
    const product = new Product({ ...validProduct, id: '   p101  ' });

    await expect(product.validate()).resolves.toBeUndefined();

    expect(product.id).toBe('p101');
  });
});
