import { initializeApp } from "firebase/app";

const firebaseConfig = {
  apiKey: "AIzaSyDg5y2R5hkBomeNB-hyQYlb41R5aYzSt2k",
  authDomain: "savi-v3.firebaseapp.com",
  projectId: "savi-v3",
  storageBucket: "savi-v3.firebasestorage.app",
  messagingSenderId: "387544284910",
  appId: "1:387544284910:web:bcd91804a888c2ead5fdff",
  measurementId: "G-X2Z3YNE7FM"
};

export const firebaseApp = initializeApp(firebaseConfig);
