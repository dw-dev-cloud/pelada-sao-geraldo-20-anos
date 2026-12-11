// ========================================
// 🔥 FIREBASE INIT — PSG Pelada São Geraldo
// Versão COMPAT (sem module, sem build)
// ========================================

// Tuas chaves (públicas por design — pode commitar)
const firebaseConfig = {
  apiKey: "AIzaSyDxLpxX0bZbmRnfBEDydaBdbKOCnX3bKLc",
  authDomain: "psg-pelada-sao-geraldo.firebaseapp.com",
  projectId: "psg-pelada-sao-geraldo",
  storageBucket: "psg-pelada-sao-geraldo.firebasestorage.app",
  messagingSenderId: "877874913658",
  appId: "1:877874913658:web:7646126ace204186b976c3"
};

// Inicializa (usa o global "firebase" que vem dos scripts compat)
const app = firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();

// Expõe globalmente pros outros scripts usarem
window.firebaseApp = app;
window.db = db;
window.auth = auth;

console.log('🔥 FIREBASE CONECTADO!');
console.log('📦 Projeto:', firebaseConfig.projectId);
console.log('🗄️ Firestore:', db ? 'OK' : 'ERRO');
console.log('🔐 Auth:', auth ? 'OK' : 'ERRO');