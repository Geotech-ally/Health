# Backend

The backend is now a proper Django package under `backend/` with project settings in `health_project/` and domain apps in `apps/`.

## Structure

- `health_project/`: project URLs, WSGI entrypoint, and environment-specific settings
- `apps/users/`: custom user model and user management API
- `apps/auth/`: registration, JWT auth helpers, and profile endpoints
- `apps/patients/`: patients and medical records
- `apps/doctors/`: doctor directory and referrals
- `apps/appointments/`: appointment scheduling
- `apps/finance/`: invoices and payments
- `apps/pharmacy/`: drugs and prescriptions
- `apps/lab/`: lab requests and results

## Quick Start

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python manage.py makemigrations
python manage.py migrate
python manage.py runserver
```

Default settings module:

```bash
export DJANGO_SETTINGS_MODULE=health_project.settings.development
```
