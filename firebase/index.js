const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");

initializeApp();
const db = getFirestore();

function requireAdmin(request) {
  if (!request.auth || request.auth.token.admin !== true) {
    throw new HttpsError("permission-denied", "Administrator authorization is required.");
  }
}

function overlaps(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && aEnd > bStart;
}

async function setBookingStatus(request, status) {
  requireAdmin(request);
  const bookingId = request.data?.bookingId;
  if (!bookingId) throw new HttpsError("invalid-argument", "A booking ID is required.");

  return db.runTransaction(async transaction => {
    const bookingRef = db.collection("bookings").doc(bookingId);
    const bookingDoc = await transaction.get(bookingRef);
    if (!bookingDoc.exists) throw new HttpsError("not-found", "Booking not found.");
    const booking = bookingDoc.data();

    if (status === "Approved") {
      const conflictQuery = db.collection("bookings")
        .where("hallId", "==", booking.hallId)
        .where("bookingDate", "==", booking.bookingDate)
        .where("status", "==", "Approved");
      const conflictDocs = await transaction.get(conflictQuery);
      for (const conflict of conflictDocs.docs) {
        if (conflict.id !== bookingId) {
          const data = conflict.data();
          if (overlaps(booking.startTime, booking.endTime, data.startTime, data.endTime)) {
            throw new HttpsError("failed-precondition", "This time slot overlaps another approved booking.");
          }
        }
      }
    }

    let publicBooking = null;
    if (status === "Approved") {
      const hallDoc = await transaction.get(db.collection("seminarHalls").doc(booking.hallId));
      const hallName = hallDoc.exists ? hallDoc.data().hallName : booking.hallId;
      publicBooking = {
        bookingId,
        hallId: booking.hallId,
        hallName,
        eventName: booking.eventName,
        bookingDate: booking.bookingDate,
        startTime: booking.startTime,
        endTime: booking.endTime,
        status
      };
    }

    transaction.update(bookingRef, { status, updatedAt: FieldValue.serverTimestamp() });
    if (publicBooking) {
      transaction.set(db.collection("publicBookings").doc(bookingId), publicBooking);
    } else if (status === "Cancelled" || status === "Rejected") {
      transaction.delete(db.collection("publicBookings").doc(bookingId));
    }
    return { success: true, status };
  });
}

exports.approveBooking = onCall(async request => setBookingStatus(request, "Approved"));
exports.rejectBooking = onCall(async request => setBookingStatus(request, "Rejected"));
exports.cancelBooking = onCall(async request => setBookingStatus(request, "Cancelled"));

exports.updateHall = onCall(async request => {
  requireAdmin(request);
  const { hallId, hallName, capacity, description } = request.data || {};
  if (!hallId || !hallName || !Number.isInteger(capacity) || capacity < 1) {
    throw new HttpsError("invalid-argument", "Valid hall information is required.");
  }
  await db.collection("seminarHalls").doc(hallId).update({ hallName, capacity, description: description || "" });
  return { success: true };
});

exports.getBookingStatus = onCall(async request => {
  const bookingId = request.data?.bookingId?.trim();
  const email = request.data?.email?.trim().toLowerCase();
  if (!bookingId || !email) throw new HttpsError("invalid-argument", "Booking ID and email are required.");
  const bookingDoc = await db.collection("bookings").doc(bookingId).get();
  if (!bookingDoc.exists) throw new HttpsError("not-found", "No matching booking was found.");
  const booking = bookingDoc.data();
  if (!booking.email || booking.email.toLowerCase() !== email) {
    throw new HttpsError("not-found", "No matching booking was found.");
  }
  const hallDoc = await db.collection("seminarHalls").doc(booking.hallId).get();
  return {
    bookingId: booking.bookingId,
    eventName: booking.eventName,
    hallName: hallDoc.exists ? hallDoc.data().hallName : booking.hallId,
    bookingDate: booking.bookingDate,
    startTime: booking.startTime,
    endTime: booking.endTime,
    status: booking.status
  };
});
