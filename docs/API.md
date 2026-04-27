# API Overview

The Django API now lives under `backend/` and is split by domain app.

Base routes:

- `GET /api/health/`
- `POST /api/auth/token/`
- `POST /api/auth/token/refresh/`
- `POST /api/auth/register/`
- `GET /api/auth/me/`
- `POST /api/auth/change-password/`

Domain routes:

- `/api/users/`
- `/api/doctors/`
- `/api/patients/`
- `/api/medical-records/`
- `/api/appointments/`
- `/api/invoices/`
- `/api/payments/`
- `/api/drugs/`
- `/api/prescriptions/`
- `/api/prescription-items/`
- `/api/lab-requests/`
- `/api/lab-results/`
- `/api/referrals/`

Most list endpoints require authentication and return JSON collections from Django REST Framework viewsets.
