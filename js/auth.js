import { auth, demoMode } from "./firebase-config.js";
import { signInWithEmailAndPassword, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

const form = document.querySelector("#loginForm");

form?.addEventListener("submit", async event => {
  event.preventDefault();
  const email = document.querySelector("#loginEmail").value.trim();
  const password = document.querySelector("#loginPassword").value;
  const message = document.querySelector("#loginMessage");
  message.className = "form-message";

  if (demoMode) {
    if (email === "admin@college.edu" && password === "admin123") {
      sessionStorage.setItem("demoAdmin", "true");
      window.location.href = "admin.html";
      return;
    }
    message.textContent = "Invalid demo credentials.";
    return;
  }

  try {
    const result = await signInWithEmailAndPassword(auth, email, password);
    const token = await result.user.getIdTokenResult(true);
    if (!token.claims.admin) {
      message.textContent = "This account is not authorized as an administrator.";
      return;
    }
    window.location.href = "admin.html";
  } catch (error) {
    message.textContent = "Invalid email or password.";
  }
});
