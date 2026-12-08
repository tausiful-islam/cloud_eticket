-- Idempotent demo data: safe to run repeatedly (ON CONFLICT DO NOTHING everywhere).

INSERT INTO demo_users (display_name) VALUES
  ('Alex Morgan'), ('Sarah Johnson'), ('Daniel Smith')
ON CONFLICT (display_name) DO NOTHING;

INSERT INTO events (title, description, venue, location, starts_at, ticket_price) VALUES
 ('Neon Skyline Live',
  'An electrifying night of synth-pop and laser visuals with chart-topping headliners, performed under a canopy of light.',
  'Harborlight Arena', 'Seattle, WA', '2027-03-12 19:30:00-08', 89.00),
 ('The Last Orchard',
  'A critically acclaimed stage drama about three generations of a farming family deciding the fate of their land.',
  'Kingsley Theatre', 'Chicago, IL', '2027-03-26 20:00:00-06', 64.50),
 ('Midnight Jazz Sessions',
  'An intimate late-night set of modern jazz standards and improvisation from a rotating quartet of local legends.',
  'The Blue Room', 'New Orleans, LA', '2027-04-09 21:30:00-05', 45.00),
 ('Laugh Riot Comedy Night',
  'Five of the country''s sharpest stand-up comics in one riotous evening. Two-drink minimum not required, laughter is.',
  'Grand Mercer Hall', 'Austin, TX', '2027-04-23 19:00:00-05', 35.00),
 ('Symphony Under the Stars',
  'The Meridian Philharmonic performs Holst, Debussy and a world-premiere film-score suite in a spectacular hall.',
  'Meridian Concert Hall', 'Boston, MA', '2027-05-14 18:30:00-04', 110.00)
ON CONFLICT (title, starts_at) DO NOTHING;

-- 6 rows (A-F) x 8 seats = 48 seats per event.
INSERT INTO seats (event_id, seat_label, row_label, seat_number)
SELECT e.id, r.row_label || n.num, r.row_label, n.num
FROM events e
CROSS JOIN (VALUES ('A'),('B'),('C'),('D'),('E'),('F')) AS r(row_label)
CROSS JOIN generate_series(1, 8) AS n(num)
ON CONFLICT (event_id, seat_label) DO NOTHING;
