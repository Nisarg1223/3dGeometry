import './siteProtection';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import { finishGoogleLogin } from './api/client';

finishGoogleLogin().then((error) =>
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App googleError={error} />
    </StrictMode>,
  ),
);
