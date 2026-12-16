import { defineConfig } from 'vite';

// Bundles src/preview/edge.ts, with everything it uses, into the one file that Netlify runs in
// front of the public pages (US-0111). Run by `npm run build`.
export default defineConfig({
  publicDir: false,
  build: {
    outDir: 'netlify/edge-functions',
    target: 'es2022',
    lib: {
      entry: 'src/preview/edge.ts',
      formats: ['es'],
      fileName: () => 'link-preview.js',
    },
  },
});
