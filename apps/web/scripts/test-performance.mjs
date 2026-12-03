import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const web = fileURLToPath(new URL('..', import.meta.url));
const require = createRequire(new URL('../package.json', import.meta.url));
const cli = path.join(path.dirname(require.resolve('vitest/package.json')), 'vitest.mjs');
const child = spawn(process.execPath, [cli, 'run', 'tests/public/large-list.test.tsx'], {
  cwd: web,
  stdio: 'inherit',
  env: {
    ...process.env,
    FE_PROFILE_REPORT: path.resolve(web, '../../docs/fe/evidence/list-profiler.json'),
  },
});
child.on('error', (error) => {
  console.error(error.message);
  process.exitCode = 1;
});
child.on('exit', (code) => {
  process.exitCode = code ?? 1;
});
