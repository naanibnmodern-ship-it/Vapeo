import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBA1YOMXAMiNQnMsp7aiYFLZ5GDGyPpD7I",
  authDomain: "vapeo-9915a.firebaseapp.com",
  projectId: "vapeo-9915a",
  storageBucket: "vapeo-9915a.firebasestorage.app",
  messagingSenderId: "842941542751",
  appId: "1:842941542751:web:7f1d01320b02d40c3a86ea",
  measurementId: "G-BGT3MZ55HB"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export { signInWithEmailAndPassword };
