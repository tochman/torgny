import { defineConfig } from 'vitest/config';

// Tests that need a running local Supabase (`supabase start`, which needs Docker). Apart from the
// unit tests, so that those still run anywhere.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['supabase/tests/**/*.integration.test.ts'],
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
