import { Link } from 'react-router-dom';
import type { Reservation } from '../services/types';
import { formatDateTime } from '../services/format';

export default function ConfirmationCard({ reservation, onBookAnother }: { reservation: Reservation; onBookAnother?: () => void }) {
  const rows: [string, string][] = [
    ['Event', reservation.eventTitle],
    ['Venue', `${reservation.venue}, ${reservation.location}`],
    ['Date', formatDateTime(reservation.startsAt)],
    ['Seat', reservation.seatLabel],
    ['Status', reservation.status],
    ['Reserved for', reservation.userName],
  ];
  return (
    <section className="confirmation" aria-live="polite" aria-labelledby="confirm-title">
      <div className="confirm-head">
        <span className="check" aria-hidden="true">✓</span>
        <h2 id="confirm-title">Reservation confirmed</h2>
      </div>
      <div className="code-box">
        <span className="code-label">Confirmation code</span>
        <span className="code">{reservation.confirmationCode}</span>
      </div>
      <dl className="detail-list">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{k === 'Status' ? <span className="pill pill-ok">{v}</span> : v}</dd>
          </div>
        ))}
      </dl>
      <div className="confirm-actions">
        <Link to="/reservations" className="btn btn-primary">View my reservations</Link>
        {onBookAnother && <button className="btn btn-ghost" onClick={onBookAnother}>Reserve another seat</button>}
      </div>
    </section>
  );
}
