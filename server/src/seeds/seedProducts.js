import Product from '../models/Product.js';
import assertCatalogueIdentity from '../validators/assertCatalogueIdentity.js';
import { validateProductInput } from '../validators/productValidation.js';

export async function prepareSeedOperations(catalogue) {
  assertCatalogueIdentity(catalogue);

  if (catalogue.length === 0) {
    throw new Error('Seed catalogue must not be empty');
  }

  const operations = [];

  for (const seedProduct of catalogue) {
    if (seedProduct.id !== seedProduct.id.trim()) {
      throw new Error(
        `Seed product ID must not contain surrounding whitespace: ${seedProduct.id}`
      );
    }

    const errors = validateProductInput(seedProduct);

    if (errors.length > 0) {
      const messages = errors.map(error => error.message).join('; ');

      throw new Error(`Invalid seed product ${seedProduct.id}: ${messages}`);
    }

    if (
      seedProduct.discount !== undefined &&
      !Number.isFinite(seedProduct.discount)
    ) {
      throw new Error(`Invalid discount for seed product ${seedProduct.id}`);
    }

    const document = new Product(seedProduct);

    await document.validate();

    const productData = {
      id: document.id,
      name: document.name,
      category: document.category,
      price: document.price,
      quantity: document.quantity
    };

    if (document.discount !== undefined) {
      productData.discount = document.discount;
    }

    operations.push({
      updateOne: {
        filter: { id: document.id },
        update: {
          $setOnInsert: productData
        },
        upsert: true
      }
    });
  }

  return operations;
}

export async function seedProducts(catalogue) {
  const operations = await prepareSeedOperations(catalogue);

  await Product.init();

  const result = await Product.bulkWrite(operations, { ordered: true });

  return {
    requested: operations.length,
    inserted: result.upsertedCount,
    existing: result.matchedCount,
    modified: result.modifiedCount
  };
}
