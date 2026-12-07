import { Logger } from '@nestjs/common';
import type { Request, Response, NextFunction } from 'express';
const logger = new Logger('HTTP');

/** Starts before authentication, so slow/failed guards are included as well. */
export function httpTimingMiddleware(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  const start = performance.now();
  response.once('close', () => {
    const ms = (performance.now() - start).toFixed(1);
    const kind = response.getHeader('content-type')?.toString().includes('text/event-stream')
      ? 'stream'
      : 'request';
    const line = `${request.method} ${request.originalUrl} ${response.statusCode} ${ms}ms ${kind}${response.writableFinished ? '' : ' aborted'} [${request.requestId}]`;
    if (response.statusCode >= 500) logger.error(line);
    else if (response.statusCode >= 400 || (kind === 'request' && Number(ms) > 1000))
      logger.warn(line);
    else logger.log(line);
  });
  next();
}
