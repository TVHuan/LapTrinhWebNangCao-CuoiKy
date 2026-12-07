import 'server-only';
import { cache } from 'react';
import { randomUUID } from 'node:crypto';
import { type ApiError, type ApiSuccess, type Paginated } from '@ltwnc/shared';
import { isPaginated } from '@ltwnc/shared/client';
import { ApiRequestError } from './errors';

export type ApiOptions = {
  method?: string;
  body?: unknown;
  token?: string;
  locale?: string;
  revalidate?: number;
  tags?: string[];
  timeoutMs?: number;
};
export const API_BASE_URL =
  process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

async function request<T>(path: string, options: ApiOptions): Promise<T> {
  const url = new URL(`${API_BASE_URL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`);
  if (options.locale) url.searchParams.set('lang', options.locale);
  const multipart = options.body instanceof FormData;
  const cacheable = (options.method ?? 'GET') === 'GET' && !!options.revalidate && !options.token;
  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        // Random headers would change Next's persistent cache key on every read.
        ...(!cacheable && { 'X-Request-Id': randomUUID() }),
        ...(options.locale && { 'Accept-Language': options.locale }),
        ...(options.token && { Authorization: `Bearer ${options.token}` }),
        ...(!multipart && options.body !== undefined && { 'Content-Type': 'application/json' }),
      },
      body:
        options.body === undefined
          ? undefined
          : multipart
            ? (options.body as FormData)
            : JSON.stringify(options.body),
      ...(cacheable
        ? { next: { revalidate: options.revalidate, tags: options.tags } }
        : { cache: 'no-store' as const }),
      signal: AbortSignal.timeout(options.timeoutMs ?? (multipart ? 60_000 : 15_000)),
    });
  } catch {
    throw new ApiRequestError(
      503,
      'NETWORK_ERROR',
      options.locale === 'en'
        ? 'Service unavailable. Please try again.'
        : 'Chưa kết nối được máy chủ. Vui lòng thử lại.',
    );
  }
  if (!response.ok) {
    const error = (await response.json().catch(() => ({}))) as Partial<ApiError>;
    throw new ApiRequestError(
      response.status,
      error.code ?? 'INTERNAL_ERROR',
      error.message ?? response.statusText,
      error.details ?? null,
      error.requestId,
    );
  }
  if (response.status === 204) return undefined as T;
  try {
    return (await response.json()) as T;
  } catch {
    throw new ApiRequestError(502, 'INVALID_RESPONSE', 'Invalid API response');
  }
}
// React cache is scoped to a server render, including errors. Keep deadlines while
// coalescing equal GETs across layouts/pages; never share private data across requests.
const read = cache((path: string, key: string) =>
  request<unknown>(path, JSON.parse(key) as ApiOptions),
);
export async function apiRequest<T>(path: string, options: ApiOptions = {}): Promise<T> {
  if ((options.method ?? 'GET') === 'GET' && options.body === undefined)
    return read(
      path,
      JSON.stringify({
        token: options.token,
        locale: options.locale,
        revalidate: options.revalidate,
        tags: options.tags,
        timeoutMs: options.timeoutMs,
      }),
    ) as Promise<T>;
  return request<T>(path, options);
}
export async function apiData<T>(path: string, options?: ApiOptions): Promise<T> {
  return (await apiRequest<ApiSuccess<T>>(path, options)).data;
}
export async function apiPage<T>(path: string, options?: ApiOptions): Promise<Paginated<T>> {
  const result = await apiRequest<unknown>(path, options);
  if (!isPaginated(result))
    throw new ApiRequestError(502, 'INVALID_RESPONSE', 'Expected paginated API response');
  return result as Paginated<T>;
}
export async function apiVoid(path: string, options?: ApiOptions): Promise<void> {
  await apiRequest<void>(path, options);
}
