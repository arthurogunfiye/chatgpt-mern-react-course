import 'dotenv/config';
import mongoose from 'mongoose';
import { connectToDatabase } from '../src/config/database.js';
import { products } from '../src/data/products.js';

try {
  const connection = await connectToDatabase();

  if (connection.name !== 'mystore') {
    throw new Error(
      `Seeding refused: unexpected database "${connection.name}"`
    );
  }

  console.log(`Connected to database: ${connection.name}`);

  const { seedProducts } = await import('../src/seeds/seedProducts.js');

  console.log('Preparing MyStore seed catalogue...');

  const result = await seedProducts(products);

  console.log('Database seeding completed successfully.');
  console.table(result);
} catch (error) {
  console.error('Database seeding failed:', error.message);
  process.exitCode = 1;
} finally {
  try {
    await mongoose.disconnect();
  } catch (error) {
    console.error('Database disconnect failed:', error.message);
    process.exitCode = 1;
  }
}
