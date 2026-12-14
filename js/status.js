import { functions, demoMode } from "./firebase-config.js";
import { httpsCallable } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-functions.js";
import { getDemoBookings, getDemoHalls } from "./demo-data.js";

const form = document.querySelector("#statusForm");

form?.addEventListener("submit", async event => {
  event.preventDefault();
  const bookingId = document.querySelector("#statusBookingId").value.trim();
  const email = document.querySelector("#statusEmail").value.trim();
  const message = document.querySelector("#statusMessage");
  const result = document.querySelector("#statusResult");
  message.textContent = "";
  result.innerHTML = "";

  try {
    let booking;
    if (demoMode) {
      booking = getDemoBookings().find(item =>
        item.bookingId.toLowerCase() === bookingId.toLowerCase() &&
        item.email.toLowerCase() === email.toLowerCase()
      );
    } else {
      const response = await httpsCallable(functions, "getBookingStatus")({ bookingId, email });
      booking = response.data;
    }

    if (!booking) {
      message.textContent = "No matching booking was found.";
      return;
    }
    const hall = getDemoHalls().find(item => item.hallId === booking.hallId);
    const hallName = hall?.hallName || booking.hallName || booking.hallId;
    result.innerHTML = `<div class="status-result">
      <div><strong>Booking ID</strong>${booking.bookingId}</div>
      <div><strong>Status</strong><span class="badge ${booking.status.toLowerCase()}">${booking.status}</span></div>
      <div><strong>Event Name</strong>${booking.eventName}</div>
      <div><strong>Seminar Hall</strong>${hallName}</div>
      <div><strong>Date</strong>${booking.bookingDate}</div>
      <div><strong>Time</strong>${booking.startTime} - ${booking.endTime}</div>
    </div>`;
  } catch (error) {
    message.textContent = "Unable to check booking status.";
  }
});
