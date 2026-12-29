import mongoose from 'mongoose';

import {
  isValidPrice,
  isValidQuantity
} from '../validators/productValidation.js';

const productSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },

    name: {
      type: String,
      required: true,
      trim: true
    },

    category: {
      type: String,
      required: true,
      trim: true
    },

    price: {
      type: Number,
      required: true,
      validate: {
        validator: isValidPrice,
        message: 'price must be a positive finite number'
      }
    },

    quantity: {
      type: Number,
      required: true,
      validate: {
        validator: isValidQuantity,
        message: 'quantity must be a non-negative safe integer'
      }
    },

    discount: {
      type: Number,
      validate: {
        validator: value =>
          Number.isFinite(value) && value >= 0 && value <= 100,
        message: 'discount must be between 0 and 100'
      }
    }
  },
  {
    id: false,
    collection: 'products'
  }
);

const Product = mongoose.model('Product', productSchema);

export default Product;
