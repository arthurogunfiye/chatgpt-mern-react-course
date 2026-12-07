import React from 'react';
import { createRoot } from 'react-dom/client';
import ApiCatalogueContent from '../ApiCatalogueContent';
import '../../src/index.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ApiCatalogueContent />
  </React.StrictMode>
);
