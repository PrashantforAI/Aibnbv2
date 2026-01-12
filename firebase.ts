// Fix: Use compat imports to resolve "no exported member" errors for modular exports
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import 'firebase/compat/firestore';
import 'firebase/compat/storage';

const firebaseConfig = {
  apiKey: "AIzaSyAlMW2OOda6y4Le7T9gylceXALRD2jHtTg",
  authDomain: "staysphere-nsmv7.firebaseapp.com",
  projectId: "staysphere-nsmv7",
  storageBucket: "staysphere-nsmv7.firebasestorage.app",
  messagingSenderId: "466407366315",
  appId: "1:466407366315:web:c9ac5d45774959f6d2a1ee"
};

// Initialize Firebase using the compat app instance
const app = firebase.initializeApp(firebaseConfig);

// Export compat service instances
export const auth = firebase.auth();
export const db = firebase.firestore();
export const storage = firebase.storage();
export const googleProvider = new firebase.auth.GoogleAuthProvider();

export default app;