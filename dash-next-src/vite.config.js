import { defineConfig } from 'vite';
export default defineConfig({
  base: './',
  resolve: { alias: [{ find: /^three$/, replacement: 'three/webgpu' }] },
  build: { outDir: '../dash-next', emptyOutDir: true, target: 'es2022', minify: !process.env.DEBUG, chunkSizeWarningLimit: 2000 },
  server: { port: 5199 }
});
