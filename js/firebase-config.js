// Replace every PLACEHOLDER value with the web app configuration from Firebase Console.
// This file contains public Firebase configuration only - never service account keys.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFunctions } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-functions.js";

export const firebaseConfig = {
  apiKey: "PLACEHOLDER_API_KEY",
  authDomain: "PLACEHOLDER_PROJECT.firebaseapp.com",
  projectId: "PLACEHOLDER_PROJECT",
  storageBucket: "PLACEHOLDER_PROJECT.appspot.com",
  messagingSenderId: "PLACEHOLDER_SENDER_ID",
  appId: "PLACEHOLDER_APP_ID"
};

export const demoMode = firebaseConfig.apiKey.startsWith("PLACEHOLDER");
export let app = null;
export let db = null;
export let auth = null;
export let functions = null;

if (!demoMode) {
  app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  auth = getAuth(app);
  functions = getFunctions(app);
}
