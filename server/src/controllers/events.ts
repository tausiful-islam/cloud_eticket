import type { Request, Response } from 'express';
import { pool } from '../database/pool.js';
import { HttpError } from '../errors.js';
import { toId } from '../validate.js';

const EVENT_COLUMNS = `
  e.id, e.title, e.description, e.venue, e.location, e.starts_at,
  e.ticket_price::float8 AS ticket_price,
  (SELECT count(*) FROM seats s WHERE s.event_id = e.id)::int AS total_seats,
  (SELECT count(*) FROM reservations r WHERE r.event_id = e.id)::int AS reserved_seats`;

function toEvent(r: any) {
  return {
    id: r.id,
    title: r.title,
    description: r.description,
    venue: r.venue,
    location: r.location,
    startsAt: r.starts_at,
    ticketPrice: r.ticket_price,
    totalSeats: r.total_seats,
    availableSeats: r.total_seats - r.reserved_seats,
  };
}

export async function listEvents(_req: Request, res: Response) {
  const { rows } = await pool.query(`SELECT ${EVENT_COLUMNS} FROM events e ORDER BY e.starts_at, e.id`);
  res.json({ events: rows.map(toEvent) });
}

export async function getEvent(req: Request, res: Response) {
  const id = toId(req.params.id, 'id');
  const { rows } = await pool.query(`SELECT ${EVENT_COLUMNS} FROM events e WHERE e.id = $1`, [id]);
  if (rows.length === 0) throw new HttpError(404, 'event_not_found', 'Event not found.');
  res.json({ event: toEvent(rows[0]) });
}

export async function getEventSeats(req: Request, res: Response) {
  const id = toId(req.params.id, 'id');
  const exists = await pool.query('SELECT 1 FROM events WHERE id = $1', [id]);
  if (exists.rowCount === 0) throw new HttpError(404, 'event_not_found', 'Event not found.');
  // A seat is reserved if and only if a reservation row exists for it.
  const { rows } = await pool.query(
    `SELECT s.id, s.seat_label, s.row_label, s.seat_number, (r.id IS NOT NULL) AS reserved
     FROM seats s
     LEFT JOIN reservations r ON r.seat_id = s.id AND r.event_id = s.event_id
     WHERE s.event_id = $1
     ORDER BY s.row_label, s.seat_number`,
    [id],
  );
  const seats = rows.map((r) => ({
    id: r.id, label: r.seat_label, row: r.row_label, number: r.seat_number, reserved: r.reserved,
  }));
  res.json({ eventId: id, availableSeats: seats.filter((s) => !s.reserved).length, seats });
}
