import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Only run the source tests; never the stale compiled copies under dist/.
    include: ['src/**/*.test.ts'],
  },
});
