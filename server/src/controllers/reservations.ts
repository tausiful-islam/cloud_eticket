import type { Request, Response } from 'express';
import { toId } from '../validate.js';
import { listUserReservations, reserveSeat } from '../services/reservations.js';

function toReservation(r: any) {
  return {
    id: r.id,
    confirmationCode: r.confirmation_code,
    status: r.status,
    createdAt: r.created_at,
    eventId: r.event_id,
    eventTitle: r.event_title,
    venue: r.venue,
    location: r.location,
    startsAt: r.starts_at,
    seatLabel: r.seat_label,
    userName: r.user_name,
  };
}

export async function createReservation(req: Request, res: Response) {
  const eventId = toId(req.body?.eventId, 'eventId');
  const seatId = toId(req.body?.seatId, 'seatId');
  const reservation = await reserveSeat(req.userId!, eventId, seatId);
  res.status(201).json({ reservation: toReservation(reservation) });
}

export async function myReservations(req: Request, res: Response) {
  const rows = await listUserReservations(req.userId!);
  res.json({ reservations: rows.map(toReservation) });
}
