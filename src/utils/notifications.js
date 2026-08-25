import { getMessaging, getToken, onMessage } from 'firebase/messaging';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db, app } from '../config/firebase';

let messaging = null;

function getMessagingInstance() {
  if (!messaging && typeof window !== 'undefined' && 'serviceWorker' in navigator) {
    try {
      messaging = getMessaging(app);
    } catch (e) {
      console.warn('FCM no disponible:', e.message);
    }
  }
  return messaging;
}

// Request notification permission and get FCM token
export async function requestNotificationPermission(userId, complexId) {
  const msg = getMessagingInstance();
  if (!msg) return null;

  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return null;

    const token = await getToken(msg, {
      vapidKey: 'BNOgGMpOC-kzGFyPEoKGLfGQEFmAY-KqFhMjFpPHxVNTjCKfWvYq_jZrF9FJcPqHhUUXqKJqH0LqHxW0R0Z0Y',
    });

    if (token && userId && complexId) {
      // Save token to Firestore
      await setDoc(doc(db, 'fcm_tokens', token), {
        token,
        userId,
        complexId,
        platform: 'web',
        createdAt: serverTimestamp(),
        lastSeen: serverTimestamp(),
      });
    }

    return token;
  } catch (e) {
    console.warn('Error getting FCM token:', e.message);
    return null;
  }
}

// Listen for foreground messages
export function onForegroundMessage(callback) {
  const msg = getMessagingInstance();
  if (!msg) return () => {};

  return onMessage(msg, (payload) => {
    callback(payload);
  });
}

// Show local notification (for foreground)
export function showLocalNotification(payload) {
  const { title, body, icon, image, data } = payload.notification || {};

  if (Notification.permission === 'granted') {
    const notification = new Notification(title || 'P-Urban', {
      body: body || '',
      icon: icon || '/icons/icon-192.svg',
      image: image || undefined,
      badge: '/icons/icon-192.svg',
      tag: data?.tag || 'p-urban-foreground',
      renotify: true,
      vibrate: [200, 100, 200],
      data: data || {},
    });

    notification.onclick = () => {
      window.focus();
      notification.close();
    };
  }
}

// Delete FCM token on logout
export async function deleteFCMToken(token) {
  try {
    if (token) {
      const { deleteDoc } = await import('firebase/firestore');
      await deleteDoc(doc(db, 'fcm_tokens', token));
    }
    const msg = getMessagingInstance();
    if (msg) {
      const { deleteToken } = await import('firebase/messaging');
      await deleteToken(msg);
    }
  } catch (e) {
    console.warn('Error deleting FCM token:', e.message);
  }
}
