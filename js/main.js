import { db, demoMode } from "./firebase-config.js";
import { collection, onSnapshot } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getDemoHalls, getDemoBookings } from "./demo-data.js";
import { setupBookingForm, openBookingModal } from "./booking.js";
import { setupCalendar } from "./calendar.js";

const navToggle = document.querySelector("#navToggle");
const navLinks = document.querySelector("#navLinks");
navToggle?.addEventListener("click", () => navLinks.classList.toggle("open"));

let halls = [];

async function loadPublicData() {
  if (demoMode) {
    halls = getDemoHalls();
    renderHalls(getDemoBookings());
    setupBookingForm(halls);
    setupCalendar(halls);
    showDemoNotice();
  } else {
    onSnapshot(collection(db, "seminarHalls"), snapshot => {
      halls = snapshot.docs.map(doc => doc.data());
      setupHallSelectOnce();
      onSnapshot(collection(db, "publicBookings"), bookingSnapshot => {
        renderHalls(bookingSnapshot.docs.map(doc => doc.data()));
      });
    });
  }
}

let bookingFormReady = false;
function setupHallSelectOnce() {
  if (!bookingFormReady && halls.length) {
    setupBookingForm(halls);
    setupCalendar(halls);
    bookingFormReady = true;
  }
}

function renderHalls(bookings) {
  const grid = document.querySelector("#hallGrid");
  if (!halls.length) {
    grid.innerHTML = '<p class="loading">No seminar halls found. Add the two halls in Firebase Console.</p>';
    return;
  }
  const today = new Date().toISOString().slice(0, 10);
  grid.innerHTML = halls.map(hall => {
    const todayBookings = bookings.filter(item => item.hallId === hall.hallId && item.bookingDate === today && item.status !== "Rejected" && item.status !== "Cancelled");
    const now = new Date();
    const currentTime = `${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`;
    const approvedNow = todayBookings.find(item => item.status === "Approved" && currentTime >= item.startTime && currentTime < item.endTime);
    const pendingToday = todayBookings.some(item => item.status === "Pending");
    const status = approvedNow ? "booked" : pendingToday ? "pending" : "available";
    const label = status === "booked" ? "Booked" : status === "pending" ? "Pending Approval" : "Available";
    return `<article class="hall-card">
      <div class="hall-image">${hall.imageURL ? `<img src="${hall.imageURL}" alt="${hall.hallName}">` : hall.hallName.replace("Seminar ","")}</div>
      <div class="hall-body">
        <div class="hall-title-row"><h3>${hall.hallName}</h3><span class="badge ${status}">${label}</span></div>
        <p class="hall-description">${hall.description || "A college seminar hall available for academic events."}</p>
        <div class="hall-meta"><span><strong>Capacity</strong><br>${hall.capacity} participants</span><span><strong>Status</strong><br>Today</span></div>
        <div class="hall-actions">
          <a class="btn btn-outline" href="#booking-calendar">View Schedule</a>
          <button class="btn btn-primary" data-book-hall="${hall.hallId}">Book Now</button>
        </div>
      </div>
    </article>`;
  }).join("");
  grid.querySelectorAll("[data-book-hall]").forEach(button =>
    button.addEventListener("click", () => openBookingModal(button.dataset.bookHall))
  );
}

function showDemoNotice() {
  const section = document.querySelector("#seminar-halls");
  if (!document.querySelector("#demoNotice")) {
    const notice = document.createElement("p");
    notice.id = "demoNotice";
    notice.className = "form-message";
    notice.style.cssText = "background:#fff7d6;color:#806000;padding:10px;border-radius:8px";
    notice.textContent = "Demo mode: sample data is stored in this browser. Add your Firebase configuration to enable shared online data.";
    section.prepend(notice);
  }
}

loadPublicData();
