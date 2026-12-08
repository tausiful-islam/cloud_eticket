import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { api, ApiError } from '../services/api';
import { useAuth } from '../services/auth';
import type { Reservation } from '../services/types';
import { formatDateTime } from '../services/format';
import { EmptyState, ErrorState, Loading } from '../components/States';

export default function MyReservations() {
  const { user, loading } = useAuth();
  const [items, setItems] = useState<Reservation[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    api.myReservations().then(setItems).catch((e: ApiError) => setError(e.message));
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);

  if (loading) return <Loading />;
  if (!user) return <Navigate to="/signin?next=/reservations" replace />;

  return (
    <div className="container">
      <h1 className="page-title">My Reservations</h1>
      <p className="muted">Signed in as {user.displayName}</p>

      {error && <ErrorState message={error} onRetry={load} />}
      {!items && !error && <Loading label="Loading your reservations…" />}
      {items && items.length === 0 && (
        <EmptyState title="No reservations yet">
          <p className="muted">Pick an event and reserve your first seat.</p>
          <Link to="/" className="btn btn-primary">Browse events</Link>
        </EmptyState>
      )}
      {items && items.length > 0 && (
        <ul className="res-list">
          {items.map((r) => (
            <li key={r.id} className="card res-item">
              <div className="res-main">
                <h2 className="res-title"><Link to={`/events/${r.eventId}`}>{r.eventTitle}</Link></h2>
                <p className="muted">{formatDateTime(r.startsAt)}</p>
                <p className="muted">{r.venue} · {r.location}</p>
              </div>
              <dl className="res-meta">
                <div><dt>Seat</dt><dd className="seat-tag">{r.seatLabel}</dd></div>
                <div><dt>Confirmation</dt><dd className="mono">{r.confirmationCode}</dd></div>
                <div><dt>Status</dt><dd><span className="pill pill-ok">{r.status}</span></dd></div>
              </dl>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
