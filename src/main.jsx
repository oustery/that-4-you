import React, { lazy, Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/manrope';
import '@fontsource-variable/cormorant';
import '@fontsource-variable/caveat';
import './styles.css';

const App = lazy(() => import('./App.jsx'));
const Admin = lazy(() => import('./admin/Admin.jsx'));
const isAdminRoute = window.location.pathname.replace(/\/+$/, '') === '/admin';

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
      <Suspense fallback={<div className="route-loading" role="status">Загрузка…</div>}>
        {isAdminRoute ? <Admin /> : <App />}
      </Suspense>
    </React.StrictMode>,
  );

  if (!isAdminRoute) {
    import('./analytics/tracker.js').then(({ trackVisit }) => trackVisit()).catch(() => {});
  }
}

start();
