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

    // Form tests type many fields with jsdom; under the full monorepo check (api + web
    // in parallel) a single test can pass 5s without being wrong. 15s keeps real hangs visible.
    testTimeout: 30_000,

    include: ['tests/**/*.test.{ts,tsx}'],

    coverage: {
      provider: 'v8',

      reporter: ['text', 'html'],

      include: [
        'src/hooks/**/*.ts',
        'src/auth.ts',
        'src/lib/api/{api-error,server,errors}.ts',
        'src/lib/{permissions,routes,seo,revalidate}.ts',
        'src/lib/auth/require-user.ts',
        'src/features/public/query.ts',
        'src/features/candidate/{actions,profile-draft,validation,job-context}.ts',
        'src/features/candidate/{profile-editor,job-actions,action-form}.tsx',
        'src/features/account/actions.ts',
        'src/features/account/account-form.tsx',
        'src/features/auth/components/auth-form.tsx',
        'src/store/slices/profile-draft-slice.ts',
        'src/features/{recruiter,admin,notifications}/**/*.{ts,tsx}',
        'src/components/{ui,backoffice}/**/*.{ts,tsx}',
        'src/components/layouts/backoffice/**/*.tsx',
      ],

      thresholds: {
        lines: 50,
        functions: 50,
        branches: 50,
        statements: 50,
      },
    },
  },
});
