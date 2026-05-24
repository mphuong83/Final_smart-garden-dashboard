import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey:            "AIzaSyCpiYwwC1qTw1k9-w-qP8WUeUc8RFs73xU",
  authDomain:        "smart-garden-esp32-f0a56.firebaseapp.com",
  databaseURL:       "https://smart-garden-esp32-f0a56-default-rtdb.firebaseio.com",
  projectId:         "smart-garden-esp32-f0a56",
  storageBucket:     "smart-garden-esp32-f0a56.firebasestorage.app",
  messagingSenderId: "320731651665",
  appId:             "1:320731651665:web:56187fd3b29fe4319ee270",
};

const app = initializeApp(firebaseConfig);

export const db = getDatabase(app);
export const auth = getAuth(app);