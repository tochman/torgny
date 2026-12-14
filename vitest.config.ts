import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'supabase/functions/_shared/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/main.tsx', 'src/test/**', '**/*.test.*', 'src/vite-env.d.ts'],
      reporter: ['text', 'html', 'json-summary'],
      // NFR1: 80% line coverage floor. Never lower this to make a run pass.
      thresholds: {
        lines: 80,
      },
    },
  },
});
