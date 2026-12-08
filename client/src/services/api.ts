import type { EventSummary, Reservation, Seat, User } from './types';

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

async function request<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: init?.method ?? 'GET',
      credentials: 'same-origin',
      headers: init?.body ? { 'Content-Type': 'application/json' } : undefined,
      body: init?.body ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'network_error', 'Cannot reach the server. Check your connection and try again.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, data?.error?.code ?? 'error', data?.error?.message ?? 'Something went wrong.');
  }
  return data as T;
}

export const api = {
  demoUsers: () => request<{ users: User[] }>('/api/auth/demo-users').then((d) => d.users),
  signIn: (userId: number) => request<{ user: User }>('/api/auth/demo', { method: 'POST', body: { userId } }).then((d) => d.user),
  me: () => request<{ user: User }>('/api/auth/me').then((d) => d.user),
  signOut: () => request<{ ok: true }>('/api/auth/logout', { method: 'POST' }),

  events: () => request<{ events: EventSummary[] }>('/api/events').then((d) => d.events),
  event: (id: number) => request<{ event: EventSummary }>(`/api/events/${id}`).then((d) => d.event),
  seats: (id: number) => request<{ seats: Seat[]; availableSeats: number }>(`/api/events/${id}/seats`),

  reserve: (eventId: number, seatId: number) =>
    request<{ reservation: Reservation }>('/api/reservations', { method: 'POST', body: { eventId, seatId } }).then((d) => d.reservation),
  myReservations: () => request<{ reservations: Reservation[] }>('/api/reservations/me').then((d) => d.reservations),

  instance: () => request<{ instance: string }>('/api/instance').then((d) => d.instance),
};
