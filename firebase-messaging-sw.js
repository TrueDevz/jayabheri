// Firebase Messaging Service Worker
importScripts('https://www.gstatic.com/firebasejs/9.6.10/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.6.10/firebase-messaging-compat.js');

// Firebase configuration - must match your app.js config
const firebaseConfig = {
  apiKey: "AIzaSyDnaiHVbxhMa12dqUT5qkkEsoHyJ6y5tBA",
  authDomain: "adscms-230dc.firebaseapp.com",
  projectId: "adscms-230dc",
  storageBucket: "adscms-230dc.firebasestorage.app",
  messagingSenderId: "896763799086",
  appId: "1:896763799086:web:583576e30892518857e1bf"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Retrieve Firebase Messaging object
const messaging = firebase.messaging();

// Handle background messages
messaging.onBackgroundMessage(function(payload) {
  console.log('Received background message ', payload);
  
  // Customize notification here
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/icons/icon-192x192.png'
  };
  
  return self.registration.showNotification(notificationTitle, notificationOptions);
});