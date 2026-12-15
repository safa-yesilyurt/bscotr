import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App';
import './styles/main.css';

const rootElement = document.getElementById('root');
const initialData = window.__BSCO_INITIAL_DATA__ || null;
const app = (
  <StrictMode>
    <App initialData={initialData} />
  </StrictMode>
);

if (rootElement.hasChildNodes()) {
  hydrateRoot(rootElement, app);
} else {
  createRoot(rootElement).render(app);
}
