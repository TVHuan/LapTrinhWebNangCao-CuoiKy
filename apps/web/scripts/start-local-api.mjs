// Frontend integration helper: use the existing Nest backend without changing its source.
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const api = path.join(root, 'apps/api');
const env = { ...process.env, ...parseEnv(readFileSync(path.join(api, '.env'), 'utf8')) };
if (env.NODE_ENV === 'production') throw new Error('This helper is for local development only.');
if (!['localhost', '127.0.0.1', '[::1]'].includes(new URL(env.DATABASE_URL).hostname))
  throw new Error('Local helper requires a local PostgreSQL database.');
const missing = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'].filter(
  (key) => !env[key],
);
if (missing.length) {
  for (const key of missing) env[key] = 'local-unconfigured';
  console.log(
    'Cloudinary is not configured. API/database features are available; real file upload/download is unavailable.',
  );
}
const require = createRequire(path.join(api, 'package.json'));
const nest = path.join(path.dirname(require.resolve('@nestjs/cli/package.json')), 'bin/nest.js');
const child = spawn(process.execPath, [nest, 'start', '--watch'], {
  cwd: api,
  env,
  stdio: 'inherit',
});
child.on('exit', (code) => {
  process.exitCode = code ?? 1;
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
