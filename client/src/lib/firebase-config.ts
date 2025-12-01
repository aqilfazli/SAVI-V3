import { initializeApp } from "firebase/app";

const env = import.meta.env as any;

export const firebaseConfig = {
  apiKey: "AIzaSyCredxatxc1elz8BtbOcTta2sCs2_JWVec",
  authDomain: "pemweb10.firebaseapp.com",
  projectId: "pemweb10",
  storageBucket: "pemweb10.firebasestorage.app",
  messagingSenderId: "503670170448",
  appId: "1:503670170448:web:d72d92766a631c07e08255",
  measurementId: "G-LEG96L3ZYM",
};

export const firebaseApp = initializeApp(firebaseConfig);
