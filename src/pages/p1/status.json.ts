// Seats + countdown for pages outside Astro (public/link/index.html fetches this), so the booked count lives only in src/data/p1.ts.
import { CLASS_START, DATE, SEATS, SEATS_BOOKED } from '../../data/p1';

export function GET() {
  return new Response(JSON.stringify({ start: CLASS_START, date: DATE, seats: SEATS, booked: SEATS_BOOKED, left: SEATS - SEATS_BOOKED }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
