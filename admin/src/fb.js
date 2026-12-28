import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: 'AIzaSyC8DEN85lUjBEYAVoWR0EtO9ZnXYQqIQNE',
  authDomain: 'souqyemen.firebaseapp.com',
  projectId: 'souqyemen',
  storageBucket: 'souqyemen.firebasestorage.app',
  messagingSenderId: '322184007472',
  appId: '1:322184007472:web:17cec5a1203057b47482f5'
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const SITE = 'https://souqyemen.web.app';
