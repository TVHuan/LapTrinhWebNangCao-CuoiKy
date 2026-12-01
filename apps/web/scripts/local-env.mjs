import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import path from 'node:path';

// Match Next's development file precedence; never log credentials.
export function readWebEnv(root) {
  const env = {};
  for (const name of ['.env', '.env.development', '.env.local', '.env.development.local']) {
    const file = path.join(root, 'apps/web', name);
    if (existsSync(file)) Object.assign(env, parseEnv(readFileSync(file, 'utf8')));
  }
  return { ...env, ...process.env };
}
