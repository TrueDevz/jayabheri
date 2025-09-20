/*
  app.js
  Fetches news and ads from Google Apps Script API and renders feed.
  Replace API_URL with your deployed Apps Script web app URL.
*/

const API_URL = "https://script.google.com/macros/s/AKfycbyRGc64KGE0eZcorPVU1fo6Y7ujSZaBrU15Q5tKxYZBZVJ3ZX_W944psfF_GcMDIHa2Eg/exec"; // <-- Replace this

// Firebase configuration - REPLACE THESE VALUES WITH YOUR ACTUAL FIREBASE CONFIG
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDnaiHVbxhMa12dqUT5qkkEsoHyJ6y5tBA",
  authDomain: "adscms-230dc.firebaseapp.com",
  projectId: "adscms-230dc",
  storageBucket: "adscms-230dc.firebasestorage.app",
  messagingSenderId: "896763799086",
  appId: "1:896763799086:web:583576e30892518857e1bf"
};

// Add this to make Firebase work with the deployed site
if (!FIREBASE_CONFIG.measurementId) {
  // Add your measurement ID if you have Google Analytics enabled
  // FIREBASE_CONFIG.measurementId = "G-XXXXXXXXXX";
}

// Firebase Messaging instance
let messaging = null;
let firebaseApp = null;

// Initialize Firebase if available
function initializeFirebase() {
  // Check if Firebase is already loaded
  if (typeof firebase !== 'undefined' && typeof firebase.messaging !== 'undefined') {
    try {
      // Check if Firebase is already initialized
      if (!firebase.apps.length) {
        firebaseApp = firebase.initializeApp(FIREBASE_CONFIG);
        console.log('Firebase initialized as new app');
      } else {
        firebaseApp = firebase.app(); // Use existing app
        console.log('Using existing Firebase app');
      }
      
      // Initialize messaging with useServiceWorker option to prevent default SW registration
      messaging = firebase.messaging(firebaseApp);
      console.log('Firebase Messaging initialized successfully');
      
      // Handle incoming messages when the app is in the foreground
      messaging.onMessage((payload) => {
        console.log('Message received in foreground: ', payload);
        
        // Extract notification data
        const notificationTitle = payload.notification?.title || 'Jayabheri News';
        const notificationOptions = {
          body: payload.notification?.body || 'You have a new notification',
          icon: payload.notification?.icon || '/icons/icon-192x192.png',
          badge: payload.notification?.badge || '/icons/icon-72x72.png',
          data: {
            url: payload.notification?.click_action || payload.data?.url || '/'
          }
        };
        
        // Show notification if browser supports it
        if (navigator.serviceWorker && Notification.permission === 'granted') {
          navigator.serviceWorker.ready.then(registration => {
            registration.showNotification(notificationTitle, notificationOptions);
          });
        }
        
        // Also show a visual notification in the UI
        showInAppNotification(notificationTitle, notificationOptions.body);
      });
      
      // Get initial token
      messaging.getToken()
        .then((currentToken) => {
          if (currentToken) {
            console.log('Current FCM token:', currentToken.substring(0, 50) + '...');
            // Send the token to your server
            sendFCMTokenToServer(currentToken);
          } else {
            console.log('No registration token available. Request permission to generate one.');
          }
        }).catch((err) => {
          console.log('An error occurred while retrieving token. ', err);
        });
      
      // Handle token refresh using the new approach
      // We need to periodically check for token updates
      setInterval(() => {
        if (messaging) {
          messaging.getToken()
            .then((currentToken) => {
              if (currentToken) {
                console.log('FCM token refreshed:', currentToken.substring(0, 50) + '...');
                // Send the token to your server
                sendFCMTokenToServer(currentToken);
              }
            }).catch((err) => {
              console.log('Error retrieving refreshed token: ', err);
            });
        }
      }, 3600000); // Check every hour
      
      return true;
    } catch (error) {
      console.error('Error initializing Firebase:', error);
      return false;
    }
  } else {
    console.log('Firebase not available, using Web Push API fallback');
    return false;
  }
}

