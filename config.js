// 1) Collez ici la configuration de votre projet Firebase
//    (Console Firebase > Paramètres du projet > Vos applications > Application Web > Configuration).
export const firebaseConfig = {
  apiKey: "AIzaSyAxLLku-cPW9a5LpdFtLBQ0yLHTn-J5v5U",
  authDomain: "guide-diagnostic-sahel.firebaseapp.com",
  projectId: "guide-diagnostic-sahel",
  storageBucket: "guide-diagnostic-sahel.firebasestorage.app",
  messagingSenderId: "876441965502",
  appId: "1:876441965502:web:951a936add20ffb61f5fef"
};

// 2) Votre adresse e-mail d'administrateur (la même que dans firestore.rules).
export const ADMIN_EMAIL = "hananicheikh26@gmail.com";

// 3) Copie des photos dans votre Google Drive : collez ici l'adresse du script Google (se termine par /exec).
//    Laissez vide pour ne pas copier les photos dans Drive.
export const DRIVE_URL = "https://script.google.com/macros/s/AKfycbyWw_Zw6qpZIeyTEoA2r9kLPe8xDOibMLeEwFD95TKHdcVqLetMdIwMVumQsjckalJwjg/exec";
