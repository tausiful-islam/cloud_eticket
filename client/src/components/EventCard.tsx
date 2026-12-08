import { Link } from 'react-router-dom';
import type { EventSummary } from '../services/types';
import { formatDate, formatPrice, formatTime, themeFor } from '../services/format';

export function EventArt({ event, large = false }: { event: EventSummary; large?: boolean }) {
  return (
    <div className={`art ${themeFor(event.id)} ${large ? 'art-large' : ''}`} aria-hidden="true">
      <span className="art-initial">{event.title.charAt(0)}</span>
    </div>
  );
}

export function Availability({ event }: { event: EventSummary }) {
  const { availableSeats, totalSeats } = event;
  if (availableSeats === 0) return <span className="pill pill-sold">Sold out</span>;
  const low = availableSeats / totalSeats <= 0.2;
  return (
    <span className={`pill ${low ? 'pill-low' : 'pill-ok'}`}>
      {low ? `Only ${availableSeats} left` : `${availableSeats} seats available`}
    </span>
  );
}

export default function EventCard({ event }: { event: EventSummary }) {
  return (
    <article className="card event-card">
      <Link to={`/events/${event.id}`} className="card-link" aria-label={`${event.title}, view event`}>
        <EventArt event={event} />
        <div className="card-body">
          <p className="eyebrow">{formatDate(event.startsAt)} · {formatTime(event.startsAt)}</p>
          <h3 className="card-title">{event.title}</h3>
          <p className="muted">{event.venue} · {event.location}</p>
          <div className="card-foot">
            <span className="price">from {formatPrice(event.ticketPrice)}</span>
            <Availability event={event} />
          </div>
        </div>
      </Link>
    </article>
  );
}
