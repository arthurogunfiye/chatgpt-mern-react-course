import express from 'express';
import productsRouter from './routes/products.js';

const app = express();

app.use((req, res, next) => {
  console.log(`Request Method: ${req.method}, Request Path: ${req.path}`);
  next();
});

app.use(express.json());

app.use('/api/products', productsRouter);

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

app.use((req, res) => {
  res.status(404).json({
    error: 'ROUTE_NOT_FOUND',
    message: `Cannot ${req.method} ${req.path}`
  });
});

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'INVALID_JSON',
      message: 'Malformed JSON request body'
    });
  }
  next(err);
});

export default app;