// Function to show in-app notifications
function showInAppNotification(title, body) {
  // Create a simple notification banner
  const notification = document.createElement('div');
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: #4361ee;
    color: white;
    padding: 15px;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    z-index: 10000;
    max-width: 300px;
  `;
  
  notification.innerHTML = `
    <strong>${title}</strong>
    <p style="margin: 5px 0 0 0; font-size: 14px;">${body}</p>
  `;
  
  document.body.appendChild(notification);
  
  // Remove notification after 5 seconds
  setTimeout(() => {
    if (notification.parentNode) {
      notification.parentNode.removeChild(notification);
    }
  }, 5000);
}

const newsContainer = document.getElementById("news-container");

// Initialize user data
function initializeUser() {
  if (!localStorage.getItem('currentUser')) {
    localStorage.setItem('currentUser', JSON.stringify({
      id: null,
      mobile: null,
      name: null,
      bookmarks: [],
      notifications: true // Add notification preference
    }));
  }
  
  if (!localStorage.getItem('users')) {
    localStorage.setItem('users', JSON.stringify([]));
  }
}

// Get current user
function getCurrentUser() {
  return JSON.parse(localStorage.getItem('currentUser') || '{}');
}

// Save current user
function saveCurrentUser(user) {
  localStorage.setItem('currentUser', JSON.stringify(user));
}

// Bookmark a news item
function toggleBookmark(newsIndex) {
  const currentUser = getCurrentUser();
  
  if (!currentUser.id) {
    // Show login prompt
    showLoginPrompt();
    return;
  }
  
  const newsList = JSON.parse(localStorage.getItem('newsList') || '[]');
  const newsItem = newsList[newsIndex];
  
  if (!newsItem) return;
  
  const bookmarkIndex = currentUser.bookmarks.findIndex(bookmark => String(bookmark.id) === String(newsItem.id));
  
  if (bookmarkIndex > -1) {
    // Remove bookmark
    currentUser.bookmarks.splice(bookmarkIndex, 1);
  } else {
    // Add bookmark
    currentUser.bookmarks.push({
      id: newsItem.id,
      title: newsItem.title,
      summary: newsItem.summary,
      image_url: newsItem.image_url,
      date: newsItem.date
    });
  }
  
  saveCurrentUser(currentUser);
  updateBookmarkUI();
}

// Update bookmark UI
function updateBookmarkUI() {
  // This will be called when bookmarks are updated
  const bookmarkNav = document.querySelector('.nav-item[data-tab="bookmarks"]');
  if (bookmarkNav) {
    const currentUser = getCurrentUser();
    if (currentUser.id) {
      bookmarkNav.querySelector('.nav-label').textContent = `Saved (${currentUser.bookmarks.length})`;
    } else {
      bookmarkNav.querySelector('.nav-label').textContent = 'Saved';
    }
  }
}

// Fetch data with caching and improved error handling
async function fetchData(sheetName) {
  try {
    // Try to get cached data first
    const cacheKey = `cache_${sheetName}`;
    const cacheTimeKey = `cache_time_${sheetName}`;
    const cacheExpiry = 5 * 60 * 1000; // 5 minutes cache
    
    const cachedData = localStorage.getItem(cacheKey);
    const cacheTime = localStorage.getItem(cacheTimeKey);
    
    // If we have valid cached data, use it
    if (cachedData && cacheTime && (Date.now() - parseInt(cacheTime) < cacheExpiry)) {
      console.log(`Using cached data for ${sheetName}`);
      return JSON.parse(cachedData);
    }
    
    // Otherwise fetch fresh data
    console.log(`Fetching fresh data for ${sheetName}`);
    const res = await fetch(API_URL + '?sheet=' + sheetName, {cache: 'no-store'});
    
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${res.statusText}`);
    }
    
    const data = await res.json();
    
    // Validate data structure
    if (!Array.isArray(data)) {
      throw new Error('Invalid data format received from server');
    }
    
    // Cache the data
    localStorage.setItem(cacheKey, JSON.stringify(data));
    localStorage.setItem(cacheTimeKey, Date.now().toString());
    
    return data;
  } catch (error) {
    console.error(`Error fetching data for ${sheetName}:`, error);
    
    // Try to return cached data even if expired
    const cacheKey = `cache_${sheetName}`;
    const cachedData = localStorage.getItem(cacheKey);
    
    if (cachedData) {
      console.log(`Using expired cached data for ${sheetName} due to fetch error`);
      return JSON.parse(cachedData);
    }
    
    // If no cached data available, throw the error
    throw error;
  }
}

