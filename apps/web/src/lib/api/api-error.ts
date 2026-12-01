import axios from 'axios';

import type { ApiErrorResponse } from '@/types/api';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.statusCode === 'number' &&
    (typeof value.message === 'string' || Array.isArray(value.message))
  );
}

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data: unknown = error.response?.data;

    if (isApiErrorResponse(data)) {
      return Array.isArray(data.message) ? data.message.join(', ') : data.message;
    }

    if (error.code === 'ECONNABORTED') {
      return 'Request quá thời gian chờ.';
    }

    if (!error.response) {
      return 'Không thể kết nối đến máy chủ.';
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Đã xảy ra lỗi không xác định.';
}
