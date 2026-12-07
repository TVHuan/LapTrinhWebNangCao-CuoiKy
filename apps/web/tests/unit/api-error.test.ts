import { describe, it, expect } from 'vitest';
import { AxiosError, AxiosHeaders } from 'axios';

import { getErrorMessage, isApiErrorResponse } from '@/lib/api/api-error';

describe('isApiErrorResponse', () => {
  it('should accept valid string message', () => {
    expect(
      isApiErrorResponse({
        statusCode: 400,
        code: 'VALIDATION_FAILED',
        message: 'Bad Request',
      }),
    ).toBe(true);
  });

  it('rejects legacy array messages outside the shared contract', () => {
    expect(
      isApiErrorResponse({
        statusCode: 400,
        message: ['Email invalid'],
      }),
    ).toBe(false);
  });

  it('should reject null', () => {
    expect(isApiErrorResponse(null)).toBe(false);
  });

  it('should reject missing statusCode', () => {
    expect(
      isApiErrorResponse({
        message: 'Error',
      }),
    ).toBe(false);
  });

  it('should reject invalid message', () => {
    expect(
      isApiErrorResponse({
        statusCode: 400,
        message: 123,
      }),
    ).toBe(false);
  });
});

describe('getErrorMessage', () => {
  function responseError(data: unknown): AxiosError {
    const error = new AxiosError('Request failed');
    error.response = {
      data,
      status: 400,
      statusText: 'Bad Request',
      headers: {},
      config: { headers: new AxiosHeaders() },
    };
    return error;
  }

  it('uses the backend error message', () => {
    expect(
      getErrorMessage(
        responseError({ statusCode: 400, code: 'VALIDATION_FAILED', message: 'Email invalid' }),
      ),
    ).toBe('Email invalid');
  });

  it('rejects malformed validation envelopes', () => {
    expect(
      getErrorMessage(responseError({ statusCode: 400, message: ['Email', 'Password'] })),
    ).toBe('Request failed');
  });

  it('explains request timeouts', () => {
    expect(getErrorMessage(new AxiosError('timeout', 'ECONNABORTED'))).toBe(
      'Request quá thời gian chờ.',
    );
  });

  it('explains network failures', () => {
    expect(getErrorMessage(new AxiosError('Network Error'))).toBe('Không thể kết nối đến máy chủ.');
  });

  it('falls back to the Error message for unrecognized responses', () => {
    expect(getErrorMessage(responseError({ unexpected: true }))).toBe('Request failed');
  });

  it('preserves regular Error messages', () => {
    expect(getErrorMessage(new Error('Something failed'))).toBe('Something failed');
  });

  it('handles unknown thrown values', () => {
    expect(getErrorMessage(null)).toBe('Đã xảy ra lỗi không xác định.');
  });
});
