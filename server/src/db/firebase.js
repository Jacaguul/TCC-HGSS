// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAGhbNryhBmwsO1qDViaJvsKrx3Hj_Nqt4",
  authDomain: "hgss-teams.firebaseapp.com",
  projectId: "hgss-teams",
  storageBucket: "hgss-teams.firebasestorage.app",
  messagingSenderId: "209130842721",
  appId: "1:209130842721:web:92d8a54654a01b6e78d820",
  measurementId: "G-3Y7HN042H7"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
