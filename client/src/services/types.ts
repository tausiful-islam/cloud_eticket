export interface User {
  id: number;
  displayName: string;
}

export interface EventSummary {
  id: number;
  title: string;
  description: string;
  venue: string;
  location: string;
  startsAt: string;
  ticketPrice: number;
  totalSeats: number;
  availableSeats: number;
}

export interface Seat {
  id: number;
  label: string;
  row: string;
  number: number;
  reserved: boolean;
}

export interface Reservation {
  id: number;
  confirmationCode: string;
  status: string;
  createdAt: string;
  eventId: number;
  eventTitle: string;
  venue: string;
  location: string;
  startsAt: string;
  seatLabel: string;
  userName: string;
}
