# Health

This repository is now organized into a clear monorepo-style layout:

```text
Health/
├── backend/
├── frontend/
├── docs/
├── docker-compose.yml
├── .gitignore
└── .env.example
```

## Quick Starto

Backend:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

See `docs/SETUP.md`, `docs/API.md`, and `docs/ARCHITECTURE.md` for more detail.
