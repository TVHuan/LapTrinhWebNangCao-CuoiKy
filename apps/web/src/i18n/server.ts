import 'server-only';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { namespaces } from './config';
import type { Locale } from '@/lib/routes';
export type MessageTree = { [key: string]: string | MessageTree };
export async function getMessages(locale: Locale): Promise<Record<string, MessageTree>> {
  const entries = await Promise.all(
    namespaces.map(async (namespace) => {
      try {
        return [
          namespace,
          JSON.parse(
            await readFile(
              path.join(process.cwd(), 'src', 'messages', locale, `${namespace}.json`),
              'utf8',
            ),
          ) as MessageTree,
        ] as const;
      } catch (error) {
        if (error instanceof Error && 'code' in error && error.code === 'ENOENT')
          return [namespace, {}] as const;
        throw error;
      }
    }),
  );
  return Object.fromEntries(entries);
}
