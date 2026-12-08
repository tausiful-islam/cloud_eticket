import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, ApiError } from '../services/api';
import { useAuth } from '../services/auth';
import type { EventSummary, Reservation, Seat } from '../services/types';
import { formatDateTime, formatPrice } from '../services/format';
import { Availability, EventArt } from '../components/EventCard';
import SeatMap from '../components/SeatMap';
import ConfirmationCard from '../components/ConfirmationCard';
import { ErrorState, Loading } from '../components/States';

export default function EventDetail() {
  const id = Number(useParams().id);
  const { user } = useAuth();
  const navigate = useNavigate();

  const [event, setEvent] = useState<EventSummary | null>(null);
  const [seats, setSeats] = useState<Seat[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);
  const [confirmation, setConfirmation] = useState<Reservation | null>(null);

  // Event info + seat availability always come from the backend.
  const refresh = useCallback(async () => {
    const [ev, seatData] = await Promise.all([api.event(id), api.seats(id)]);
    setEvent(ev);
    setSeats(seatData.seats);
    // Drop a selection that has since been reserved by someone else.
    setSelectedId((cur) => (cur !== null && seatData.seats.find((s) => s.id === cur)?.reserved ? null : cur));
  }, [id]);

  const initialLoad = useCallback(() => {
    setLoadError(null);
    if (!Number.isInteger(id) || id < 1) return setLoadError('Event not found.');
    refresh().catch((e: ApiError) => setLoadError(e.status === 404 ? 'Event not found.' : e.message));
  }, [id, refresh]);
  useEffect(initialLoad, [initialLoad]);

  const selectedSeat = seats?.find((s) => s.id === selectedId) ?? null;

  async function reserve() {
    if (!selectedSeat) return;
    if (!user) return navigate(`/signin?next=${encodeURIComponent(`/events/${id}`)}`);
    setBusy(true);
    setMessage(null);
    try {
      const r = await api.reserve(id, selectedSeat.id);
      setConfirmation(r);
      setSelectedId(null);
    } catch (err) {
      const e = err as ApiError;
      if (e.status === 409) {
        setMessage({ kind: 'error', text: `Seat ${selectedSeat.label} is no longer available. Someone else just reserved it. Please choose another seat.` });
        setSelectedId(null);
      } else if (e.status === 401) {
        return navigate(`/signin?next=${encodeURIComponent(`/events/${id}`)}`);
      } else {
        setMessage({ kind: 'error', text: e.message });
      }
    } finally {
      setBusy(false);
      await refresh().catch(() => {}); // refresh availability after every attempt
    }
  }

  if (loadError) return <div className="container"><ErrorState message={loadError} onRetry={initialLoad} /><Link to="/" className="btn btn-ghost">Back to events</Link></div>;
  if (!event || !seats) return <div className="container"><Loading label="Loading event…" /></div>;

  const soldOut = event.availableSeats === 0;

  return (
    <div className="container">
      <Link to="/" className="back-link">← All events</Link>
      <div className="event-header card">
        <EventArt event={event} large />
        <div className="event-header-body">
          <p className="eyebrow">{formatDateTime(event.startsAt)}</p>
          <h1 className="event-title">{event.title}</h1>
          <p className="muted">{event.venue} · {event.location}</p>
          <p>{event.description}</p>
          <div className="card-foot">
            <span className="price">{formatPrice(event.ticketPrice)} <small>per seat</small></span>
            <Availability event={event} />
          </div>
        </div>
      </div>

      <div className="reserve-layout">
        <section className="card seat-section" aria-labelledby="seats-h">
          <h2 id="seats-h">Choose your seat</h2>
          <p className="muted">{event.availableSeats} of {event.totalSeats} seats available</p>
          <SeatMap
            seats={seats}
            selectedId={selectedId}
            onSelect={(s) => { setMessage(null); setConfirmation(null); setSelectedId((cur) => (cur === s.id ? null : s.id)); }}
            disabled={busy}
          />
        </section>

        <aside className="card summary" aria-label="Reservation summary">
          {confirmation ? (
            <ConfirmationCard reservation={confirmation} onBookAnother={() => setConfirmation(null)} />
          ) : (
            <>
              <h2>Your reservation</h2>
              {soldOut && <p className="notice">This event is sold out.</p>}
              <dl className="detail-list">
                <div><dt>Seat</dt><dd>{selectedSeat ? selectedSeat.label : 'None selected'}</dd></div>
                <div><dt>Price</dt><dd>{formatPrice(event.ticketPrice)}</dd></div>
                <div><dt>Account</dt><dd>{user ? user.displayName : 'Not signed in'}</dd></div>
              </dl>
              {message && <p className={message.kind === 'error' ? 'alert alert-error' : 'alert'} role="alert">{message.text}</p>}
              <button className="btn btn-primary btn-block" onClick={reserve} disabled={!selectedSeat || busy}>
                {busy ? 'Reserving…' : user ? 'Reserve Seat' : 'Sign in to reserve'}
              </button>
              {!user && <p className="muted small">You can pick a seat first, then sign in with a demo identity.</p>}
              <p className="muted small">Demo reservation: no payment is taken.</p>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
