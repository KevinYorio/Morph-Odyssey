import { defineConfig } from 'vitest/config';

export default defineConfig({
  appType: 'spa',
  build: {
    target: 'es2022',
    sourcemap: true,
  },
  server: {
    strictPort: true,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
