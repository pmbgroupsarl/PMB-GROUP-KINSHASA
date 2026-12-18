import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initPwaSyncMonitor } from './lib/pwaSyncQueue';

createRoot(document.getElementById('root')!).render(<App />);

initPwaSyncMonitor();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/service-worker.js', { scope: '/' })
      .then((registration) => {
        if (registration.waiting) {
          registration.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              installing.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });
      })
      .catch(() => {
        // Mode dégradé silencieux si l'environnement bloque les Service Workers
      });
  });
}
