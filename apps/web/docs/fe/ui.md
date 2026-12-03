# UI Primitives (`src/components/ui/**`)

## Components Provided

- `Button`: variants (`primary`, `secondary`, `danger`, `outline`, `ghost`), sizes (`sm`, `md`, `lg`), `loading` spinner + `aria-busy`.
- `Input`, `Textarea`, `Select`: accessible `useId()` label/error/hint association (`aria-invalid`, `aria-describedby`, `role="alert"`).
- `Modal` (`Root`, `Trigger`, `Content`, `Title`, `Close`): supports both uncontrolled (`Trigger`) and controlled (`open`/`onOpenChange`) modes, `aria-modal`, `aria-labelledby`, Escape key, backdrop click, and focus restoration.
- `ConfirmDialog`: confirmation modal with optional `destructive` tone and extra `children` (e.g. required reason textarea).
- `Badge`, `StatusBadge`, `Spinner`, `Skeleton`, `EmptyState`, `Pagination`, `Stepper`, `FileUpload`, `DataTable`.

## Design Rules

- Primitives never import feature modules, call APIs, or inspect user roles.
- Tables use server-side pagination via `Pagination` (`page`, `limit`, `totalPages`).
