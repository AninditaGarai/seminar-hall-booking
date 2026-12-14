import { auth, db, functions, demoMode } from "./firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { collection, doc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { httpsCallable } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-functions.js";
import { getDemoHalls, getDemoBookings, saveDemoHall, updateDemoBooking } from "./demo-data.js";

let halls = [];
let bookings = [];

async function authorize() {
  if (demoMode) {
    if (sessionStorage.getItem("demoAdmin") !== "true") {
      window.location.href = "login.html";
      return;
    }
    halls = getDemoHalls();
    bookings = getDemoBookings();
    renderAll();
    return;
  }

  onAuthStateChanged(auth, async user => {
    if (!user) {
      window.location.href = "login.html";
      return;
    }
    const token = await user.getIdTokenResult(true);
    if (!token.claims.admin) {
      await signOut(auth);
      window.location.href = "login.html";
      return;
    }
    onSnapshot(collection(db, "seminarHalls"), snapshot => {
      halls = snapshot.docs.map(doc => doc.data());
      renderAll();
    });
    onSnapshot(collection(db, "bookings"), snapshot => {
      bookings = snapshot.docs.map(doc => doc.data());
      renderAll();
    });
  });
}

function renderAll() {
  renderStats();
  renderPending();
  renderApproved();
  renderHistory();
  renderHallManagement();
}

function renderStats() {
  const approved = bookings.filter(item => item.status === "Approved").length;
  const pending = bookings.filter(item => item.status === "Pending").length;
  const today = new Date().toISOString().slice(0, 10);
  const bookedHallIds = new Set(bookings
    .filter(item => item.status === "Approved" && item.bookingDate === today)
    .map(item => item.hallId));
  const available = halls.filter(hall => !bookedHallIds.has(hall.hallId)).length;
  document.querySelector("#statGrid").innerHTML = `
    ${statCard(halls.length, "Total Seminar Halls")}
    ${statCard(approved, "Total Approved Bookings")}
    ${statCard(pending, "Pending Requests")}
    ${statCard(available, "Available Seminar Halls")}
  `;
}

function statCard(value, label) {
  return `<article class="stat-card"><strong>${value}</strong><span>${label}</span></article>`;
}

function hallName(hallId) {
  return halls.find(hall => hall.hallId === hallId)?.hallName || hallId;
}

function table(headers, rows) {
  if (!rows.length) return `<p style="padding:18px">No records found.</p>`;
  return `<table><thead><tr>${headers.map(header => `<th>${header}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table>`;
}

function renderPending() {
  const rows = bookings.filter(item => item.status === "Pending").map(item => `<tr>
    <td>${item.bookingId}</td><td>${item.applicantName}</td><td>${item.email}</td><td>${item.department}</td>
    <td>${item.eventName}</td><td>${hallName(item.hallId)}</td><td>${item.bookingDate}<br>${item.startTime}-${item.endTime}</td>
    <td>${item.participants}</td><td><span class="badge pending">Pending</span></td>
    <td><div class="table-actions"><button class="btn btn-success" data-action="approve" data-id="${item.bookingId}">Approve</button><button class="btn btn-danger" data-action="reject" data-id="${item.bookingId}">Reject</button></div></td>
  </tr>`);
  document.querySelector("#pendingTable").innerHTML = table(["Booking ID","Applicant","Email","Department","Event","Hall","Date / Time","Participants","Status","Actions"], rows);
}

function renderApproved() {
  const rows = bookings.filter(item => item.status === "Approved").map(item => `<tr>
    <td>${item.bookingId}</td><td>${item.applicantName}</td><td>${item.eventName}</td><td>${hallName(item.hallId)}</td>
    <td>${item.bookingDate}</td><td>${item.startTime}-${item.endTime}</td><td><span class="badge available">Approved</span></td>
    <td><button class="btn btn-danger" data-action="cancel" data-id="${item.bookingId}">Cancel</button></td>
  </tr>`);
  document.querySelector("#approvedTable").innerHTML = table(["Booking ID","Applicant","Event","Hall","Date","Time","Status","Actions"], rows);
}

function renderHistory() {
  const rows = bookings.filter(item => ["Approved","Rejected","Cancelled"].includes(item.status)).map(item => `<tr>
    <td>${item.bookingId}</td><td>${item.eventName}</td><td>${hallName(item.hallId)}</td><td>${item.bookingDate}</td>
    <td>${item.startTime}-${item.endTime}</td><td><span class="badge ${item.status.toLowerCase()}">${item.status}</span></td>
  </tr>`);
  document.querySelector("#historyTable").innerHTML = table(["Booking ID","Event","Hall","Date","Time","Status"], rows);
}

function renderHallManagement() {
  document.querySelector("#hallAdminGrid").innerHTML = halls.map(hall => `<form class="hall-edit-card" data-hall-form="${hall.hallId}">
    <label>Hall Name<input name="hallName" value="${hall.hallName}" required></label>
    <label>Hall Capacity<input name="capacity" type="number" min="1" value="${hall.capacity}" required></label>
    <label>Hall Description<textarea name="description" required>${hall.description || ""}</textarea></label>
    <button class="btn btn-primary" type="submit">Save Hall</button>
  </form>`).join("");
}

async function changeBooking(bookingId, action) {
  if (demoMode) {
    if (action === "approve") {
      const target = bookings.find(item => item.bookingId === bookingId);
      const conflict = bookings.find(item =>
        item.status === "Approved" &&
        item.hallId === target.hallId &&
        item.bookingDate === target.bookingDate &&
        target.startTime < item.endTime &&
        target.endTime > item.startTime
      );
      if (conflict) {
        alert("This approval conflicts with another approved booking.");
        return;
      }
    }
    const status = action === "approve" ? "Approved" : action === "reject" ? "Rejected" : "Cancelled";
    updateDemoBooking(bookingId, { status });
    bookings = getDemoBookings();
    renderAll();
    return;
  }
  const functionName = action === "approve" ? "approveBooking" : action === "reject" ? "rejectBooking" : "cancelBooking";
  await httpsCallable(functions, functionName)({ bookingId });
}

document.addEventListener("click", async event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const action = button.dataset.action;
  if (action === "approve" && !confirm("Approve this booking?")) return;
  if ((action === "reject" || action === "cancel") && !confirm(`${action === "cancel" ? "Cancel" : "Reject"} this booking?`)) return;
  button.disabled = true;
  try {
    await changeBooking(button.dataset.id, action);
  } catch (error) {
    alert(error.message || "The operation could not be completed.");
  }
});

document.addEventListener("submit", async event => {
  const form = event.target.closest("[data-hall-form]");
  if (!form) return;
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form).entries());
  data.capacity = Number(data.capacity);
  data.hallId = form.dataset.hallForm;
  if (demoMode) {
    saveDemoHall(data);
    halls = getDemoHalls();
    renderAll();
  } else {
    await httpsCallable(functions, "updateHall")(data);
  }
});

document.querySelectorAll(".side-link").forEach(button => button.addEventListener("click", () => {
  document.querySelectorAll(".side-link").forEach(item => item.classList.remove("active"));
  document.querySelectorAll(".admin-section").forEach(item => item.classList.remove("active"));
  button.classList.add("active");
  document.querySelector(`#${button.dataset.section}`).classList.add("active");
  document.querySelector("#adminTitle").textContent = button.textContent;
}));

document.querySelector("#logoutButton")?.addEventListener("click", async () => {
  if (demoMode) sessionStorage.removeItem("demoAdmin");
  else await signOut(auth);
  window.location.href = "login.html";
});

authorize();
