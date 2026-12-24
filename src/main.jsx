import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { TripProvider } from './context/TripContext.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <TripProvider>
      <App />
    </TripProvider>
  </StrictMode>
);
