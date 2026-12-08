# Seatly: Cloud-Ready Event Ticketing & Seat Reservation

An academic Cloud Computing prototype. Users browse events, pick an exact seat on an interactive seat map, reserve it, and see their reservation history. It is designed to run on **one EC2 instance today** and **several instances behind an ALB (Auto Scaling Group + RDS) tomorrow**.

> **Demo only.** Sign-in uses three seeded demo identities with **no passwords or identity verification**. There are no payments and no real accounts. Do not use this authentication in production.

## Technology stack

| Layer | Choice |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router, plain CSS |
| Backend | Node.js, Express 5, TypeScript, REST |
| Database | PostgreSQL via the `pg` driver (direct parameterized SQL, no ORM) |
| Auth | Signed JWT (HS256, 2h) in an HTTP-only cookie |

## Prerequisites

- Node.js >= 20.11 (developed on 24)
- PostgreSQL 14+ (developed on 18)

## Installation

```bash
npm run install:all      # installs server/ and client/ dependencies
```

## Environment configuration

```bash
cp .env.example .env     # then edit
```

| Variable | Purpose |
|---|---|
| `PORT` | HTTP port (default 3001) |
| `DATABASE_URL` | `postgres://user:password@host:5432/eticketing` |
| `JWT_SECRET` | Shared signing secret. **Identical on every instance.** Min 32 chars in production |
| `NODE_ENV` | `development` or `production` |
| `COOKIE_SECURE` | `true` when users access the site over HTTPS (e.g. ALB HTTPS listener) |
| `APP_INSTANCE_LABEL` | Name returned by `/api/instance` (falls back to the OS hostname) |
| `DATABASE_SSL` | optional: `true` to use TLS to the DB (RDS) |
| `DB_POOL_MAX` | optional: pool size (default 10) |

Generate a secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

## Database setup

Create an empty database once, then run migrations and seed as **separate explicit steps** (the app never migrates on startup):

```bash
createdb eticketing                 # or: psql -U postgres -c "CREATE DATABASE eticketing"
npm run build                       # (production-style) compiles the scripts
npm run db:migrate                  # applies database/migrations/*.sql, tracked in schema_migrations
npm run db:seed                     # 3 demo users, 5 events, 48 seats each. Idempotent
```

Without building first, use the dev variants: `npm --prefix server run db:migrate:dev` and `npm --prefix server run db:seed:dev`.

Schema highlights (`database/migrations/001_init.sql`): `demo_users`, `events`, `seats`, `reservations`. Seat availability is **derived** from whether a reservation row exists. `reservations` has `UNIQUE (event_id, seat_id)`, the database-level guard against double booking.

## Running

```bash
npm run dev       # API on :3001 (tsx watch) + Vite on http://localhost:5173 (proxies /api)
```

Production-style single service:

```bash
npm run build     # builds client/dist and server/dist
npm start         # Express serves the API and the built React app on $PORT
```

## Demo sign-in

Open the site, click **Sign in**, choose **Alex Morgan**, **Sarah Johnson** or **Daniel Smith**, then **Continue as Demo User**. The backend checks the user exists in `demo_users`, issues a 2-hour JWT and stores it in an HTTP-only cookie.

## Concurrency protection

`POST /api/reservations` runs in a PostgreSQL transaction and inserts the reservation. The `UNIQUE (event_id, seat_id)` constraint is the final authority: if two requests race for the same seat, one insert commits and the other fails with `23505`, which becomes **HTTP 409**. The UI then shows an "unavailable" message and reloads the seat map. No frontend or in-memory check is relied on.

## Tests

```bash
npm test
```

Integration tests (Node's built-in `node:test`) run against the database in `DATABASE_URL` using a throwaway event they create and delete. They cover auth, health/instance, **12 concurrent requests for one seat → exactly 1×201 and 11×409**, per-user reservation isolation, validation, and the raw DB constraint. Run `npm run db:seed` first.

## API overview

| Method & path | Auth | Description |
|---|---|---|
| `GET /api/auth/demo-users` | – | List demo identities |
| `POST /api/auth/demo` `{userId}` | – | Demo sign-in, sets cookie |
| `GET /api/auth/me` | cookie | Current user (401 if signed out) |
| `POST /api/auth/logout` | – | Clears cookie |
| `GET /api/events` | – | Events with `availableSeats` |
| `GET /api/events/:id` | – | One event |
| `GET /api/events/:id/seats` | – | Seat map with `reserved` flag |
| `POST /api/reservations` `{eventId, seatId}` | cookie | Reserve (201 / 409 / 404 / 400 / 401) |
| `GET /api/reservations/me` | cookie | Current user's reservations only |
| `GET /health` | – | `{"status":"ok"}`: ALB health check (no DB call) |
| `GET /health/db` | – | Same plus a DB connectivity check (503 if down) |
| `GET /api/instance` | – | `{"instance": "<label or hostname>"}` |

Errors are JSON: `{ "error": { "code": "...", "message": "..." } }`.

## AWS migration readiness

- **Stateless:** no in-memory sessions or sticky sessions. Auth is a JWT verified with the shared `JWT_SECRET`, so any instance serves any user.
- **Externalized config:** `PORT`, `DATABASE_URL`, `JWT_SECRET`, `NODE_ENV`, `COOKIE_SECURE`, `APP_INSTANCE_LABEL` (+ optional `DATABASE_SSL`, `DB_POOL_MAX`). Nothing is hardcoded.
- **Shared database:** all instances use one PostgreSQL (point `DATABASE_URL` at **Amazon RDS**). No local files or SQLite. Run `npm run db:migrate` and `db:seed` once as a deployment step, not per instance.
- **ALB:** target-group health check path `/health`. Set `COOKIE_SECURE=true` when the ALB terminates HTTPS (the app trusts the proxy). The UI footer and `/api/instance` show which instance answered, so refreshing demonstrates load balancing.
- **Single service:** one Node process serves API + static React build; the ALB forwards straight to it.
- **Ops:** JSON logs on stdout/stderr (CloudWatch-friendly), graceful shutdown on SIGTERM/SIGINT (stops accepting connections, drains, closes the pg pool).
- **Typical EC2 steps:** install Node → copy repo → `npm run install:all && npm run build` → set env vars (systemd unit or `.env`) → `npm start`. Bake into an AMI or launch template for the Auto Scaling Group; set `APP_INSTANCE_LABEL` per instance (or rely on hostname).

## Limitations

- Demo auth only; no CSRF tokens beyond `SameSite=Lax` cookies and JSON-only bodies.
- One seat per request; no cancellation, payments, or seat holds/timeouts (out of scope).
- Seat availability is polled on page load / after each reservation attempt (no WebSockets).
