import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import type { EventSummary } from '../services/types';
import { formatDateTime, formatPrice } from '../services/format';
import EventCard, { Availability, EventArt } from '../components/EventCard';
import { EmptyState, ErrorState, Loading } from '../components/States';

export default function Home() {
  const [events, setEvents] = useState<EventSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    api.events().then(setEvents).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const featured = events?.[0];
  const upcoming = events?.slice(1) ?? [];

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <p className="eyebrow eyebrow-light">Live events · Reserve your seat</p>
          <h1>Find your next unforgettable night.</h1>
          <p className="hero-sub">Browse concerts, theatre and comedy, pick the exact seat you want, and get your confirmation in seconds.</p>
          <a href="#events" className="btn btn-light">Browse events</a>
        </div>
      </section>

      <div className="container" id="events">
        {error && <ErrorState message={error} onRetry={load} />}
        {!events && !error && <Loading label="Loading events…" />}
        {events && events.length === 0 && <EmptyState title="No events yet">Check back soon, new events are on the way.</EmptyState>}

        {featured && (
          <section aria-labelledby="featured-h" className="section">
            <h2 id="featured-h" className="section-title">Featured event</h2>
            <article className="featured card">
              <EventArt event={featured} large />
              <div className="featured-body">
                <p className="eyebrow">{formatDateTime(featured.startsAt)}</p>
                <h3 className="featured-title">{featured.title}</h3>
                <p className="muted">{featured.venue} · {featured.location}</p>
                <p>{featured.description}</p>
                <div className="card-foot">
                  <span className="price">from {formatPrice(featured.ticketPrice)}</span>
                  <Availability event={featured} />
                </div>
                <Link to={`/events/${featured.id}`} className="btn btn-primary">Select seats</Link>
              </div>
            </article>
          </section>
        )}

        {upcoming.length > 0 && (
          <section aria-labelledby="upcoming-h" className="section">
            <h2 id="upcoming-h" className="section-title">Upcoming events</h2>
            <div className="grid">
              {upcoming.map((e) => <EventCard key={e.id} event={e} />)}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
