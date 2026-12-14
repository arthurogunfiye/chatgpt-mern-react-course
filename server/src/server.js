import express from 'express';

const app = express();
const PORT = 4000;

const products = [
  {
    id: 'p101',
    name: 'Gaming Mouse',
    category: 'accessories',
    price: 48,
    quantity: 2
  },
  {
    id: 'p102',
    name: 'Keyboard',
    category: 'accessories',
    price: 30,
    quantity: 10
  },
  {
    id: 'p103',
    name: 'Monitor',
    category: 'displays',
    price: 100,
    quantity: 8
  }
];

app.use((req, res, next) => {
  console.log(`Request Method: ${req.method}, Request Path: ${req.path}`);
  next();
});

app.use(express.json());

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'mystore-api'
  });
});

app.get('/api/info', (req, res) => {
  res.status(200).json({
    name: 'MyStore API',
    version: '1.0.0',
    environment: 'development'
  });
});

app.get('/api/products', (req, res) => {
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

app.get('/api/products/:id', (req, res) => {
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

app.post('/api/echo', (req, res) => {
  const message = req.body?.message;

  if (typeof message !== 'string' || message.trim() === '') {
    return res.status(400).json({
      error: 'INVALID_MESSAGE',
      message: 'message must be a non-empty string'
    });
  }

  res.status(200).json({
    echo: message.trim()
  });
});

app.listen(PORT, () => {
  console.log(`MyStore API running at http://localhost:${PORT}`);
});
