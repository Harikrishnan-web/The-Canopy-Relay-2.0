import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { initializeAuth, browserSessionPersistence, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getFirestore, collection, onSnapshot } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

// Firebase web configuration — already configured for Canopy Relay.
const firebaseConfig = {
  apiKey: "AIzaSyCIKtINSEbELsuS80DxKcLaRrXaCG76W9I",
  authDomain: "the-canopy-relay.firebaseapp.com",
  projectId: "the-canopy-relay",
  storageBucket: "the-canopy-relay.firebasestorage.app",
  messagingSenderId: "396277706873",
  appId: "1:396277706873:web:ca507a6263e33a7346a4a8",
  measurementId: "G-5DM1MQ55JJ"
};

const ADMIN_UID = "t9Q3NNVyEudy8OlvFlvoxe1r59n2";

const $ = id => document.getElementById(id);
const count = 53;
const format = value => Number.isFinite(value) ? value.toFixed(1) : "—";
const date = value => value ? new Date(value).toLocaleString() : "—";

function status(message, error = false) {
  $("status").textContent = message;
  $("status").dataset.error = String(error);
}

function clearDashboard() {
  $("dashboard").hidden = true;
  $("positions").replaceChildren();
  $("coverage").textContent = "—";
  $("coverageBar").value = 0;
  $("average").textContent = "—";
  $("lastReading").textContent = "—";
}

function render(snapshot) {
  const readings = new Map();
  for (const doc of snapshot.docs) {
    const r = doc.data();
    if (Number.isInteger(r.position) && r.position >= 1 && r.position <= count
        && doc.id === String(r.position)
        && Number.isFinite(r.healthScore) && r.healthScore >= 0 && r.healthScore <= 100) {
      readings.set(r.position, r);
    }
  }

  const all = [...readings.values()];
  const latest = Math.max(0, ...all.map(r => r.receivedAt?.toMillis() ?? 0));
  $("coverage").textContent = `${all.length} of ${count}`;
  $("coverageBar").value = all.length;
  $("average").textContent = all.length
    ? format(all.reduce((sum, r) => sum + r.healthScore, 0) / all.length) + " / 100"
    : "—";
  $("lastReading").textContent = date(latest);

  const rows = document.createDocumentFragment();
  for (let i = 1; i <= count; i++) {
    const r = readings.get(i);
    const row = document.createElement("tr");
    if (!r) row.className = "unmeasured";
    const heading = document.createElement("th");
    heading.scope = "row";
    heading.textContent = String(i).padStart(2, "0");
    row.append(heading);
    const values = [
      format(r?.healthScore),
      format(r?.temperatureC),
      format(r?.humidityPercent),
      format(r?.soilMoisturePercent),
      date(r?.receivedAt?.toMillis())
    ];
    values.forEach((value, index) => {
      const td = document.createElement("td");
      td.textContent = value;
      if (index === 0 && r) td.className = "score";
      row.append(td);
    });
    rows.append(row);
  }
  $("positions").replaceChildren(rows);
  $("dashboard").hidden = false;
  status("Connected · live readings");
}

function start() {
  const app = initializeApp(firebaseConfig);
  const auth = initializeAuth(app, { persistence: browserSessionPersistence });
  const db = getFirestore(app);
  let unsubscribe = () => {};
  let session = 0;
  let loginMessage = "";

  onAuthStateChanged(auth, user => {
    const current = ++session;
    unsubscribe();
    clearDashboard();
    $("login").hidden = Boolean(user);
    $("logout").hidden = !user;
    $("loginButton").disabled = false;

    if (!user) {
      status(loginMessage, Boolean(loginMessage));
      loginMessage = "";
      return;
    }

    if (user.uid !== ADMIN_UID) {
      loginMessage = "Access denied. Use your authorized administrator account.";
      status(loginMessage, true);
      signOut(auth).catch(() => status("Access denied. Close this tab.", true));
      return;
    }

    status("Verifying admin access…");
    // Firestore rules authorize the exact admin UID, not the visibility of this page.
    unsubscribe = onSnapshot(collection(db, "positions"), { includeMetadataChanges: true },
      snapshot => {
        if (current !== session) return;
        // Never render cached readings before the server authorizes this session.
        if (snapshot.metadata.fromCache) {
          clearDashboard();
          status("Waiting for a secure connection…");
          return;
        }
        render(snapshot);
      },
      async error => {
        if (current !== session) return;
        clearDashboard();
        loginMessage = error.code === "permission-denied"
          ? "Access denied. Use the authorized administrator account."
          : "Could not load readings. Check your connection and configuration.";
        status(loginMessage, true);
        try { await signOut(auth); } catch { status("Could not sign out. Close this tab.", true); }
      });
  }, () => status("Authentication unavailable. Check your configuration.", true));

  $("loginForm").addEventListener("submit", async event => {
    event.preventDefault();
    $("loginButton").disabled = true;
    const email = $("email").value.trim();
    const password = $("password").value;
    $("password").value = "";
    status("Signing in…");
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch {
      status("Sign in failed. Check your credentials and try again.", true);
      $("loginButton").disabled = false;
    }
  });

  $("logout").addEventListener("click", async () => {
    try {
      await signOut(auth);
    } catch {
      status("Could not sign out. Try again.", true);
    }
  });
}

try {
  start();
} catch {
  status("Firebase could not initialize. Check your connection.", true);
}