// Render a single news item
function renderNewsItem(item, index, isBookmarked) {
  const card = document.createElement('div');
  card.className = 'card';
  
  // Format the date
  const formattedDate = formatDate(item.date);
  
  card.innerHTML = `
    <div class="card-image-container">
      <img src="${item.image_url || 'https://via.placeholder.com/800x400/4361ee/ffffff?text=News+Image'}" alt="${item.title}" loading="lazy">
    </div>
    <div class="card-content">
      <h2 class="title">${item.title}</h2>
      <p class="summary">${item.summary || ''}</p>
      <div class="card-meta">
        <span class="date">${formattedDate}</span>
        <div class="card-actions">
          <button class="bookmark-btn ${isBookmarked ? 'bookmarked' : ''}" data-index="${index}">
            <span class="material-icons">${isBookmarked ? 'bookmark' : 'bookmark_border'}</span>
          </button>
          <button class="read-btn" data-id="${item.id}">
            <span class="material-icons">article</span>
            Read
          </button>
        </div>
      </div>
    </div>
  `;
  
  // Add event listeners
  card.querySelector('.read-btn').addEventListener('click', (e) => {
    openDetail(e.target.closest('.read-btn').dataset.id);
  });
  
  card.querySelector('.bookmark-btn').addEventListener('click', (e) => {
    toggleBookmark(e.target.closest('.bookmark-btn').dataset.index);
    // Update this button specifically
    const btn = e.target.closest('.bookmark-btn');
    const isBookmarked = btn.classList.contains('bookmarked');
    btn.classList.toggle('bookmarked');
    btn.innerHTML = `<span class="material-icons">${isBookmarked ? 'bookmark_border' : 'bookmark'}</span>`;
  });
  
  return card;
}

// Render a single ad item
function renderAdItem(ad) {
  // Use the actual ID from the Google Sheet for ads
  // If no ID exists, create one based on timestamp
  if (!ad.id) {
    ad.id = `ad_${Date.now()}`;
  }
  
  const adCard = document.createElement('div');
  adCard.className = 'card ad-card';
  adCard.innerHTML = `
    <a href="${ad.link || '#'}" target="_blank" rel="noopener">
      <img src="${ad.image_url || 'https://via.placeholder.com/800x200/f8961e/ffffff?text=Advertisement'}" alt="${ad.title}" class="ad-image" loading="lazy">
      <div class="ad-content">
        <h3 class="ad-title">${ad.title}</h3>
        <p class="ad-description">${ad.description || ''}</p>
        <button class="ad-cta-btn">
          <span class="material-icons">open_in_new</span>
          Visit Now
        </button>
      </div>
    </a>
  `;
  
  // Add event listener to the CTA button
  adCard.querySelector('.ad-cta-btn').addEventListener('click', (e) => {
    e.preventDefault();
    if (ad.link) {
      window.open(ad.link, '_blank');
    }
  });
  
  return adCard;
}

