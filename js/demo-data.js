export const sampleHalls = [
  { hallId:"hall-1", hallName:"Seminar Hall 1", capacity:120, description:"A spacious hall suitable for seminars, workshops and guest lectures.", imageURL:"" },
  { hallId:"hall-2", hallName:"Seminar Hall 2", capacity:80, description:"A modern hall for departmental meetings, presentations and events.", imageURL:"" }
];

const HALLS_KEY = "seminarHalls";
const BOOKINGS_KEY = "seminarBookings";

export function getDemoHalls() {
  const saved = localStorage.getItem(HALLS_KEY);
  if (saved) return JSON.parse(saved);
  localStorage.setItem(HALLS_KEY, JSON.stringify(sampleHalls));
  return sampleHalls;
}

export function saveDemoHall(hall) {
  const halls = getDemoHalls().map(item => item.hallId === hall.hallId ? { ...item, ...hall } : item);
  localStorage.setItem(HALLS_KEY, JSON.stringify(halls));
}

export function getDemoBookings() {
  const saved = localStorage.getItem(BOOKINGS_KEY);
  if (saved) return JSON.parse(saved);
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify([]));
  return [];
}

export function saveDemoBooking(booking) {
  const bookings = getDemoBookings();
  bookings.push(booking);
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(bookings));
  return booking;
}

export function updateDemoBooking(bookingId, changes) {
  const bookings = getDemoBookings().map(item => item.bookingId === bookingId ? { ...item, ...changes, updatedAt:new Date().toISOString() } : item);
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(bookings));
  return bookings.find(item => item.bookingId === bookingId);
}
