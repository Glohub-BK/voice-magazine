import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// @ts-expect-error plain ESM module shared with server/serve.mjs
import { engineProxy } from './server/engine-proxy.mjs';

export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [
    react(),
    {
      name: 'voice-magazine-engine-proxy',
      configureServer(server) { server.middlewares.use(engineProxy()); },
      configurePreviewServer(server) { server.middlewares.use(engineProxy()); },
    },
  ],
  server: { host: '127.0.0.1', port: 5181, strictPort: true },
  preview: { host: '127.0.0.1', port: 5181, strictPort: true },
});
