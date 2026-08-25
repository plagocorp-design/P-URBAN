import { initializeApp } from 'firebase/app';
import { getMessaging, onBackgroundMessage } from 'firebase/messaging/sw';

const app = initializeApp({
  apiKey: "AIzaSyAK1OAkZkvbVXM76HT9QjHgFzFG5pv1XjQ",
  authDomain: "p-urban.firebaseapp.com",
  projectId: "p-urban",
  storageBucket: "p-urban.appspot.com",
  messagingSenderId: "1005712713515",
  appId: "1:1005712713515:web:ebbf2dccf541fb1daa876e",
});

const messaging = getMessaging(app);

// Handle background messages
onBackgroundMessage(messaging, (payload) => {
  const { title, body, icon, image, data } = payload.notification || {};

  const notificationOptions = {
    body: body || '',
    icon: icon || '/icons/icon-192.png',
    image: image || undefined,
    badge: '/icons/icon-192.png',
    tag: data?.tag || 'p-urban-notification',
    renotify: true,
    vibrate: [200, 100, 200],
    data: data || {},
    actions: data?.actions || [],
  };

  self.registration.showNotification(title || 'P-Urban', notificationOptions);
});

// Handle notification click
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const url = event.notification.data?.url || '/';
  const action = event.action;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      // Focus existing window if open
      for (const client of windowClients) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          return client.focus();
        }
      }
      // Open new window
      return clients.openWindow(url);
    })
  );
});

// Cache static assets for offline
const CACHE_NAME = 'p-urban-v1';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Network-first strategy for API calls
  if (event.request.url.includes('firestore.googleapis.com') ||
      event.request.url.includes('identitytoolkit.googleapis.com')) {
    event.respondWith(
      fetch(event.request).catch(() => caches.match(event.request))
    );
    return;
  }

  // Cache-first for static assets
  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request).then((fetchResponse) => {
        if (fetchResponse.ok) {
          const responseClone = fetchResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseClone));
        }
        return fetchResponse;
      });
    })
  );
});
