-- Initial schema. Applied once by `npm run db:migrate` (tracked in schema_migrations).

CREATE TABLE demo_users (
  id           SERIAL PRIMARY KEY,
  display_name TEXT NOT NULL UNIQUE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE events (
  id           SERIAL PRIMARY KEY,
  title        TEXT NOT NULL,
  description  TEXT NOT NULL,
  venue        TEXT NOT NULL,
  location     TEXT NOT NULL,
  starts_at    TIMESTAMPTZ NOT NULL,
  ticket_price NUMERIC(10,2) NOT NULL CHECK (ticket_price >= 0),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT events_title_starts_key UNIQUE (title, starts_at)
);
CREATE INDEX events_starts_at_idx ON events (starts_at);

CREATE TABLE seats (
  id          SERIAL PRIMARY KEY,
  event_id    INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  seat_label  TEXT NOT NULL,
  row_label   TEXT NOT NULL,
  seat_number INTEGER NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT seats_event_label_key UNIQUE (event_id, seat_label),
  -- lets reservations prove (seat_id, event_id) belong together
  CONSTRAINT seats_id_event_key UNIQUE (id, event_id)
);

-- Seat availability is DERIVED from the existence of a reservation row;
-- there is no editable "status" on seats.
CREATE TABLE reservations (
  id                SERIAL PRIMARY KEY,
  event_id          INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  seat_id           INTEGER NOT NULL,
  user_id           INTEGER NOT NULL REFERENCES demo_users(id),
  confirmation_code TEXT NOT NULL,
  status            TEXT NOT NULL DEFAULT 'CONFIRMED' CHECK (status IN ('CONFIRMED')),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- THE concurrency guard: one reservation per seat per event, enforced by the database.
  CONSTRAINT reservations_event_seat_key UNIQUE (event_id, seat_id),
  CONSTRAINT reservations_confirmation_code_key UNIQUE (confirmation_code),
  CONSTRAINT reservations_seat_event_fk FOREIGN KEY (seat_id, event_id)
    REFERENCES seats (id, event_id) ON DELETE CASCADE
);
CREATE INDEX reservations_user_idx ON reservations (user_id, created_at DESC);
