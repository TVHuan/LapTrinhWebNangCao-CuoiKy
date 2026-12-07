// Manual local-only production server used by verify-performance.mjs.
// Requires `npm run build -w @ltwnc/web` with the local audit environment.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const web = fileURLToPath(new URL('..', import.meta.url));
const require = createRequire(new URL('../package.json', import.meta.url));
const cli = path.join(path.dirname(require.resolve('next/package.json')), 'dist/bin/next');
const child = spawn(process.execPath, [cli, 'start', '--hostname', '127.0.0.1', '--port', '3010'], {
  cwd: web,
  stdio: 'inherit',
  windowsHide: true,
  env: {
    ...process.env,
    API_URL: 'http://127.0.0.1:4100/api/v1',
    NEXT_PUBLIC_API_URL: 'http://127.0.0.1:4100/api/v1',
    NEXT_PUBLIC_APP_URL: 'http://localhost:3010',
    AUTH_URL: 'http://localhost:3010',
    AUTH_SECRET: 'local-performance-audit-auth-secret-01234567890123456789',
    REVALIDATE_SECRET: 'local-revalidate-audit-secret',
    AUTH_GOOGLE_ID: '',
    AUTH_GOOGLE_SECRET: '',
  },
});
child.on('error', (error) => {
  console.error(error.message);
  process.exitCode = 1;
});
child.on('exit', (code) => {
  process.exitCode = code ?? 1;
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
