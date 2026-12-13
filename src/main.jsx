/* Starts the app: its stylesheets, in order (the order matters), and React drawing App in #root
   (index.html). */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './css/theme.css';
import './css/allControls.css';
import './css/topBar.css';
import './css/categoryChips.css';
import './css/productCards.css';
import './css/floatingButtons.css';
import './css/allWindows.css';
import './css/productWindow.css';
import './css/listWindow.css';
import './css/toast.css';
import './css/settingsWindow.css';
import './css/messageWindow.css';
import { App } from './ui/App.jsx';

createRoot(/** @type {HTMLElement} */ (document.getElementById('root'))).render(
  <StrictMode>
    <App />
  </StrictMode>
);
