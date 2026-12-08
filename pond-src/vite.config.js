import { defineConfig } from 'vite';
// The page sits at /pond/ on happybirthdaymahhh.com and borrows the 2D site's scripts and art from the site root
// (its index.html carries <base href="../">), so built files are linked with absolute /pond/ paths.
export default defineConfig({
  base: '/pond/',
  resolve: { alias: [{ find: /^three$/, replacement: 'three/webgpu' }] },
  build: { outDir: '../pond', emptyOutDir: true, target: 'es2022', minify: !process.env.DEBUG, chunkSizeWarningLimit: 2500 },
  server: { port: 5198 }
});
