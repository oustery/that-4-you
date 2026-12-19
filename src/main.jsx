import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/manrope';
import '@fontsource-variable/cormorant';
import '@fontsource-variable/caveat';
import App from './App.jsx';
import './styles.css';

async function start() {
  const polyfills = [];

  // Load legacy WebKit support only when the browser actually needs it.
  if (typeof window.IntersectionObserver !== 'function') {
    polyfills.push(import('intersection-observer'));
  }
  if (typeof window.ResizeObserver !== 'function') {
    polyfills.push(import('resize-observer-polyfill').then(({ default: ResizeObserverPolyfill }) => {
      window.ResizeObserver = ResizeObserverPolyfill;
    }));
  }

  await Promise.all(polyfills);

  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}

start();
