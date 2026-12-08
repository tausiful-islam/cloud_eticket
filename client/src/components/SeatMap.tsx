import type { Seat } from '../services/types';

interface Props {
  seats: Seat[];
  selectedId: number | null;
  onSelect: (seat: Seat) => void;
  disabled?: boolean;
}

export default function SeatMap({ seats, selectedId, onSelect, disabled }: Props) {
  const rows = new Map<string, Seat[]>();
  for (const s of seats) rows.set(s.row, [...(rows.get(s.row) ?? []), s]);

  return (
    <div className="seatmap">
      <div className="stage" aria-hidden="true">STAGE</div>
      <div className="seat-grid" role="group" aria-label="Seat map">
        {[...rows.entries()].map(([row, rowSeats]) => (
          <div className="seat-row" key={row}>
            <span className="row-label" aria-hidden="true">{row}</span>
            {rowSeats.map((seat) => {
              const selected = seat.id === selectedId;
              const state = seat.reserved ? 'reserved' : selected ? 'selected' : 'available';
              return (
                <button
                  key={seat.id}
                  type="button"
                  className={`seat seat-${state}`}
                  disabled={seat.reserved || disabled}
                  aria-pressed={selected}
                  aria-label={`Seat ${seat.label}, ${seat.reserved ? 'reserved' : selected ? 'selected' : 'available'}`}
                  onClick={() => onSelect(seat)}
                >
                  {seat.number}
                </button>
              );
            })}
            <span className="row-label" aria-hidden="true">{row}</span>
          </div>
        ))}
      </div>
      <ul className="legend" aria-label="Legend">
        <li><span className="seat seat-available legend-seat" /> Available</li>
        <li><span className="seat seat-selected legend-seat" /> Selected</li>
        <li><span className="seat seat-reserved legend-seat" /> Reserved</li>
      </ul>
    </div>
  );
}
