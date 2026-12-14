import app from './app.js';
import productsRouter from './routes/products.js';

const PORT = 4000;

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

app.listen(PORT, () => {
  console.log(`MyStore API running at http://localhost:${PORT}`);
});
