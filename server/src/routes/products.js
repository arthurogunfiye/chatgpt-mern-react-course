import express from 'express';
import {
  createProduct,
  deleteProductById,
  findProductById,
  listProducts,
  updateProductQuantity
} from '../repositories/productRepository.js';
import assertCatalogueIdentity from '../validators/assertCatalogueIdentity.js';
import {
  isValidQuantity,
  validateProductInput
} from '../validators/productValidation.js';

const router = express.Router();

router.use(async (req, res, next) => {
  assertCatalogueIdentity(await listProducts());
  next();
});

router.get('/', async (req, res) => {
  const category = req.query.category;

  const matchingProducts = await listProducts(category);

  res.status(200).json({
    data: matchingProducts,
    count: matchingProducts.length
  });
});

router.get('/:id', async (req, res) => {
  const { id } = req.params;

  const requestedProduct = await findProductById(id);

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

router.post('/validate', (req, res) => {
  const errors = validateProductInput(req.body);

  if (errors.length > 0) {
    return res.status(422).json({
      valid: false,
      errors
    });
  }

  res.status(200).json({
    valid: true,
    errors: []
  });
});

router.post('/', (req, res) => {
  const { name, category, price, quantity } = req.body ?? {};

  const errors = validateProductInput(req.body);

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'INVALID_PRODUCT',
      message: 'Invalid product information'
    });
  }

  const newProduct = {
    name: name.trim(),
    category: category.trim(),
    price,
    quantity
  };

  const createdProduct = createProduct(newProduct);

  res.status(201).json({
    message: 'Product created successfully',
    data: createdProduct
  });
});

router.patch('/:id', async (req, res) => {
  const { id } = req.params;

  const requestedProduct = await findProductById(id);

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

  if (!isValidQuantity(quantity)) {
    return res.status(400).json({
      error: 'INVALID_QUANTITY',
      message: 'quantity must be a non-negative safe integer'
    });
  }

  const updatedProduct = updateProductQuantity(id, quantity);

  res.status(200).json({
    message: 'Product quantity updated successfully',
    data: updatedProduct
  });
});

router.delete('/:id', (req, res) => {
  const { id } = req.params;

  const deletedProduct = deleteProductById(id);

  if (deletedProduct === null) {
    return res.status(404).json({
      error: 'PRODUCT_NOT_FOUND',
      message: `Product with ID ${id} not found`
    });
  }

  res.sendStatus(204);
});

export default router;
