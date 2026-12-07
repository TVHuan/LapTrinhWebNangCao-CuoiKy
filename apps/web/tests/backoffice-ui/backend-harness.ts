import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { vi } from 'vitest';

import type { UserRole } from '@ltwnc/shared';

/**
 * Test harness for server actions that go through the real `api-client`.
 * Each test file still has to `vi.mock('server-only')`, `vi.mock('@/auth')` and
 * `vi.mock('next/cache')` itself (vi.mock is hoisted per file).
 */

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export function errorResponse(statusCode: number, code: string, message = code): Response {
  return jsonResponse({ statusCode, code, message, details: null, requestId: 'req-1' }, statusCode);
}

export interface RecordedCall {
  path: string;
  method: string;
  headers: Headers;
  body: unknown;
}

export type RouteHandler = (call: RecordedCall) => Response | Promise<Response>;

/**
 * Installs a fake backend. `/auth/me` answers with a user of the given role; every other
 * request is delegated to `handler`. Returns the list of recorded non-`/auth/me` calls.
 */
export function installBackend(role: UserRole | null, handler: RouteHandler, userId = 'user-1') {
  const calls: RecordedCall[] = [];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = new URL(String(input));
    url.searchParams.delete('lang');
    const path = url.pathname.replace(/^\/api\/v1/, '') + url.search;
    const headers = new Headers(init.headers);
    const rawBody = init.body;
    const body =
      typeof rawBody === 'string' ? (JSON.parse(rawBody) as unknown) : (rawBody ?? undefined);
    const call: RecordedCall = { path, method: init.method ?? 'GET', headers, body };

    if (path === '/auth/me') {
      if (!role) return errorResponse(401, 'AUTH_TOKEN_INVALID');
      return jsonResponse({
        success: true,
        data: { id: userId, email: 'me@example.com', name: 'Me', role },
      });
    }
    calls.push(call);
    return handler(call);
  });
  vi.stubGlobal('fetch', fetchMock);
  return { calls, fetchMock };
}

export const okData = (data: unknown) => jsonResponse({ success: true, data });

interface OpenApiDoc {
  paths: Record<string, Record<string, unknown>>;
}

let openApiCache: OpenApiDoc | null = null;

function loadOpenApi(): OpenApiDoc {
  if (!openApiCache) {
    // Vitest may run from the repo root or from apps/web.
    const file = [
      resolve(process.cwd(), '../api/openapi.json'),
      resolve(process.cwd(), 'apps/api/openapi.json'),
    ].find((candidate) => existsSync(candidate));
    if (!file) throw new Error('apps/api/openapi.json not found');
    openApiCache = JSON.parse(readFileSync(file, 'utf8')) as OpenApiDoc;
  }
  return openApiCache;
}

/**
 * Returns the OpenAPI operation (`PATCH /admin/jobs/{id}/hide`) that a recorded call matches,
 * or null when the backend contract (apps/api/openapi.json) has no such method + path.
 */
export function matchOpenApi(call: Pick<RecordedCall, 'method' | 'path'>): string | null {
  const pathname = call.path.split('?')[0];
  const method = call.method.toLowerCase();
  for (const [template, operations] of Object.entries(loadOpenApi().paths)) {
    const route = template.replace(/^\/api\/v1/, '');
    const pattern = new RegExp(`^${route.replace(/\{[^}]+\}/g, '[^/]+')}$`);
    if (pattern.test(pathname) && method in operations) {
      return `${call.method.toUpperCase()} ${route}`;
    }
  }
  return null;
}
