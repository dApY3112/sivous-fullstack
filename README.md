# SiVous Clean — Full-Stack Booking Platform

Production-style full-stack web app for a cleaning service booking workflow.

- Frontend: React (Vite) + React Router
- Backend: Node.js (Express) + MySQL
- Integrations: Stripe Checkout (payments), SMTP email notifications

## Monorepo structure

- `sivous-frontend/` — React UI (Vite)
- `sivous-backend/` — Express API server

## Key features

- Create bookings with time-slot conflict detection
- Admin authentication (JWT) and admin dashboard
- Manage services, cleaners, and bookings (assign/update status)
- Stripe Checkout session creation + payment verification
- Email notifications (customer confirmation + admin alert) via Nodemailer

## Tech stack

**Frontend**
- React 19, Vite, React Router, Axios

**Backend**
- Node.js, Express 5, MySQL (`mysql2`)
- JWT auth + refresh token endpoint
- CORS, rate limiting, request sanitization
- Stripe, Nodemailer

## Getting started (local)

### 1) Prerequisites

- Node.js 18+ (recommended: 20+)
- MySQL 8+
- (Optional) Stripe account + keys
- (Optional) SMTP credentials for emails

### 2) Database setup

This project expects a MySQL database and these tables: `services`, `bookings`, `cleaners`, `users`.

Quick start with Docker (recommended):

```bash
docker compose up -d
```

This will start a MySQL 8 container and auto-create the schema from `db/init.sql`.

If you don’t have a schema yet, below is a minimal starter schema you can use (adjust as needed):

```sql
CREATE DATABASE IF NOT EXISTS sivous_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE sivous_db;

CREATE TABLE IF NOT EXISTS services (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  base_price DECIMAL(10,2) NOT NULL,
  price_unit VARCHAR(50) DEFAULT '€/h',
  city VARCHAR(255) NULL,
  is_active TINYINT NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS cleaners (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NULL,
  phone VARCHAR(50) NULL,
  city VARCHAR(255) NULL,
  notes TEXT NULL,
  is_active TINYINT NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(50) NOT NULL,
  city VARCHAR(255) NOT NULL,
  address VARCHAR(255) NOT NULL,
  service_type VARCHAR(255) NOT NULL,
  booking_date DATE NOT NULL,
  booking_time VARCHAR(10) NOT NULL,
  start_at DATETIME NOT NULL,
  end_at DATETIME NOT NULL,
  hours DECIMAL(10,2) NOT NULL,
  estimated_price DECIMAL(10,2) NULL,
  notes TEXT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'pending',
  payment_status VARCHAR(50) NOT NULL DEFAULT 'unpaid',
  cleaner_id INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_bookings_cleaner FOREIGN KEY (cleaner_id) REFERENCES cleaners(id)
);

CREATE INDEX idx_bookings_start_end ON bookings(start_at, end_at);

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'admin'
);
```

### 3) Backend (API)

```bash
cd sivous-backend
npm install
npm run dev
```

The API runs on `http://localhost:3000` by default.

Create a `.env` file inside `sivous-backend/` if you want to configure DB/Stripe/email.
You can start from the example file at `sivous-backend/.env.example`.

```bash
# Server
PORT=3000
CORS_ORIGIN=http://localhost:5173
FRONTEND_BASE_URL=http://localhost:5173

# Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=sivous_db

# Admin login (used by /api/auth/login)
ADMIN_EMAIL=admin@sivous.fi
ADMIN_PASSWORD=Admin123!

# JWT
JWT_SECRET=replace-me
JWT_REFRESH_SECRET=replace-me-too

# Email (optional)
EMAIL_FROM=SiVous Clean <no-reply@sivous.fi>
EMAIL_HOST=
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=
EMAIL_PASS=
ADMIN_NOTIFY_EMAIL=

# Stripe (optional)
STRIPE_SECRET_KEY=
STRIPE_PUBLIC_KEY=
STRIPE_SUCCESS_URL=http://localhost:5173/booking-success
STRIPE_CANCEL_URL=http://localhost:5173/booking
```

Notes:
- If email env vars are not set, the backend will log a warning and skip sending emails.
- If Stripe keys are not set, payment endpoints will return an error.

### 4) Frontend (UI)

```bash
cd sivous-frontend
npm install
npm run dev
```

The app runs on `http://localhost:5173` by default.

The frontend API base URL is currently configured in `sivous-frontend/src/api/apiClient.js` as `http://localhost:3000/api`.

## Admin login

Admin credentials are configured in backend env vars (`ADMIN_EMAIL`, `ADMIN_PASSWORD`).
Login returns JWT tokens and the frontend stores them in `localStorage`.

## Useful scripts

**Backend** (`sivous-backend/`)
- `npm run dev` — start API with nodemon
- `npm run start` — start API (production style)
- `npm run seed:admin` — inserts an admin user into `users` table (optional; current login checks env-based admin credentials)

**Frontend** (`sivous-frontend/`)
- `npm run dev` — start Vite dev server
- `npm run build` — production build
- `npm run preview` — preview production build

## API overview (main routes)

- `GET /api/health`
- `GET /api/services` (public)
- `POST /api/services` (admin)
- `POST /api/bookings` (public)
- `POST /api/bookings/public-search` (public lookup by bookingId + email)
- `GET /api/bookings` (admin)
- `POST /api/payments/create-checkout-session`
- `GET /api/payments/verify-session`
- `POST /api/auth/login`, `POST /api/auth/refresh`
