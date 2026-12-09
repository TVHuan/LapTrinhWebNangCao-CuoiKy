import { z } from 'zod';
import { ApplicationStatus } from '../enums/enums';
import { paginationQuerySchema } from './pagination.schema';

export const COVER_LETTER_MAX = 3000;

/** `POST /jobs/:jobId/applications`. CV bắt buộc; frontend chọn sẵn CV mặc định. */
export const applySchema = z.object({
  cvFileId: z.uuid(),
  coverLetter: z
    .string()
    .trim()
    .max(COVER_LETTER_MAX)
    .transform((value) => value || null)
    .nullish(),
});
export type ApplyInput = z.infer<typeof applySchema>;

/** `GET /me/applications`: lọc theo trạng thái, phân trang. */
export const myApplicationsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(Object.values(ApplicationStatus)).optional(),
});
export type MyApplicationsQuery = z.infer<typeof myApplicationsQuerySchema>;

export const STATUS_NOTE_MAX = 500;

export const INTERVIEW_MODES = ['ONSITE', 'ONLINE'] as const;
export type InterviewMode = (typeof INTERVIEW_MODES)[number];
export const INTERVIEW_LOCATION_MAX = 300;

/**
 * Lịch phỏng vấn gửi kèm khi chuyển đơn sang INTERVIEW: thời điểm (ISO có múi giờ, phải ở tương
 * lai), hình thức và địa điểm (trực tiếp) hoặc link họp (online).
 */
export const interviewScheduleSchema = z
  .object({
    at: z.iso.datetime({ offset: true }),
    mode: z.enum(INTERVIEW_MODES),
    location: z.string().trim().min(2).max(INTERVIEW_LOCATION_MAX),
  })
  .refine((value) => Date.parse(value.at) > Date.now(), {
    path: ['at'],
    message: 'Interview time must be in the future',
  })
  .refine((value) => value.mode !== 'ONLINE' || /^https?:\/\/\S+$/i.test(value.location), {
    path: ['location'],
    message: 'Online interviews need a meeting link (http/https)',
  });
export type InterviewSchedule = z.infer<typeof interviewScheduleSchema>;

/**
 * `PATCH /recruiter/applications/:id/status`. `note` ghi vào lịch sử và ứng viên cũng thấy
 * (vd "Mời phỏng vấn 9h thứ Hai"); ghi chú chỉ nhà tuyển dụng thấy là ghi chú nội bộ, endpoint riêng.
 */
export const changeApplicationStatusSchema = z
  .object({
    to: z.enum(Object.values(ApplicationStatus)),
    note: z
      .string()
      .trim()
      .max(STATUS_NOTE_MAX)
      .transform((value) => value || null)
      .nullish(),
    /** Chỉ dùng khi `to` là INTERVIEW. */
    interview: interviewScheduleSchema.nullish(),
  })
  .refine((value) => !value.interview || value.to === ApplicationStatus.INTERVIEW, {
    path: ['interview'],
    message: 'Interview schedule is only allowed when moving to INTERVIEW',
  });
export type ChangeApplicationStatusInput = z.infer<typeof changeApplicationStatusSchema>;

/** `GET /recruiter/jobs/:id/applications`: lọc theo trạng thái, phân trang. */
export const recruiterApplicationsQuerySchema = myApplicationsQuerySchema;
export type RecruiterApplicationsQuery = z.infer<typeof recruiterApplicationsQuerySchema>;

/** `GET /recruiter/applications`: mọi đơn của công ty; lọc theo tin, trạng thái, tên/email ứng viên. */
export const companyApplicationsQuerySchema = recruiterApplicationsQuerySchema.extend({
  jobId: z.uuid().optional(),
  keyword: z
    .string()
    .trim()
    .max(100)
    .transform((value) => value || undefined)
    .optional(),
});
export type CompanyApplicationsQuery = z.infer<typeof companyApplicationsQuerySchema>;

export const APPLICATION_NOTE_MAX = 2000;

/** `POST /recruiter/applications/:id/notes`: ghi chú nội bộ, ứng viên không bao giờ thấy. */
export const createApplicationNoteSchema = z.object({
  content: z.string().trim().min(1).max(APPLICATION_NOTE_MAX),
});
export type CreateApplicationNoteInput = z.infer<typeof createApplicationNoteSchema>;
