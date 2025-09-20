// Service Worker for PWA functionality

const CACHE_NAME = 'news-app-v1.0';
const urlsToCache = [
  '/',
  '/index.html',
  '/trending.html',
  '/bookmarks.html',
  '/profile.html',
  '/news-detail.html',
  '/offline.html',
  '/style.css',
  '/app.js',
  '/common.js',
  '/icons/icon-72x72.png',
  '/icons/icon-96x96.png',
  '/icons/icon-128x128.png',
  '/icons/icon-144x144.png',
  '/icons/icon-152x152.png',
  '/icons/icon-192x192.png',
  '/icons/icon-384x384.png',
  '/icons/icon-512x512.png',
  '/images/logo.png',
  'https://fonts.googleapis.com/css2?family=Anek+Telugu:wght@100..800&display=swap',
  'https://fonts.googleapis.com/icon?family=Material+Icons'
];

// Install event - cache all static assets
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Opened cache');
        return cache.addAll(urlsToCache);
      })
  );
});

// Fetch event - serve cached content when offline
self.addEventListener('fetch', event => {
  // Handle fetch events only for same-origin requests
  if (event.request.url.startsWith(self.location.origin)) {
    event.respondWith(
      caches.match(event.request)
        .then(response => {
          // Return cached version or fetch from network
          return response || fetch(event.request).catch(() => {
            // If fetch fails and it's a page request, return offline page
            if (event.request.headers.get('accept').includes('text/html')) {
              return caches.match('/offline.html');
            }
          });
        })
    );
  }
});

// Activate event - clean up old caches
self.addEventListener('activate', event => {
  const cacheWhitelist = [CACHE_NAME];
  
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// Push notification event handlers
self.addEventListener('push', function(event) {
  console.log('Push event received:', event);
  
  let data = {};
  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      // If JSON parsing fails, treat as plain text
      data = {
        title: 'Jayabheri News',
        body: event.data.text() || 'You have a new notification',
        icon: '/icons/icon-192x192.png',
        badge: '/icons/icon-72x72.png'
      };
    }
  }
  
  // Ensure we have at least a title and body
  const title = data.notification?.title || data.title || 'Jayabheri News';
  const body = data.notification?.body || data.body || 'You have a new notification';
  
  const options = {
    body: body,
    icon: data.notification?.icon || data.icon || '/icons/icon-192x192.png',
    badge: data.notification?.badge || data.badge || '/icons/icon-72x72.png',
    image: data.notification?.image || data.image || null,
    data: {
      url: data.notification?.click_action || data.click_action || data.url || '/'
    },
    // Add actions for better UX
    actions: data.actions || [
      {
        action: 'open',
        title: 'Open'
      }
    ]
  };
  
  // If this is a Firebase message, it might be in the 'notification' property
  if (data.notification) {
    options.body = data.notification.body || options.body;
    options.icon = data.notification.icon || options.icon;
    options.badge = data.notification.badge || options.badge;
    options.image = data.notification.image || options.image;
  }
  
  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

// Notification click event handler
self.addEventListener('notificationclick', function(event) {
  console.log('Notification click received:', event);
  
  event.notification.close();
  
  const notificationData = event.notification.data || {};
  const urlToOpen = notificationData.url || '/';
  
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
      // If there's already a page open, focus it
      for (const client of clientList) {
        if ('focus' in client) {
          // Try to navigate the existing client to the URL
          if (client.navigate && client.url !== urlToOpen) {
            client.navigate(urlToOpen).then(() => client.focus());
          } else {
            client.focus();
          }
          return;
        }
      }
      
      // If not, open a new page
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    }).catch(error => {
      console.error('Error handling notification click:', error);
      // Fallback: try to open window anyway
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});

// Push subscription change event - improved version
self.addEventListener('pushsubscriptionchange', function(event) {
  console.log('Push subscription change event:', event);
  
  event.waitUntil(
    Promise.resolve()
      .then(() => {
        // Get the old subscription if available
        const oldSubscription = event.oldSubscription || null;
        
        // Get the service worker registration
        return self.registration.pushManager.getSubscription()
          .then(subscription => {
            // If we have a subscription, no need to re-subscribe
            if (subscription) {
              return;
            }
            
            // If no subscription, re-subscribe with the same options as before
            const options = oldSubscription ? oldSubscription.options : {
              userVisibleOnly: true,
              applicationServerKey: oldSubscription ? oldSubscription.options.applicationServerKey : null
            };
            
            return self.registration.pushManager.subscribe(options)
              .then(function(newSubscription) {
                // Send the new subscription to your server
                console.log('Re-subscribed successfully:', newSubscription);
                // Here you would typically send the new subscription to your server
                // sendSubscriptionToServer(newSubscription);
              });
          });
      })
      .catch(error => {
        console.error('Error handling pushsubscriptionchange:', error);
      })
  );
});