async function loadFeed(category = null){
  console.log('loadFeed called');
  try {
    // Show loading indicator
    newsContainer.innerHTML = '<div class="loading"><p>వార్తలు లోడ్ అవుతున్నాయి...</p></div>';
    
    console.log('Fetching data...');
    const [newsList, adsList] = await Promise.all([fetchData('News'), fetchData('Ads')]);
    console.log('News:', newsList);
    console.log('Ads:', adsList);
    
    // Render combined feed: insert an ad after every 3 news items
    newsContainer.innerHTML = '';
    
    // ensure arrays
    let news = Array.isArray(newsList) ? newsList : [];
    const ads = Array.isArray(adsList) ? adsList : [];
    
    // Filter by category if specified
    if (category) {
      news = news.filter(item => item.category && item.category.toLowerCase() === category.toLowerCase());
    }
    
    console.log('Rendering', news.length, 'news items and', ads.length, 'ads');

    if (news.length === 0) {
      newsContainer.innerHTML = '<div class="error"><p>ప్రస్తుతం వార్తలు అందుబాటులో లేవు. దయచేసి తర్వాత తనిఖీ చేయండి.</p></div>';
      return;
    }

    // Reverse the news array to show latest first
    const reversedNews = [...news].reverse();
    
    const currentUser = getCurrentUser();
    
    // Process items in batches to prevent UI blocking
    let adIndex = 0;
    for (let i = 0; i < reversedNews.length; i++) {
      const item = reversedNews[i];
      
      // Use the actual ID from the Google Sheet
      // If no ID exists, create one based on index
      if (!item.id) {
        item.id = `news_${i}`;
      }
      
      // Check if this item is bookmarked
      const isBookmarked = currentUser.id && currentUser.bookmarks.some(bookmark => String(bookmark.id) === String(item.id));
      
      // Render news item
      const newsCard = renderNewsItem(item, i, isBookmarked);
      newsContainer.appendChild(newsCard);

      // Insert an ad after every 3 news items
      if ((i+1) % 3 === 0 && ads.length > 0) {
        const ad = ads[adIndex % ads.length];
        adIndex++;
        
        const adCard = renderAdItem(ad);
        newsContainer.appendChild(adCard);
      }
      
      // Give the UI a chance to update every few items
      if (i % 5 === 0) {
        await new Promise(resolve => setTimeout(resolve, 0));
      }
    }

    // store news and ads for detail view (store original order for detail navigation)
    localStorage.setItem('newsList', JSON.stringify(reversedNews));
    localStorage.setItem('adsList', JSON.stringify(ads));
    console.log('Feed loaded successfully');
    
    // Update bookmark UI
    updateBookmarkUI();
  } catch (err) {
    console.error('Error loading feed:', err);
    
    // Show more specific error messages
    let errorMessage = '⚠️ వార్తలు లోడ్ చేయడంలో లోపం. దయచేసి తర్వాత ప్రయత్నించండి.';
    
    if (err.message.includes('HTTP 404')) {
      errorMessage = '⚠️ API URL తప్పుగా ఉంది. దయచేసి సరిచేయండి.';
    } else if (err.message.includes('HTTP 500')) {
      errorMessage = '⚠️ సర్వర్ లోపం. దయచేసి తర్వాత ప్రయత్నించండి.';
    } else if (err.message.includes('Failed to fetch')) {
      errorMessage = '⚠️ ఇంటర్నెట్ కనెక్షన్ లోపం. దయచేసి కనెక్షన్ తనిఖీ చేయండి.';
    }
    
    newsContainer.innerHTML = `<div class="error"><p>${errorMessage}</p></div>`;
  }
}

function openDetail(articleId){
  // Redirect to news detail page with article ID
  window.location.href = `news-detail.html?id=${encodeURIComponent(articleId)}`;
}

