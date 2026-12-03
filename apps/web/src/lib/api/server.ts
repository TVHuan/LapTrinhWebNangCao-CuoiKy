import 'server-only';
import type { ApiError, ApiSuccess, Paginated } from '@ltwnc/shared';
import { ApiRequestError } from './errors';

export type ApiOptions = {
  method?: string;
  body?: unknown;
  token?: string;
  locale?: string;
  revalidate?: number;
  tags?: string[];
};
export async function apiRequest<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const url = new URL(`${process.env.API_URL ?? 'http://localhost:4000/api/v1'}${path}`);
  if (options.locale) url.searchParams.set('lang', options.locale);
  const multipart = options.body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? 'GET',
      headers: {
        Accept: 'application/json',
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
      ...(options.revalidate && !options.token
        ? { next: { revalidate: options.revalidate, tags: options.tags } }
        : { cache: 'no-store' as const }),
      signal: AbortSignal.timeout(15000),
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
      error.code ?? 'REQUEST_FAILED',
      error.message ?? response.statusText,
      error.details ?? null,
      error.requestId,
    );
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
export async function apiData<T>(path: string, options?: ApiOptions): Promise<T> {
  return (await apiRequest<ApiSuccess<T>>(path, options)).data;
}
export async function apiPage<T>(path: string, options?: ApiOptions): Promise<Paginated<T>> {
  return apiRequest<Paginated<T>>(path, options);
}
export async function apiVoid(path: string, options?: ApiOptions): Promise<void> {
  await apiRequest<void>(path, options);
}
