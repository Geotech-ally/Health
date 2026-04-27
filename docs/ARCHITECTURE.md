# Architecture

The project is now split into three top-level areas:

- `backend/`: Django project, environment-specific settings, and domain apps.
- `frontend/`: Vite + React application with `src/components`, `src/pages`, `src/services`, and shared utilities.
- `docs/`: setup, API, migration, and architecture notes.

Backend domain apps:

- `users`: custom user model and user management endpoints
- `auth`: registration, profile, and password-change endpoints
- `patients`: patients and medical records
- `doctors`: doctor directory and referrals
- `appointments`: appointment scheduling
- `finance`: invoices and payments
- `pharmacy`: drugs and prescriptions
- `lab`: lab requests and results

Frontend structure:

- `src/components/common`: shared layout and feedback components
- `src/components/forms`: reusable form components
- `src/components/auth`: sign-in and registration UI
- `src/pages`: page-level views
- `src/context`: app-wide state
- `src/services`: API and auth wrappers
- `src/hooks`: reusable hooks
- `src/utils`: helpers, constants, and mock data
