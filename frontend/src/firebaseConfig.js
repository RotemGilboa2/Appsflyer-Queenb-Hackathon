// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCJCq1IoTbduq9TIvGe6O48MTLqyWqGU1E",
  authDomain: "safe-night-f3182.firebaseapp.com",
  projectId: "safe-night-f3182",
  storageBucket: "safe-night-f3182.firebasestorage.app",
  messagingSenderId: "703487366859",
  appId: "1:703487366859:web:df1163a75ae2530d4ded4e",
  measurementId: "G-0787LDB9PH"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);