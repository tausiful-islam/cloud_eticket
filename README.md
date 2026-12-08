# Seatly: Cloud-Ready Event Ticketing & Seat Reservation

An academic **Cloud Computing** project. Users browse events, pick an exact seat on an interactive seat map, reserve it, and view their reservation history.

The application is built to run on **one EC2 instance today** and **several instances behind an Application Load Balancer (Auto Scaling Group + Amazon RDS) tomorrow**. This repository is the local, pre-AWS version.

> **Demo only.** Sign-in uses three seeded demo identities with **no passwords and no identity verification**. There are no payments and no real accounts. This authentication must not be used in production.

---

## Contents

1. [What you will see](#1-what-you-will-see)
2. [Prerequisites](#2-prerequisites)
3. [Quick start (about 5 minutes)](#3-quick-start-about-5-minutes)
4. [Detailed setup](#4-detailed-setup)
5. [Using the app: demo walkthrough](#5-using-the-app-demo-walkthrough)
6. [Running the automated tests](#6-running-the-automated-tests)
7. [Demonstrating two instances (load-balancing preview)](#7-demonstrating-two-instances-load-balancing-preview)
8. [Production-style run (single service)](#8-production-style-run-single-service)
9. [Troubleshooting](#9-troubleshooting)
10. [Technology stack](#10-technology-stack)
11. [Project structure](#11-project-structure)
12. [Database design](#12-database-design)
13. [How double-booking is prevented](#13-how-double-booking-is-prevented)
14. [API reference](#14-api-reference)
15. [AWS migration readiness](#15-aws-migration-readiness)
16. [Known limitations](#16-known-limitations)

---

## 1. What you will see

- A home page with a hero, a featured event and upcoming events.
- An event page with an interactive 6×8 seat map (Available / Selected / Reserved).
- Demo sign-in with three identities.
- A reservation confirmation with a server-generated confirmation code.
- A "My Reservations" history page, private to each demo user.
- A footer badge, "Served by: <instance>", showing which application instance answered (used later to demonstrate load balancing).

## 2. Prerequisites

Install these first:

| Tool | Version | Check with | Download |
|---|---|---|---|
| Node.js (includes npm) | 20.11 or newer (developed on 24) | `node -v` | https://nodejs.org |
| PostgreSQL | 14 or newer (developed on 18) | `psql --version` | https://www.postgresql.org/download/ |

Notes:
- During the PostgreSQL install you set a password for the admin user `postgres`. **Remember it**, you need it in step 3.
- On Windows, `psql` may not be on your PATH. Use the full path, e.g. `"C:\Program Files\PostgreSQL\18\bin\psql.exe"` (adjust the version number), or use the pgAdmin GUI that ships with the installer.
- No Docker, Redis or other services are needed.

## 3. Quick start (about 5 minutes)

Run all commands from the project root folder (the one containing this README).

**1. Install dependencies**
```bash
npm run install:all
```

**2. Create an empty database and a user for it** (uses your `postgres` admin password when prompted):
```bash
psql -U postgres -h 127.0.0.1
```
Then, at the `postgres=#` prompt, paste (choose your own password):
```sql
CREATE ROLE ticketing_user LOGIN PASSWORD 'choose_a_password';
CREATE DATABASE ticketing_demo OWNER ticketing_user;
\q
```

**3. Create your `.env` file**

macOS / Linux / Git Bash:
```bash
cp .env.example .env
```
Windows PowerShell:
```powershell
Copy-Item .env.example .env
```
Open `.env` and set these two values:
```
DATABASE_URL=postgresql://ticketing_user:choose_a_password@127.0.0.1:5432/ticketing_demo
JWT_SECRET=any-long-random-string-at-least-32-characters-long
```
(Generate a secret with: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`)

**4. Create the tables and sample data**
```bash
npm run db:migrate:dev
npm run db:seed:dev
```
Expected: `migration applied` and `seed totals ... users:3, events:5, seats:240`.

**5. Start the app**
```bash
npm run dev
```
Open **http://localhost:5173** in your browser. Done.

To stop: press `Ctrl+C` in the terminal.

## 4. Detailed setup

### 4.1 Environment variables (`.env`)

`.env` lives in the project root and is **git-ignored** (never committed). `.env.example` is the template.

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | `postgresql://USER:PASSWORD@HOST:5432/DBNAME`. URL-encode special characters in the password (e.g. `@` becomes `%40`) |
| `JWT_SECRET` | yes | Secret used to sign login tokens. Must be identical on every instance. Min. 32 chars when `NODE_ENV=production` |
| `PORT` | no (3001) | Port of the API / production server |
| `NODE_ENV` | no | `development` (default) or `production` |
| `COOKIE_SECURE` | no (false) | Set `true` only when users reach the site over HTTPS (e.g. behind an ALB HTTPS listener). Leave `false` for local `http://localhost` |
| `APP_INSTANCE_LABEL` | no | Name returned by `/api/instance` and shown in the footer. Falls back to the OS hostname |
| `DATABASE_SSL` | no | `true` to use TLS to the database (needed for some RDS setups) |
| `DB_POOL_MAX` | no (10) | Max database connections per instance |

### 4.2 Database setup

The database is a **fresh, empty PostgreSQL database**. No existing data is required and no other database is touched.

- **Migrations** create the schema (`database/migrations/001_init.sql`). Applied files are recorded in a `schema_migrations` table, so re-running is safe.
- **Seed** inserts 3 demo users, 5 events and 48 seats per event (`database/seeds/001_demo_data.sql`). It is **idempotent**: running it again does not create duplicates.
- Migrations are deliberately a **separate manual step**. The application never migrates on startup (important when many instances start together on AWS).

Commands (from the project root):

| Goal | Command |
|---|---|
| Migrate (no build needed) | `npm run db:migrate:dev` |
| Seed (no build needed) | `npm run db:seed:dev` |
| Migrate (compiled, used in deployment) | `npm run build` then `npm run db:migrate` |
| Seed (compiled) | `npm run db:seed` |

To reset to a clean state, drop and recreate the database (step 2 of the quick start), then migrate and seed again.

### 4.3 Running in development

```bash
npm run dev
```
This starts two processes together:
- **API** (Express, auto-reload) on http://localhost:3001
- **Web app** (Vite dev server) on **http://localhost:5173**, which proxies `/api` to the API

Use the **5173** address in the browser. You can also start them separately with `npm --prefix server run dev` and `npm --prefix client run dev`.

## 5. Using the app: demo walkthrough

1. Open http://localhost:5173. Events are loaded from PostgreSQL.
2. Click **Sign in**, choose **Alex Morgan**, **Sarah Johnson** or **Daniel Smith**, then click **Continue as Demo User**.
3. Open an event and click an available (green) seat. It turns coral (Selected).
4. Click **Reserve Seat**. A confirmation appears with the confirmation code, event, venue, date, seat, status and your name. The seat is now grey (Reserved) for everyone.
5. Open **My Reservations** to see your history.
6. **Check privacy:** sign out, sign in as another user. Their history does not show the first user's reservations.
7. **Check conflict handling:** open the same event in two browsers (or one normal and one private window), sign in as two different users, select the **same seat** in both, and click Reserve in each. One succeeds, the other shows "no longer available" and the seat map refreshes. The database makes the final decision.

## 6. Running the automated tests

```bash
npm test
```
The tests use Node's built-in test runner against the real database in `DATABASE_URL`. They create a throwaway event and delete it afterwards, so your seed data is untouched. Run `npm run db:seed:dev` first. Expected result: **12 tests, 12 pass**. They cover:

- health and instance endpoints
- authentication (401 without a cookie, HTTP-only cookie, bad input rejected)
- **12 simultaneous requests for one seat produce exactly one success (201) and eleven conflicts (409)**
- reserved seats show as reserved and availability drops
- users only see their own reservations
- input validation, and the raw database constraint rejecting a duplicate event+seat

## 7. Demonstrating two instances (load-balancing preview)

This simulates what the ALB will do on AWS: two application instances sharing **one** database and the same `JWT_SECRET`. First `npm run build`. Then use two terminals.

**Terminal 1** (instance A):
```bash
npm start
```
(uses `PORT` and `APP_INSTANCE_LABEL` from `.env`; set `APP_INSTANCE_LABEL=instance-a` there)

**Terminal 2** (instance B), PowerShell:
```powershell
$env:PORT=3002; $env:APP_INSTANCE_LABEL="instance-b"; npm start
```
or macOS / Linux / Git Bash:
```bash
PORT=3002 APP_INSTANCE_LABEL=instance-b npm start
```

Now:
- http://localhost:3001/api/instance returns `instance-a`; http://localhost:3002/api/instance returns `instance-b`.
- Sign in on `:3001`, then call `http://localhost:3002/api/auth/me` with the same cookie (e.g. `curl -b cookies.txt`). It succeeds, proving the login works on any instance (stateless JWT). Browsers keep cookies per host, so the browser demo is easiest with curl, or later behind a real ALB.
- Reserve a seat on `:3001`; it appears as Reserved on `:3002`, because both use the same database.

## 8. Production-style run (single service)

```bash
npm run build     # builds client/dist and server/dist
npm start         # Express serves the API and the built React app
```
Open http://localhost:3001 (one Node process serves everything). Set `NODE_ENV=production` for production behaviour.

## 9. Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| `password authentication failed for user ...` | Wrong user/password in `DATABASE_URL`, or the role was not created. Re-do quick-start step 2 and check `.env` |
| `database "..." does not exist` | Create it: `CREATE DATABASE ticketing_demo OWNER ticketing_user;` |
| `ECONNREFUSED 127.0.0.1:5432` | PostgreSQL is not running. Start the service (Windows: Services, `postgresql-x64-NN`) |
| `Missing required env var JWT_SECRET` / `DATABASE_URL` | `.env` missing or not in the project root. Copy `.env.example` to `.env` |
| `psql` is not recognized (Windows) | Use the full path to `psql.exe`, or use pgAdmin |
| `permission denied for schema public` (PostgreSQL 15+) | Make the user the database owner (`OWNER ticketing_user`), or as `postgres` run `ALTER DATABASE ticketing_demo OWNER TO ticketing_user;` |
| Port 3001 or 5173 already in use | Stop the other process, or change `PORT` in `.env` (and the proxy target in `client/vite.config.ts` for dev) |
| Page loads but events/errors show "Cannot reach the server" | The API is not running. Use `npm run dev` (starts both), and open port **5173** |
| Tests fail with "run `npm run db:seed` first" | Run `npm run db:migrate:dev` and `npm run db:seed:dev` |
| Signed out unexpectedly | Demo tokens last 2 hours. Just sign in again |

## 10. Technology stack

| Layer | Choice |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router, plain CSS |
| Backend | Node.js, Express 5, TypeScript, REST API |
| Database | PostgreSQL via the `pg` driver (raw parameterized SQL, **no ORM**) |
| Auth | Signed JWT (HS256, 2 h) in an HTTP-only cookie |
| Tests | Node built-in `node:test` (run via `tsx`) |

## 11. Project structure

```
.env.example                 template for configuration (copy to .env)
package.json                 root scripts (install:all, dev, build, start, db:*, test)
client/                      React + Vite app
  src/components/            Navbar, SeatMap, EventCard, ConfirmationCard, ...
  src/pages/                 Home, EventDetail, SignIn, MyReservations
  src/services/              API client, auth context, formatting helpers
  src/styles/                global stylesheet
server/                      Express API (TypeScript)
  src/routes/                URL to controller wiring
  src/controllers/           request handlers (auth, events, reservations, infra)
  src/middleware/            auth cookie check, request logging, error handling
  src/services/              reservation transaction logic, JWT helpers
  src/database/              connection pool, migrate and seed runners
  test/                      integration + concurrency tests
database/
  migrations/001_init.sql    schema
  seeds/001_demo_data.sql    idempotent demo data
scripts/dev.mjs              starts API + Vite together
```

## 12. Database design

| Table | Purpose and key constraints |
|---|---|
| `demo_users` | `id`, `display_name` (unique), `created_at` |
| `events` | `id`, title, description, venue, location, `starts_at`, `ticket_price` (>= 0). Unique `(title, starts_at)`. Index on `starts_at` |
| `seats` | `id`, `event_id` (FK, cascade), `seat_label`, `row_label`, `seat_number`. Unique `(event_id, seat_label)` and `(id, event_id)` |
| `reservations` | `id`, `event_id`, `seat_id`, `user_id` (FK), `confirmation_code` (unique), `status`, `created_at`. **Unique `(event_id, seat_id)`**. Composite FK `(seat_id, event_id)` to `seats`. Index `(user_id, created_at DESC)` |

Seat availability is **derived**: a seat is reserved if and only if a reservation row exists for it. There is no separately editable seat status.

## 13. How double-booking is prevented

`POST /api/reservations` runs in a PostgreSQL transaction and inserts the reservation. The `UNIQUE (event_id, seat_id)` constraint is the final authority: if two requests race for the same seat, one insert commits and the other fails with error `23505`, which the server converts to **HTTP 409 Conflict**. The UI shows an "unavailable" message and reloads the seat map. No browser-side or in-memory check is relied upon, so this also holds across multiple server instances.

## 14. API reference

All responses are JSON. Errors look like `{ "error": { "code": "...", "message": "..." } }`.

| Method and path | Auth | Description |
|---|---|---|
| `GET /api/auth/demo-users` | none | List demo identities |
| `POST /api/auth/demo` body `{userId}` | none | Demo sign-in, sets the cookie |
| `GET /api/auth/me` | cookie | Current user (401 if signed out) |
| `POST /api/auth/logout` | none | Clears the cookie |
| `GET /api/events` | none | Events with `availableSeats` |
| `GET /api/events/:id` | none | One event |
| `GET /api/events/:id/seats` | none | Seat map with a `reserved` flag |
| `POST /api/reservations` body `{eventId, seatId}` | cookie | Reserve: 201 created, 409 taken, 404 unknown seat, 400 invalid, 401 not signed in |
| `GET /api/reservations/me` | cookie | Current user's reservations only |
| `GET /health` | none | `{"status":"ok"}`, ALB health check (no DB call) |
| `GET /health/db` | none | Same plus a DB connectivity check (503 if down) |
| `GET /api/instance` | none | `{"instance": "<label or hostname>"}` |

## 15. AWS migration readiness

- **Stateless:** no in-memory sessions and no sticky sessions. The JWT is verified with the shared `JWT_SECRET`, so any instance can serve any user.
- **Externalized configuration:** `PORT`, `DATABASE_URL`, `JWT_SECRET`, `NODE_ENV`, `COOKIE_SECURE`, `APP_INSTANCE_LABEL` (plus optional `DATABASE_SSL`, `DB_POOL_MAX`). Nothing is hardcoded.
- **Shared database:** every instance uses the same PostgreSQL (point `DATABASE_URL` at **Amazon RDS**). No local files or SQLite. Migrations and seed are run once as a deployment step, not on instance start.
- **ALB:** target-group health check path `/health`. Set `COOKIE_SECURE=true` when the ALB terminates HTTPS (the app trusts the proxy). `/api/instance` and the footer badge show which instance answered.
- **Single service:** one Node process serves the API and the static React build; the ALB forwards straight to it.
- **Operations:** JSON logs on stdout/stderr (CloudWatch-friendly), graceful shutdown on SIGTERM/SIGINT (stop accepting connections, drain, close the DB pool).
- **Typical EC2 steps:** install Node, copy the repo, `npm run install:all && npm run build`, set environment variables, run `npm run db:migrate` and `npm run db:seed` once, then `npm start` (e.g. as a systemd service). Bake into an AMI or launch template for the Auto Scaling Group.

## 16. Known limitations

- Demo authentication only (no passwords, no CSRF tokens beyond `SameSite=Lax` cookies and JSON-only bodies).
- One seat per reservation request; no cancellation, refunds, seat holds or payments (out of scope by design).
- Seat availability refreshes on page load and after each reservation attempt (no WebSockets).
- Graceful shutdown was written to the Linux/EC2 signal model; it was not verifiable on Windows, where termination signals kill the process immediately.
