import React from 'react';
import { createRoot } from 'react-dom/client';
import ApiCatalogueContent from '../ApiCatalogueContent';
import { CartProvider } from '../context/CartContext';
import '../../src/index.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {/* TODO 1:
        Wrap ApiCatalogueContent in CartProvider.
    */}
    <CartProvider>
      <ApiCatalogueContent />
    </CartProvider>

    {/* TODO 2:
        Render ApiCatalogueContent inside the provider.
    */}
  </React.StrictMode>
);
