import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import "./main.css";

import App from './App.jsx';
import { AuthProvider } from "./context/AuthContext";
import { OfflineProvider } from "./context/OfflineContext";

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <OfflineProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </OfflineProvider>
  </StrictMode>
);