// Show login prompt
function showLoginPrompt() {
  // Create login modal
  const modal = document.createElement('div');
  modal.className = 'login-modal';
  modal.innerHTML = `
    <div class="login-modal-content">
      <div class="login-modal-header">
        <h2>Login Required</h2>
        <span class="close-modal">&times;</span>
      </div>
      <div class="login-modal-body">
        <p>Please login to bookmark articles.</p>
        <button id="loginBtn" class="action-btn">
          <span class="material-icons">login</span>
          Login with Mobile
        </button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  
  // Add event listeners
  modal.querySelector('.close-modal').addEventListener('click', () => {
    document.body.removeChild(modal);
  });
  
  modal.querySelector('#loginBtn').addEventListener('click', () => {
    document.body.removeChild(modal);
    showLoginScreen();
  });
  
  // Close if clicked outside
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      document.body.removeChild(modal);
    }
  });
}

// Show login screen
function showLoginScreen() {
  // Redirect to profile page for login
  window.location.href = 'profile.html';
}

// Initialize user on page load
initializeUser();

// Navigation and search functions are now in common.js

// Add notification functions
function isPushSupported() {
  return 'serviceWorker' in navigator && 'PushManager' in window;
}

async function subscribeToPush() {
  if (!isPushSupported()) {
    console.log('Push notifications are not supported');
    return;
  }
  
  try {
    // Try Firebase Messaging first if available
    if (messaging) {
      try {
        console.log('Attempting Firebase subscription...');
        
        // Request permission using the standard Notification API
        if (Notification.permission === 'default') {
          console.log('Requesting notification permission...');
          const permission = await Notification.requestPermission();
          console.log('Notification permission status:', permission);
          
          if (permission !== 'granted') {
            throw new Error(`Notification permission not granted: ${permission}`);
          }
        } else if (Notification.permission !== 'granted') {
          throw new Error(`Notification permission previously denied: ${Notification.permission}`);
        }
        
        // Get FCM registration token
        console.log('Getting FCM token...');
        const token = await messaging.getToken();
        console.log('FCM token received:', token ? 'YES' : 'NO');
        
        if (token) {
          // Send token to your server
          await sendFCMTokenToServer(token);
          console.log('Subscribed to push notifications via Firebase:', token.substring(0, 50) + '...');
          
          // Update user preference
          const currentUser = getCurrentUser();
          currentUser.notifications = true;
          saveCurrentUser(currentUser);
          
          return { type: 'firebase', token };
        } else {
          throw new Error('No FCM token received from Firebase Messaging');
        }
      } catch (firebaseError) {
        console.log('Firebase messaging error, falling back to Web Push API:', firebaseError);
      }
    }
    
    // Fallback to Web Push API
    console.log('Attempting Web Push API subscription...');
    const registration = await navigator.serviceWorker.ready;
    const applicationServerKey = getValidApplicationServerKey();
    
    if (!applicationServerKey) {
      throw new Error('No valid application server key available. Firebase fallback also failed.');
    }
    
    console.log('Subscribing to Web Push API...');
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: applicationServerKey
    });
    
    // Send subscription to your server
    await sendSubscriptionToServer(subscription);
    console.log('Subscribed to push notifications via Web Push API');
    
    // Update user preference
    const currentUser = getCurrentUser();
    currentUser.notifications = true;
    saveCurrentUser(currentUser);
    
    return { type: 'webpush', subscription };
  } catch (err) {
    console.error('Failed to subscribe to push notifications:', err);
    throw err;
  }
}

async function unsubscribeFromPush() {
  if (!isPushSupported()) {
    return;
  }
  
  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    
    if (subscription) {
      await subscription.unsubscribe();
      await removeSubscriptionFromServer(subscription);
      console.log('Unsubscribed from push notifications');
      
      // Update user preference
      const currentUser = getCurrentUser();
      currentUser.notifications = false;
      saveCurrentUser(currentUser);
    }
  } catch (err) {
    console.error('Failed to unsubscribe from push notifications:', err);
  }
}

function getValidApplicationServerKey() {
  // For Firebase projects, you might not need this, but if you do, replace with your actual VAPID public key
  // You can get this from Firebase Console > Project Settings > Cloud Messaging > Web Push certificates
  const vapidPublicKey = 'BLKiYLidvkrnvYou_UQRp-3kaIi5S2pUa1hbRVqUUUguhuXhQggH7NfxpdG4z_gf1xPjcjPI8nG4DhWzvmiYJcM';
  
  // Check if we have a valid key (not the placeholder)
  if (!vapidPublicKey || vapidPublicKey === 'YOUR_PUBLIC_VAPID_KEY' || vapidPublicKey === 'YOUR_VAPID_PUBLIC_KEY_HERE') {
    console.warn('No VAPID public key configured. If Firebase is not working, you need to configure Web Push API with a valid VAPID key.');
    console.warn('To generate VAPID keys, use: npm install -g web-push && web-push generate-vapid-keys');
    return null;
  }
  
  try {
    return urlBase64ToUint8Array(vapidPublicKey);
  } catch (error) {
    console.error('Error converting VAPID key:', error);
    return null;
  }
}

function urlBase64ToUint8Array(base64String) {
  // Validate input
  if (!base64String) {
    throw new Error('No base64 string provided');
  }
  
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/\-/g, '+')
    .replace(/_/g, '/');
  
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function sendSubscriptionToServer(subscription) {
  try {
    const response = await fetch('/.netlify/functions/save-subscription', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        subscription: subscription,
        userId: getCurrentUser().id || null, // Include user ID if available
        timestamp: new Date().toISOString()
      }),
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to send subscription: ${response.status} - ${errorText}`);
    }
    
    const result = await response.json();
    console.log('Subscription sent to server successfully:', result);
    return result;
  } catch (error) {
    console.error('Error sending subscription to server:', error);
    // Store subscription locally as fallback
    localStorage.setItem('pendingSubscription', JSON.stringify({
      subscription: subscription,
      userId: getCurrentUser().id || null,
      timestamp: new Date().toISOString(),
      retryCount: 0
    }));
    throw error;
  }
}

