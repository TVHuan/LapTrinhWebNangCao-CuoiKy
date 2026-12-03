# Notifications & SSE (`T08`)

## Components & Endpoints

- `NotificationBell` (`src/features/notifications/components/notification-bell.tsx`): accepts `{ locale, role?, compact?, initialUnreadCount? }`, lazy-loads recent notifications on open, supports mark-one-read and mark-all-read.
- `/{locale}/notifications`: shared paginated notifications page for all authenticated roles with `All`/`Unread` URL filter.
- `GET /api/notifications/stream` (`src/app/api/notifications/stream/route.ts`): server-authenticated SSE proxy to `/me/notifications/stream` (reads server cookie, never accepts token via query string).
- `useNotificationStream`: maintains a single `EventSource`, reconnects with exponential backoff, and falls back to 30s polling if SSE fails repeatedly.
- `getNotificationHref` (`src/features/notifications/notification-link.ts`): maps `NotificationType` + IDs + `UserRole` to internal routes.
