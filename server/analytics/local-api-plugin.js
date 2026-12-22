import track from '../../api/analytics/track.js';
import login from '../../api/admin/login.js';
import logout from '../../api/admin/logout.js';
import session from '../../api/admin/session.js';
import stats from '../../api/admin/stats.js';
import localReset from './local-reset.js';

const routes = new Map([
  ['/api/analytics/track', track],
  ['/api/analytics/reset', localReset],
  ['/api/admin/session', session],
  ['/api/admin/login', login],
  ['/api/admin/logout', logout],
  ['/api/admin/stats', stats],
]);

async function middleware(req, res, next) {
  let pathname;
  try {
    pathname = new URL(req.url, 'http://that4you.local').pathname;
  } catch {
    next();
    return;
  }
  const handler = routes.get(pathname);
  if (!handler) {
    next();
    return;
  }
  await handler(req, res);
}

// Vite uses the exact same serverless handlers locally. This plugin is never
// executed as part of the browser bundle or on a deployed Vercel function.
export default function localAnalyticsApi() {
  return {
    name: 'that4you-local-analytics-api',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}
