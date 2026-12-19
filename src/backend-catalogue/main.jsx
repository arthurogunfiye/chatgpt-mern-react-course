import React from 'react';
import { createRoot } from 'react-dom/client';
import BackendCatalogueContent from '../BackendCatalogueContent';
import '../../src/index.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BackendCatalogueContent />
  </React.StrictMode>
);
