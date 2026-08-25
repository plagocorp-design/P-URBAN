import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useComplex } from '../contexts/ComplexContext';
import {
  requestNotificationPermission,
  onForegroundMessage,
  showLocalNotification,
  deleteFCMToken,
} from '../utils/notifications';

export function useNotifications() {
  const { currentUser } = useAuth();
  const { complexData } = useComplex();
  const [permission, setPermission] = useState(
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );
  const [token, setToken] = useState(null);
  const [notifications, setNotifications] = useState([]);

  // Request permission
  const requestPermission = useCallback(async () => {
    if (!currentUser || !complexData) return;
    const fcmToken = await requestNotificationPermission(
      currentUser.uid,
      complexData.id
    );
    if (fcmToken) {
      setToken(fcmToken);
      setPermission('granted');
    }
    return fcmToken;
  }, [currentUser, complexData]);

  // Listen for foreground messages
  useEffect(() => {
    if (permission !== 'granted') return;

    const unsubscribe = onForegroundMessage((payload) => {
      showLocalNotification(payload);
      setNotifications((prev) => [payload, ...prev].slice(0, 50));
    });

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [permission]);

  // Auto-request on mount if permission is default
  useEffect(() => {
    if (permission === 'default' && currentUser && complexData) {
      requestPermission();
    }
  }, [permission, currentUser, complexData]);

  // Cleanup on logout
  useEffect(() => {
    return () => {
      if (token) deleteFCMToken(token);
    };
  }, [token]);

  return {
    permission,
    token,
    notifications,
    requestPermission,
    isSupported: typeof Notification !== 'undefined' && 'serviceWorker' in navigator,
  };
}
