// A header/navigation import must never initialize Zod or all validation schemas.
jest.mock('zod', () => {
  throw new Error('Validation entered the lightweight client entry');
});
import { Role, NotificationType, ErrorCode, CV_MAX_BYTES, profileCompletion } from './client';

it('loads browser runtime values without loading the validation graph', () => {
  expect(Role.CANDIDATE).toBe('CANDIDATE');
  expect(NotificationType.NEW_APPLICATION).toBe('NEW_APPLICATION');
  expect(ErrorCode.NOT_FOUND).toBe('NOT_FOUND');
  expect(CV_MAX_BYTES).toBe(5 * 1024 * 1024);
  expect(profileCompletion([]).canApply).toBe(false);
});
