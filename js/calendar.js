import { db, demoMode } from "./firebase-config.js";
import { collection, onSnapshot } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getDemoBookings } from "./demo-data.js";
import { openBookingModal } from "./booking.js";

export function setupCalendar(halls) {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = "css/calendar.css";
  document.head.appendChild(link);

  const container = document.querySelector("#calendarApp");
  let current = new Date();
  current.setDate(1);
  let selected = new Date();
  let bookings = [];

  async function loadBookings() {
    if (demoMode) {
      bookings = getDemoBookings();
      render();
      return;
    }
    onSnapshot(collection(db, "publicBookings"), snapshot => {
      bookings = snapshot.docs.map(doc => doc.data());
      render();
    });
  }

  function dateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function statusForDay(hallId, date) {
    const dateKey = dateString(date);
    const dayBookings = bookings.filter(item => item.hallId === hallId && item.bookingDate === dateKey);
    return {
      approved: dayBookings.some(item => item.status === "Approved"),
      pending: dayBookings.some(item => item.status === "Pending")
    };
  }

  function render() {
    const monthName = current.toLocaleDateString("en-US", { month:"long", year:"numeric" });
    const firstDay = new Date(current.getFullYear(), current.getMonth(), 1).getDay();
    const daysInMonth = new Date(current.getFullYear(), current.getMonth() + 1, 0).getDate();
    const daysInPrevious = new Date(current.getFullYear(), current.getMonth(), 0).getDate();
    const cells = [];

    for (let i = 0; i < 42; i++) {
      let day, monthOffset = 0;
      if (i < firstDay) {
        day = daysInPrevious - firstDay + i + 1;
        monthOffset = -1;
      } else if (i >= firstDay + daysInMonth) {
        day = i - firstDay - daysInMonth + 1;
        monthOffset = 1;
      } else {
        day = i - firstDay + 1;
      }
      const date = new Date(current.getFullYear(), current.getMonth() + monthOffset, day);
      const outside = monthOffset !== 0;
      const approved = halls.some(hall => statusForDay(hall.hallId, date).approved);
      const pending = halls.some(hall => statusForDay(hall.hallId, date).pending);
      const dots = `${approved ? '<i style="background:#c92a2a"></i>' : '<i style="background:#198754"></i>'}${pending ? '<i style="background:#f5b700"></i>' : ""}`;
      cells.push(`<button class="calendar-day ${outside ? "outside" : ""} ${dateString(date) === dateString(selected) ? "selected" : ""}" data-date="${dateString(date)}">
        <span class="day-number">${day}</span><span class="day-dots">${dots}</span>
      </button>`);
    }

    container.innerHTML = `
      <div class="calendar-layout">
        <div class="calendar-card">
          <div class="calendar-toolbar">
            <button class="calendar-nav" id="previousMonth" aria-label="Previous month">&lt;</button>
            <h3>${monthName}</h3>
            <button class="calendar-nav" id="nextMonth" aria-label="Next month">&gt;</button>
          </div>
          <div class="calendar-week">${["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(day => `<div>${day}</div>`).join("")}</div>
          <div class="calendar-grid">${cells.join("")}</div>
        </div>
        <aside class="schedule-card">${renderSchedule()}</aside>
      </div>`;

    container.querySelector("#previousMonth").addEventListener("click", () => { current.setMonth(current.getMonth() - 1); render(); });
    container.querySelector("#nextMonth").addEventListener("click", () => { current.setMonth(current.getMonth() + 1); render(); });
    container.querySelectorAll(".calendar-day").forEach(day => day.addEventListener("click", () => {
      selected = new Date(`${day.dataset.date}T00:00:00`);
      render();
    }));
  }

  function renderSchedule() {
    const dateKey = dateString(selected);
    const formatted = selected.toLocaleDateString("en-US", { weekday:"long", month:"long", day:"numeric", year:"numeric" });
    const hallSchedules = halls.map(hall => {
      const dayBookings = bookings.filter(item =>
        item.hallId === hall.hallId &&
        item.bookingDate === dateKey &&
        item.status !== "Rejected" &&
        item.status !== "Cancelled"
      );
      const slots = [];
      for (let hour = 9; hour < 17; hour++) {
        const start = `${String(hour).padStart(2,"0")}:00`;
        const end = `${String(hour + 1).padStart(2,"0")}:00`;
        const match = dayBookings.find(item => start < item.endTime && end > item.startTime);
        if (match) {
          slots.push(`<div class="slot ${match.status.toLowerCase()}"><span>${start} - ${end}<br><strong>${match.status}</strong></span></div>`);
        } else {
          slots.push(`<div class="slot available"><span>${start} - ${end}<br><strong>Available</strong></span><button data-hall="${hall.hallId}" data-start="${start}" data-end="${end}">Book</button></div>`);
        }
      }
      return `<div class="schedule-hall"><h4>${hall.hallName}</h4>${slots.join("")}</div>`;
    }).join("");

    const html = `<h3>${formatted}</h3>${hallSchedules}`;
    setTimeout(() => {
      container.querySelectorAll(".slot button").forEach(button => button.addEventListener("click", () => {
        openBookingModal(button.dataset.hall, dateKey, button.dataset.start, button.dataset.end);
      }));
    }, 0);
    return html;
  }

  loadBookings();
  window.addEventListener("booking-submitted", loadBookings);
}
