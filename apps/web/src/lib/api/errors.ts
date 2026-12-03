import type { ApiErrorDetail } from '@ltwnc/shared';

export class ApiRequestError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public details: ApiErrorDetail[] | null = null,
    public requestId?: string,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}
export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Không thể thực hiện yêu cầu / Request failed';
}
