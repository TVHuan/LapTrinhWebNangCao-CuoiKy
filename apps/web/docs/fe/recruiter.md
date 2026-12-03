# Recruiter Area (`T02–T06`)

## Routes

- `/{locale}/recruiter` — Dashboard (`GET /recruiter/stats`, `GET /recruiter/company`), dynamic-imported `StatusBarChart`.
- `/{locale}/recruiter/company` — Company profile (`GET/PUT /recruiter/company`, `POST /recruiter/company/logo`), status banner (`PENDING`/`APPROVED`/`REJECTED`), local draft for unapproved companies, confirmation before dropping English translation.
- `/{locale}/recruiter/jobs` — Server-paginated job list with status tabs (`DRAFT`/`PUBLISHED`/`CLOSED`), separate `isHidden` badge, close/reopen/delete actions.
- `/{locale}/recruiter/jobs/new`, `/{locale}/recruiter/jobs/[id]/edit` — Bilingual form, live `jobPublishBlockers` checklist, safe `MarkdownPreview`, skills selector.
- `/{locale}/recruiter/jobs/[id]/applications`, `/{locale}/recruiter/applications/[id]` — Server-paginated applicants, snapshot profile view, fresh CV signed URL (`GET /files/cvs/:id`), `allowedTransitions` actions with 409 refresh handling, append-only internal notes.

## Security & Server Checks

- Protected by `src/app/[locale]/(backoffice)/recruiter/layout.tsx` (`requireBackofficeUser(locale, [Role.RECRUITER])`) and `assertBackofficeRole` in every Server Action.
