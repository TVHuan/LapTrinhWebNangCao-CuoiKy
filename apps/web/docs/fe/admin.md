# Admin Area (`T07`)

## Routes & APIs

- `/{locale}/admin` (`GET /admin/stats?days=...`) — Distinguishes all-time metrics (`jobsByStatus`, `applicationsByStatus`, `pendingCompanies`) from date-range metrics (`applicationsPerDay`, `topCompanies`).
- `/{locale}/admin/companies` (`GET /admin/companies`, `POST /admin/companies/:id/approve`, `POST /admin/companies/:id/reject`) — Detail modal, approve/reject with mandatory reason.
- `/{locale}/admin/jobs` (`GET /admin/jobs`, `POST /admin/jobs/:id/hide`, `POST /admin/jobs/:id/unhide`) — Dual axis (`status` + `isHidden`), hide with mandatory reason.
- `/{locale}/admin/users` (`GET /admin/users`, `POST /admin/users/:id/lock`, `POST /admin/users/:id/unlock`) — Role/status filters, self-lock prevention in UI and Server Action.

## Security

- Protected by `src/app/[locale]/(backoffice)/admin/layout.tsx` (`requireBackofficeUser(locale, [Role.ADMIN])`) and `assertBackofficeRole` in every Server Action.
