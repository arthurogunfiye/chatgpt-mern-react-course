import { randomUUID } from 'node:crypto';
import express from 'express';
import { products } from '../data/products.js';

const router = express.Router();

router.get('/', (req, res) => {
  const category = req.query.category;
  if (!category) return res.json({ data: products, count: products.length });

  const matchingProducts = products.filter(
    product => product.category === category
  );

  res.status(200).json({
    data: matchingProducts,
    count: matchingProducts.length
  });
});

router.get('/:id', (req, res) => {
  const { id } = req.params;

  const requestedProduct = products.find(product => product.id === id);

  if (!requestedProduct) {
    return res.status(404).json({
      error: 'PRODUCT_NOT_FOUND',
      message: `Product with ID ${id} not found`
    });
  }

  res.status(200).json({
    message: `Product with id ${id} retrieved successfully`,
    data: requestedProduct
  });
});

router.post('/', (req, res) => {
  const { name, category, price, quantity } = req.body ?? {};

  if (typeof name !== 'string' || name.trim() === '') {
    return res.status(400).json({
      error: 'INVALID_PRODUCT',
      message: 'Invalid product information'
    });
  }

  if (typeof category !== 'string' || category.trim() === '') {
    return res.status(400).json({
      error: 'INVALID_PRODUCT',
      message: 'Invalid product information'
    });
  }

  if (price <= 0 || !Number.isFinite(price)) {
    return res.status(400).json({
      error: 'INVALID_PRODUCT',
      message: 'Invalid product information'
    });
  }

  if (
    quantity < 0 ||
    !Number.isFinite(quantity) ||
    !Number.isSafeInteger(quantity)
  ) {
    return res.status(400).json({
      error: 'INVALID_PRODUCT',
      message: 'Invalid product information'
    });
  }

  const newProduct = {
    id: randomUUID(),
    name: name.trim(),
    category: category.trim(),
    price,
    quantity
  };

  products.push(newProduct);

  res.status(201).json({
    message: 'Product created successfully',
    data: newProduct
  });
});

router.patch('/:id', (req, res) => {
  const { id } = req.params;

  const requestedProduct = products.find(product => product.id === id);

  if (!requestedProduct) {
    return res.status(404).json({
      error: 'PRODUCT_NOT_FOUND',
      message: `Product with ID ${id} not found`
    });
  }

  const reqBody = req.body ?? {};

  const reqBodyKeys = Object.keys(reqBody);

  const hasUnsupportedKey = reqBodyKeys.some(key => key !== 'quantity');

  if (hasUnsupportedKey) {
    return res.status(400).json({
      error: 'INVALID_PATCH_FIELDS',
      message: 'Only quantity can be updated'
    });
  }

  const { quantity } = reqBody;

  if (!Number.isSafeInteger(quantity) || quantity < 0) {
    return res.status(400).json({
      error: 'INVALID_QUANTITY',
      message: 'quantity must be a non-negative safe integer'
    });
  }

  requestedProduct.quantity = quantity;

  res.status(200).json({
    message: 'Product quantity updated successfully',
    data: requestedProduct
  });
});

router.delete('/:id', (req, res) => {
  const { id } = req.params;

  const index = products.findIndex(product => product.id === id);

  if (index === -1) {
    return res.status(404).json({
      error: 'PRODUCT_NOT_FOUND',
      message: `Product with ID ${id} not found`
    });
  }

  products.splice(index, 1);

  res.sendStatus(204);
});

export default router;
