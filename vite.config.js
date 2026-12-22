import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import localAnalyticsApi from './server/analytics/local-api-plugin.js';

export default defineConfig(({ mode }) => {
  // Local API handlers use process.env just like Vercel Functions. Real environment
  // variables win; .env files are convenient for local server-only secrets.
  const fileEnv = loadEnv(mode, process.cwd(), '');
  for (const [key, value] of Object.entries(fileEnv)) {
    if (process.env[key] === undefined) process.env[key] = value;
  }

  return {
    plugins: [react(), localAnalyticsApi()],
    server: {
      host: '0.0.0.0',
      allowedHosts: true,
    },
    preview: {
      host: '0.0.0.0',
      allowedHosts: true,
    },
    build: {
      // Keep WebKit fallbacks in the production CSS for older iOS Safari.
      cssTarget: ['safari14', 'ios14'],
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'three',
                test: /node_modules[\\/]three[\\/]/,
                maxSize: 500 * 1024,
              },
            ],
          },
        },
      },
    },
  };
});
