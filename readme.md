# README.md

## Hospital Management System API + Demo Frontend

A Django + Django REST Framework-based Hospital Management System backend with a static demo frontend.

The backend is the source of truth for real application behavior and is exposed under `/api/*`.
The current `index.html` frontend is a demo UI that uses in-page mock state with progressive wiring to the Django API.

### Features

- **Authentication & Authorization**: JWT-based authentication with refresh tokens
- **Role-Based Access Control**: 9 distinct roles with specific permissions
- **Patient Management**: Registration, medical records, patient search
- **Appointment Scheduling**: Create, view, update appointments with conflict detection
- **Referral Management**: Create and track patient referrals
- **Laboratory Management**: Lab requests, results entry, verification
- **Prescription Management**: Create prescriptions, dispense medications, refills
- **User Management**: Admin interface for user and role management
- **Finance Management**: Invoices, payments, dashboard, and revenue summaries

### Roles

1. **Patient**: View own records, appointments, prescriptions, lab results, and billing details
2. **Doctor**: Create prescriptions, lab requests, referrals; manage appointments
3. **Nurse**: Assist with patient care and selected clinical workflows
4. **Lab Technician**: Process lab requests, enter results
5. **Pharmacist**: Dispense prescriptions and manage drug inventory
6. **Health Records Officer**: Register patients, manage medical records
7. **Finance Officer**: Manage invoices, collections, and revenue
8. **Cashier**: Record and update payments
9. **Administrator**: Full system access and user management

### Technology Stack

- **Framework**: Django + Django REST Framework
- **Database**: Django ORM with SQLite (configurable for PostgreSQL/MySQL)
- **Authentication**: djangorestframework-simplejwt (JWT)
- **Password Hashing**: Django built-in password hashing
- **Frontend Demo**: Static HTML/CSS/JS prototype with API connectivity helper

### Frontend/backend integration

- Frontend entrypoint: `frontend/js/app.js`
- `API_BASE_URL` points to `'/api'` by default, can be overridden with `window.API_BASE_URL`
- `apiFetch(path, options)` adds JSON headers and JWT `Authorization` when signed in
- Login uses `POST /api/auth/token/`
- Patients, appointments, invoices, payments, users are synced with `/api/{resource}/`

### API Endpoints

#### Health
- `GET /api/health` - Service health check

#### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/register/patient` - Register patient portal user
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh` - Refresh access token
- `GET /api/auth/me` - Get current user
- `POST /api/auth/change-password` - Change password

#### Patients
- `POST /api/patients/` - Register patient
- `GET /api/patients/` - Get all patients (filtered)
- `GET /api/patients/<id>` - Get patient by ID
- `PUT /api/patients/<id>` - Update patient
- `DELETE /api/patients/<id>` - Deactivate patient
- `GET /api/patients/<id>/summary` - Get patient summary

#### Appointments
- `POST /api/appointments/` - Create appointment
- `GET /api/appointments/` - Get appointments (filtered/searchable)
- `GET /api/appointments/<id>` - Get appointment by ID
- `PUT /api/appointments/<id>` - Update appointment
- `PATCH /api/appointments/<id>/status` - Update status

#### Referrals
- `POST /api/referrals/` - Create referral (Doctor)
- `GET /api/referrals/` - Get referrals (filtered)
- `GET /api/referrals/<id>` - Get referral by ID
- `PUT /api/referrals/<id>` - Update referral
- `PATCH /api/referrals/<id>/status` - Update status

#### Laboratory
- `POST /api/laboratory/requests/` - Create lab request
- `GET /api/laboratory/requests/` - Get lab requests
- `GET /api/laboratory/requests/<id>` - Get request + results
- `PATCH /api/laboratory/requests/<id>/status` - Update request status
- `POST /api/laboratory/requests/<id>/results` - Add lab result(s)
- `GET /api/laboratory/results/patient/<pid>` - Get patient lab history

#### Pharmacy
- `POST /api/pharmacy/prescriptions/` - Create prescription
- `GET /api/pharmacy/prescriptions/` - Get prescriptions
- `GET /api/pharmacy/prescriptions/<id>` - Get prescription
- `PATCH /api/pharmacy/prescriptions/<id>/dispense` - Dispense prescription
- `PATCH /api/pharmacy/prescriptions/<id>/cancel` - Cancel prescription
- `GET /api/pharmacy/drugs/` - Get drug inventory
- `POST /api/pharmacy/drugs/` - Add drug
- `PUT /api/pharmacy/drugs/<id>` - Update drug
- `PATCH /api/pharmacy/drugs/<id>/stock` - Restock drug

#### Medical Records
- `POST /api/medical-records/` - Create medical record
- `GET /api/medical-records/patient/<pid>` - Get patient records
- `GET /api/medical-records/<id>` - Get medical record
- `PUT /api/medical-records/<id>` - Update medical record

#### Finance
- `GET /api/finance/metadata` - Finance metadata
- `POST /api/finance/invoices` - Create invoice
- `GET /api/finance/invoices` - Get invoices
- `GET /api/finance/invoices/<id>` - Get invoice
- `PUT /api/finance/invoices/<id>` - Update invoice
- `PATCH /api/finance/invoices/<id>/status` - Update invoice status
- `POST /api/finance/payments` - Record payment
- `GET /api/finance/payments` - Get payments
- `GET /api/finance/payments/<id>` - Get payment
- `PATCH /api/finance/payments/<id>/status` - Update payment status
- `GET /api/finance/revenue` - Revenue summary
- `GET /api/finance/dashboard` - Finance dashboard
- `GET /api/finance/patients/<id>/summary` - Patient billing summary

#### Users
- `GET /api/users/` - Get all users (Admin)
- `GET /api/users/<id>` - Get user by ID
- `PUT /api/users/<id>` - Update user
- `PATCH /api/users/<id>/toggle` - Toggle user status
- `DELETE /api/users/<id>` - Delete user
- `GET /api/users/roles` - Get all roles
- `GET /api/users/me/profile` - Get own profile
- `PUT /api/users/me/profile` - Update own profile

### Installation

1. Clone the repository
2. Create virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
