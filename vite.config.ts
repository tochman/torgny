import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig({
  // Tailwind CSS v4 with the Torgny tokens in src/styles/app.css (FR1.1).
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
  },
  preview: {
    port: 4173,
    strictPort: true,
    // As in netlify.toml: contributors' pictures come from the function `pictures`, which
    // scripts/articles-stub-server.ts stands in for when Lighthouse is run.
    proxy: {
      '/bilder/': {
        target: 'http://127.0.0.1:54321',
        rewrite: (path) => path.replace(/^\/bilder\//, '/functions/v1/pictures/'),
      },
      // Netlify's image service, which the same script stands in for. Without it the page shows the
      // original picture.
      '/.netlify/images': { target: 'http://127.0.0.1:54321' },
    },
  },
});
