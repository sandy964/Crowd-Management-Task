import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const TARGET = 'https://hiring-dev.internal.kloudspot.com';

// Lets you write components in plain .js files that contain JSX.
export default defineConfig({
  plugins: [react({ include: /\.(js|jsx)$/ })],
  esbuild: { loader: 'jsx', include: /src\/.*\.js$/, exclude: [] },
  optimizeDeps: { esbuildOptions: { loader: { '.js': 'jsx' } } },
  server: {
    // Dev-only proxy so the browser never hits CORS problems.
    proxy: {
      '/api': { target: TARGET, changeOrigin: true, secure: true },
      '/socket.io': { target: TARGET, changeOrigin: true, secure: true, ws: true },
    },
  },
});
