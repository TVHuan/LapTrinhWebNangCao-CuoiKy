import { defineConfig } from 'vitest/config';

import react from '@vitejs/plugin-react';

import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const rootDir = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],

  resolve: {
    alias: {
      '@': resolve(rootDir, 'src'),
    },
  },

  test: {
    environment: 'jsdom',
    globals: true,

    setupFiles: ['./tests/setup.ts'],

    include: ['tests/**/*.test.{ts,tsx}'],

    coverage: {
      provider: 'v8',

      reporter: ['text', 'html'],

      include: ['src/hooks/**/*.ts', 'src/lib/api/api-error.ts', 'src/lib/permissions.ts'],

      thresholds: {
        lines: 50,
        functions: 50,
        branches: 50,
        statements: 50,
      },
    },
  },
});
