import { db, demoMode } from "./firebase-config.js";
import { collection, doc, getDocs, setDoc, query, where } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getDemoBookings, saveDemoBooking } from "./demo-data.js";

export function openBookingModal(hallId, date = "", startTime = "", endTime = "") {
  const modal = document.querySelector("#bookingModal");
  if (!modal) return;
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  if (hallId) document.querySelector("#bookingHallId").value = hallId;
  if (date) document.querySelector("#bookingDate").value = date;
  if (startTime) document.querySelector("#startTime").value = startTime;
  if (endTime) document.querySelector("#endTime").value = endTime;
  document.querySelector("#bookingFormMessage").textContent = "";
}

export function closeBookingModal() {
  const modal = document.querySelector("#bookingModal");
  if (!modal) return;
  document.activeElement?.blur();
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}

export function setupBookingForm(halls) {
  const form = document.querySelector("#bookingForm");
  const hallSelect = document.querySelector("#bookingHallId");
  if (!form || !hallSelect) return;

  hallSelect.innerHTML = halls.map(hall =>
    `<option value="${hall.hallId}">${hall.hallName} (Capacity ${hall.capacity})</option>`
  ).join("");

  const dateInput = document.querySelector("#bookingDate");
  dateInput.min = new Date().toISOString().slice(0, 10);

  document.querySelector("#closeBookingModal")?.addEventListener("click", closeBookingModal);
  document.querySelector("#bookingModal")?.addEventListener("click", event => {
    if (event.target.id === "bookingModal") closeBookingModal();
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    await submitBooking(halls);
  });
}

export async function submitBooking(halls) {
  const form = document.querySelector("#bookingForm");
  const message = document.querySelector("#bookingFormMessage");
  const data = Object.fromEntries(new FormData(form).entries());
  data.participants = Number(data.participants);
  data.status = "Pending";

  if (!form.checkValidity()) {
    message.textContent = "Please complete all mandatory fields.";
    form.reportValidity();
    return;
  }
  if (data.bookingDate < new Date().toISOString().slice(0, 10)) {
    message.textContent = "Past booking dates are not allowed.";
    return;
  }
  if (data.endTime <= data.startTime) {
    message.textContent = "End time must be later than start time.";
    return;
  }
  if (!Number.isInteger(data.participants) || data.participants < 1) {
    message.textContent = "Participants must be a positive number.";
    return;
  }
  const hall = halls.find(item => item.hallId === data.hallId);
  if (!hall || data.participants > hall.capacity) {
    message.textContent = `The number of participants cannot exceed ${hall?.capacity || "the"} hall capacity.`;
    return;
  }

  let existing;
  try {
    existing = await getBookingsForDate(data.hallId, data.bookingDate);
  } catch (error) {
    console.error("Could not check booking availability.", error);
    message.textContent = "Could not check availability. Please try again.";
    return;
  }
  const approvedConflict = existing.find(item =>
    item.status === "Approved" &&
    data.startTime < item.endTime &&
    data.endTime > item.startTime
  );
  if (approvedConflict) {
    message.textContent = "This time slot overlaps an approved booking. Please choose another time.";
    return;
  }
  const bookingId = `SH-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
  const booking = {
    ...data,
    bookingId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  if (demoMode) {
    saveDemoBooking(booking);
  } else {
    try {
      await setDoc(doc(db, "bookings", bookingId), booking);
    } catch (error) {
      console.error("Could not submit booking request.", error);
      message.textContent = "Your request could not be saved. Please try again later.";
      return;
    }
  }

  message.className = "form-message success";
  message.textContent = "Your booking request has been submitted successfully. Please wait for administrator approval.";
  form.reset();
  setTimeout(closeBookingModal, 2200);
  window.dispatchEvent(new CustomEvent("booking-submitted"));
  return bookingId;
}

export async function getBookingsForDate(hallId, bookingDate) {
  if (demoMode) {
    return getDemoBookings().filter(item => item.hallId === hallId && item.bookingDate === bookingDate);
  }
  const q = query(
    collection(db, "publicBookings"),
    where("hallId", "==", hallId),
    where("bookingDate", "==", bookingDate)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(item => item.data());
}