async function sendFCMTokenToServer(token) {
  try {
    const response = await fetch('/.netlify/functions/save-fcm-token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        token: token,
        userId: getCurrentUser().id || null, // Include user ID if available
        timestamp: new Date().toISOString()
      }),
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to send FCM token: ${response.status} - ${errorText}`);
    }
    
    const result = await response.json();
    console.log('FCM token sent to server successfully:', result);
    return result;
  } catch (error) {
    console.error('Error sending FCM token to server:', error);
    // Store token locally as fallback
    localStorage.setItem('pendingFCMToken', JSON.stringify({
      token: token,
      userId: getCurrentUser().id || null,
      timestamp: new Date().toISOString(),
      retryCount: 0
    }));
    throw error;
  }
}

async function removeSubscriptionFromServer(subscription) {
  // In a real implementation, you would remove this from your server
  console.log('Removing subscription from server:', subscription);
  // Example:
  // const response = await fetch('/api/remove-subscription', {
  //   method: 'POST',
  //   headers: {
  //     'Content-Type': 'application/json'
  //   },
  //   body: JSON.stringify({ endpoint: subscription.endpoint })
  // });
  // return response;
}

// Function to retry sending pending subscriptions
async function retryPendingSubscriptions() {
  try {
    // Retry pending subscription
    const pendingSubscription = localStorage.getItem('pendingSubscription');
    if (pendingSubscription) {
      const subData = JSON.parse(pendingSubscription);
      if (subData.retryCount < 3) { // Retry max 3 times
        subData.retryCount++;
        localStorage.setItem('pendingSubscription', JSON.stringify(subData));
        await sendSubscriptionToServer(subData.subscription);
        localStorage.removeItem('pendingSubscription');
      }
    }
    
    // Retry pending FCM token
    const pendingToken = localStorage.getItem('pendingFCMToken');
    if (pendingToken) {
      const tokenData = JSON.parse(pendingToken);
      if (tokenData.retryCount < 3) { // Retry max 3 times
        tokenData.retryCount++;
        localStorage.setItem('pendingFCMToken', JSON.stringify(tokenData));
        await sendFCMTokenToServer(tokenData.token);
        localStorage.removeItem('pendingFCMToken');
      }
    }
  } catch (error) {
    console.error('Error retrying pending subscriptions:', error);
  }
}

// Check if user is subscribed
async function isUserSubscribed() {
  if (!isPushSupported()) {
    return false;
  }
  
  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    return !!subscription;
  } catch (err) {
    console.error('Error checking subscription status:', err);
    return false;
  }
}

// Initialize push notifications
async function initializePushNotifications() {
  if (!isPushSupported()) {
    console.log('Push notifications not supported');
    return;
  }
  
  console.log('Initializing push notifications...');
  
  // Initialize Firebase
  const isFirebaseAvailable = initializeFirebase();
  console.log('Firebase available:', isFirebaseAvailable);
  
  // Request notification permission if not already granted
  if (Notification.permission === 'default') {
    console.log('Requesting notification permission...');
    try {
      const permission = await Notification.requestPermission();
      console.log('Notification permission status:', permission);
    } catch (error) {
      console.log('Error requesting notification permission:', error);
    }
  } else {
    console.log('Notification permission already set to:', Notification.permission);
  }
  
  // Check subscription status
  const isSubscribed = await isUserSubscribed();
  console.log('User subscription status:', isSubscribed);
  
  const currentUser = getCurrentUser();
  console.log('Current user notifications preference:', currentUser.notifications);
  
  // Update UI based on subscription status
  updateNotificationUI(isSubscribed);
  
  // If user has notifications enabled but isn't subscribed, subscribe them
  if (currentUser.notifications && !isSubscribed) {
    console.log('User wants notifications but is not subscribed, attempting subscription...');
    try {
      await subscribeToPush();
      console.log('Auto-subscription successful');
    } catch (error) {
      console.error('Failed to auto-subscribe user to push notifications:', error);
    }
  } else if (isSubscribed) {
    console.log('User is already subscribed to push notifications');
    // Try to send subscription to server if not already done
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      
      if (subscription) {
        // Check if we have a Firebase token or Web Push subscription
        if (messaging) {
          const token = await messaging.getToken();
          if (token) {
            await sendFCMTokenToServer(token);
          }
        } else {
          await sendSubscriptionToServer(subscription);
        }
      }
    } catch (error) {
      console.error('Error sending subscription data:', error);
    }
  } else {
    console.log('User has notifications disabled or is already properly configured');
  }
  
  // Retry any pending subscriptions
  retryPendingSubscriptions();
}

// Update notification UI
function updateNotificationUI(isSubscribed) {
  // This function would update the UI to show notification status
  console.log('Notification subscription status:', isSubscribed);
}

// Function to format date
function formatDate(dateString) {
  if (!dateString || dateString === 'Recent') {
    return 'Recent';
  }
  
  try {
    // Parse the date string
    const date = new Date(dateString);
    
    // Check if date is valid
    if (isNaN(date.getTime())) {
      return dateString; // Return original if can't parse
    }
    
    // Format as "Month Day, Year" (e.g., "October 15, 2023")
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  } catch (error) {
    console.error('Error formatting date:', error);
    return dateString; // Return original if error
  }
}

loadFeed();

// Event listeners are now handled in common.js

// Add event listeners for category filtering
document.querySelectorAll('.drawer-link[data-category]').forEach(link => {
  link.addEventListener('click', function(e) {
    e.preventDefault();
    const category = this.dataset.category;
    
    // Close drawer
    closeDrawer();
    
    // Load news for this category
    loadFeed(category);
  });
});

// Set home as active by default
const homeNav = document.querySelector('.nav-item[data-tab="home"]');
if (homeNav) {
  homeNav.classList.add('active');
}

// Add event listeners for navigation and refresh
const navItems = document.querySelectorAll('.nav-item');
navItems.forEach(item => {
  item.addEventListener('click', () => {
    // Remove active class from all
    navItems.forEach(nav => nav.classList.remove('active'));
    // Add to clicked
    item.classList.add('active');
    // Handle navigation
    const tab = item.dataset.tab;
    if (tab === 'home') {
      // Already home, maybe scroll to top
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (tab === 'trending') {
      window.location.href = 'trending.html';
    } else if (tab === 'bookmarks') {
      window.location.href = 'bookmarks.html';
    } else if (tab === 'profile') {
      window.location.href = 'profile.html';
    }
  });
});

// Initialize push notifications when the page loads
document.addEventListener('DOMContentLoaded', function() {
  initializePushNotifications();
});