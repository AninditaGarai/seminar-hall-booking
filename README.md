# College Seminar Hall Booking Management System

A beginner-friendly, responsive seminar hall booking website built with HTML, CSS and Vanilla JavaScript. Firebase Firestore stores bookings, Firebase Authentication protects the administrator login, and Firebase Cloud Functions provide trusted approval validation.

## Features

- Public homepage and two seminar hall cards
- Monthly booking calendar with previous/next month navigation
- Hourly time-slot availability
- Booking request form with validation and overlap warnings
- Booking status lookup
- Firebase administrator login with custom claims
- Pending, approved, rejected and cancelled booking views
- Hall management
- Real-time Firestore updates
- Responsive desktop, tablet and mobile layouts

## Folder Structure

```text
seminar-hall-booking/
├── index.html
├── login.html
├── admin.html
├── booking-status.html
├── css/
├── js/
├── firebase/
├── firebase.json
└── README.md
```

## Run with VS Code Live Server

1. Open this project folder in VS Code.
2. Install the **Live Server** extension by Ritwick Dey.
3. Open `index.html`.
4. Click **Go Live** in the VS Code status bar.
5. Visit `http://127.0.0.1:5500/`.

Do not open the files with `file://`. JavaScript modules require Live Server or another local web server.

## Demo Mode

Before Firebase configuration is added, the project runs in clearly labelled demo mode:

- Demo administrator email: `admin@college.edu`
- Demo administrator password: `admin123`
- Demo data is stored in browser `localStorage`
- Demo mode is for interface testing only and is not secure
- Demo data will disappear if browser storage is cleared

The homepage shows a demo-mode notice. Replace the placeholders in `js/firebase-config.js` to use real shared Firebase data.

## Firebase Setup

1. Sign in to the [Firebase Console](https://console.firebase.google.com/).
2. Create a project.
3. Open **Build > Authentication** and enable **Email/Password**.
4. Open **Build > Firestore Database**, create a database and choose a region.
5. Open **Project settings > Your apps**, register a Web app and copy its configuration.
6. Replace the placeholder values in `js/firebase-config.js`.
7. In Authentication > Settings > Authorized domains, ensure `127.0.0.1` and `localhost` are present.
8. Create a user in Firebase Authentication for the administrator.
9. Deploy the Cloud Functions and set that user's Firebase Admin custom claim.

## Add the Two Seminar Halls

In Firestore create a collection named `seminarHalls`. Add two documents:

- Document ID: `hall-1`
- Fields: `hallId` = `"hall-1"`, `hallName` = `"Seminar Hall 1"`, `capacity` = `120`, `description` = `"A spacious hall..."`, `imageURL` = `""`

- Document ID: `hall-2`
- Fields: `hallId` = `"hall-2"`, `hallName` = `"Seminar Hall 2"`, `capacity` = `80`, `description` = `"A modern hall..."`, `imageURL` = `""`

## Create and Authorize the Admin

Firebase custom claims should be set from a trusted environment using Firebase Admin SDK. Never place a service account key in this frontend folder.

Example Node.js setup script, run only by the developer on a trusted machine:

```js
const admin = require("firebase-admin");
admin.initializeApp();

admin.auth().getUserByEmail("admin@college.edu")
  .then(user => admin.auth().setCustomUserClaims(user.uid, { admin: true }))
  .then(() => console.log("Admin claim added"))
  .catch(console.error);
```

The Firebase CLI setup can use an ADC credential, and no private key belongs in the website.

## Deploy Firestore Rules and Cloud Functions

The frontend does not require npm or Node.js, but the optional backend deployment tools do.

```bash
npm install -g firebase-tools
firebase login
firebase use YOUR_PROJECT_ID
cd firebase
npm install
cd ..
firebase deploy --only firestore:rules,functions
```

If you only need to test the rules, deploy:

```bash
firebase deploy --only firestore:rules
```

The Cloud Functions provide:

- `approveBooking`
- `rejectBooking`
- `cancelBooking`
- `updateHall`
- `getBookingStatus`

They validate the administrator custom claim and perform server-side overlap checks when approving.

## Apply Firestore Security Rules

Deploy `firebase/firestore.rules` as shown above. The rules:

- Allow public reading of seminar hall information
- Allow public booking request creation in Pending status
- Prevent public reading or modifying private booking details
- Protect approval and hall updates by requiring `admin == true`
- Keep only approved, non-private calendar data in `publicBookings`
- Allow `read` on `bookings` only to an authenticated administrator

Direct approval through Firestore is not allowed. The admin dashboard uses Cloud Functions for approved/rejected/cancelled changes.

## Testing Checklist

1. Open the homepage and confirm both hall cards are visible.
2. Move through the calendar months and select dates.
3. Submit a valid booking request.
4. Use the status page with the Booking ID and email.
5. Log in using the Firebase admin account.
6. Open Pending Requests and approve or reject the booking.
7. Confirm approved bookings appear on the calendar and approved table.
8. Cancel an approved booking and confirm the slot becomes available.
9. Try overlapping approved time slots and confirm approval is blocked.
10. Refresh the page and confirm Firestore data remains.
11. Test mobile layouts in Live Server.

## Common Errors

**Firebase: "Missing or insufficient permissions"**
Check the deployed security rules and confirm the admin custom claim is set.

**Login says account is not authorized**
Sign out, set the `admin: true` custom claim, then sign in again. Custom claims can require refreshing or reloading the token.

**No halls appear**
Create the `seminarHalls` collection and add `hall-1` and `hall-2`.

**CORS or module loading error**
Open the project through Live Server at `127.0.0.1:5500`, not with double-click/file URLs.

**Cloud function unavailable**
Run `firebase deploy --only functions` and verify the function region matches `getFunctions(app)`.
