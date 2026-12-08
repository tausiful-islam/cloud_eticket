// Integration tests against the real PostgreSQL database in DATABASE_URL.
// Each run creates its own throwaway event (and removes it afterwards), so seed data is untouched.
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { createApp } from '../src/app.js';
import { pool } from '../src/database/pool.js';

let server: Server;
let base: string;
let eventId: number;
let seatIds: number[] = [];
const cookies: Record<string, string> = {};
const userIds: Record<string, number> = {};

async function api(path: string, opts: { method?: string; body?: unknown; user?: string } = {}) {
  const res = await fetch(base + path, {
    method: opts.method ?? 'GET',
    headers: {
      ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
      ...(opts.user ? { Cookie: cookies[opts.user]! } : {}),
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const json: any = await res.json().catch(() => null);
  return { status: res.status, json, res };
}

before(async () => {
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  const { rows: users } = await pool.query('SELECT id, display_name FROM demo_users ORDER BY id');
  assert.ok(users.length >= 3, 'run `npm run db:seed` first');
  for (const u of users) {
    userIds[u.display_name] = u.id;
    const { res } = await api('/api/auth/demo', { method: 'POST', body: { userId: u.id } });
    cookies[u.display_name] = res.headers.getSetCookie()[0]!.split(';')[0]!;
  }

  const ev = await pool.query(
    `INSERT INTO events (title, description, venue, location, starts_at, ticket_price)
     VALUES ($1, 'test', 'Test Hall', 'Testville', now() + interval '30 days', 10) RETURNING id`,
    [`TEST EVENT ${Date.now()}`],
  );
  eventId = ev.rows[0].id;
  const seats = await pool.query(
    `INSERT INTO seats (event_id, seat_label, row_label, seat_number)
     SELECT $1, 'A' || n, 'A', n FROM generate_series(1, 5) n RETURNING id`,
    [eventId],
  );
  seatIds = seats.rows.map((r) => r.id);
});

after(async () => {
  await pool.query('DELETE FROM events WHERE id = $1', [eventId]); // cascades seats + reservations
  await new Promise((r) => server.close(r));
  await pool.end();
});

describe('health and instance', () => {
  it('GET /health returns ok', async () => {
    const { status, json } = await api('/health');
    assert.equal(status, 200);
    assert.equal(json.status, 'ok');
  });
  it('GET /api/instance identifies the instance', async () => {
    const { status, json } = await api('/api/instance');
    assert.equal(status, 200);
    assert.ok(typeof json.instance === 'string' && json.instance.length > 0);
  });
});

describe('authentication', () => {
  it('rejects reservations and /me without a cookie', async () => {
    assert.equal((await api('/api/auth/me')).status, 401);
    assert.equal((await api('/api/reservations', { method: 'POST', body: { eventId, seatId: seatIds[0] } })).status, 401);
  });
  it('rejects an unknown demo user and bad input', async () => {
    assert.equal((await api('/api/auth/demo', { method: 'POST', body: { userId: 999999 } })).status, 404);
    assert.equal((await api('/api/auth/demo', { method: 'POST', body: { userId: "1; DROP TABLE x" } })).status, 400);
  });
  it('sets an HTTP-only cookie and /me returns the user', async () => {
    const r = await api('/api/auth/demo', { method: 'POST', body: { userId: userIds['Alex Morgan'] } });
    assert.match(r.res.headers.getSetCookie()[0]!, /HttpOnly/i);
    const me = await api('/api/auth/me', { user: 'Alex Morgan' });
    assert.equal(me.json.user.displayName, 'Alex Morgan');
  });
});

describe('reservations', () => {
  it('concurrent requests for the same seat: exactly one success, the rest 409', async () => {
    const names = ['Alex Morgan', 'Sarah Johnson', 'Daniel Smith'];
    const attempts = Array.from({ length: 12 }, (_, i) =>
      api('/api/reservations', { method: 'POST', user: names[i % 3], body: { eventId, seatId: seatIds[0] } }),
    );
    const results = await Promise.all(attempts);
    const statuses = results.map((r) => r.status);
    assert.equal(statuses.filter((s) => s === 201).length, 1, `statuses: ${statuses}`);
    assert.equal(statuses.filter((s) => s === 409).length, 11, `statuses: ${statuses}`);
    const { rows } = await pool.query('SELECT count(*)::int AS n FROM reservations WHERE event_id=$1 AND seat_id=$2', [eventId, seatIds[0]]);
    assert.equal(rows[0].n, 1);
  });

  it('reserved seat shows as reserved and availability drops', async () => {
    const { json } = await api(`/api/events/${eventId}/seats`);
    assert.equal(json.seats.find((s: any) => s.id === seatIds[0]).reserved, true);
    assert.equal(json.availableSeats, 4);
  });

  it('returns a full confirmation payload', async () => {
    const r = await api('/api/reservations', { method: 'POST', user: 'Sarah Johnson', body: { eventId, seatId: seatIds[1] } });
    assert.equal(r.status, 201);
    const c = r.json.reservation;
    assert.match(c.confirmationCode, /^TKT-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    assert.equal(c.seatLabel, 'A2');
    assert.equal(c.status, 'CONFIRMED');
    assert.equal(c.userName, 'Sarah Johnson');
    assert.equal(c.venue, 'Test Hall');
  });

  it('a user only sees their own reservations', async () => {
    const sarah = await api('/api/reservations/me', { user: 'Sarah Johnson' });
    const daniel = await api('/api/reservations/me', { user: 'Daniel Smith' });
    const sarahTest = sarah.json.reservations.filter((r: any) => r.eventId === eventId);
    assert.equal(sarahTest.length, 1);
    assert.ok(sarah.json.reservations.every((r: any) => r.userName === 'Sarah Johnson'));
    assert.ok(daniel.json.reservations.every((r: any) => r.userName === 'Daniel Smith'));
    assert.ok(!daniel.json.reservations.some((r: any) => r.eventId === eventId && r.seatLabel === 'A2'));
  });

  it('many concurrent distinct seats all succeed; second booking of a taken seat is 409', async () => {
    const results = await Promise.all(
      seatIds.slice(2).map((id) => api('/api/reservations', { method: 'POST', user: 'Daniel Smith', body: { eventId, seatId: id } })),
    );
    assert.ok(results.every((r) => r.status === 201));
    const again = await api('/api/reservations', { method: 'POST', user: 'Alex Morgan', body: { eventId, seatId: seatIds[2] } });
    assert.equal(again.status, 409);
    assert.equal(again.json.error.code, 'seat_unavailable');
  });

  it('validates input and unknown seats', async () => {
    assert.equal((await api('/api/reservations', { method: 'POST', user: 'Alex Morgan', body: { eventId: 'x', seatId: 1 } })).status, 400);
    assert.equal((await api('/api/reservations', { method: 'POST', user: 'Alex Morgan', body: {} })).status, 400);
    assert.equal((await api('/api/reservations', { method: 'POST', user: 'Alex Morgan', body: { eventId, seatId: 2000000000 } })).status, 404);
  });

  it('the database itself rejects a duplicate event+seat (constraint, not app logic)', async () => {
    await assert.rejects(
      pool.query(`INSERT INTO reservations (event_id, seat_id, user_id, confirmation_code) VALUES ($1,$2,$3,'DUP-TEST-0001')`,
        [eventId, seatIds[0], userIds['Alex Morgan']]),
      (e: any) => e.code === '23505' && e.constraint === 'reservations_event_seat_key',
    );
  });
});
