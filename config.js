// 1) Collez ici la configuration de votre projet Firebase
//    (Console Firebase > Paramètres du projet > Vos applications > Application Web > Configuration).
export const firebaseConfig = {
  apiKey: "AIzaSyD515R0WH3p5fqJILHP0Jd_VCVoAgpQx8M",
  authDomain: "guide-diagnostic.firebaseapp.com",
  projectId: "guide-diagnostic",
  storageBucket: "guide-diagnostic.firebasestorage.app",
  messagingSenderId: "769440370084",
  appId: "1:769440370084:web:47a152c913bc3c0d298531",
  measurementId: "G-B57QQ72QYX"
};

// 2) Votre adresse e-mail d'administrateur (la même que dans firestore.rules).
export const ADMIN_EMAIL = "hanani.cheikh@iav.ac.ma";

// 3) Copie des photos dans votre Google Drive : collez ici l'adresse du script Google (se termine par /exec).
//    Laissez vide pour ne pas copier les photos dans Drive.
export const DRIVE_URL = "https://script.google.com/macros/s/AKfycbyWw_Zw6qpZIeyTEoA2r9kLPe8xDOibMLeEwFD95TKHdcVqLetMdIwMVumQsjckalJwjg/exec";
