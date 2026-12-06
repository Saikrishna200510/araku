import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) {
      setSocket(null);
      setConnected(false);
      setNotifications([]);
      setToast(null);
      return;
    }

    const apiBase = import.meta.env.VITE_API_BASE_URL || '';
    if (import.meta.env.PROD && !apiBase) {
      return;
    }

    const s = io(apiBase || undefined, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });

    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));
    s.on('notification:new', (notif) => {
      setNotifications((prev) => [notif, ...prev]);
      if (localStorage.getItem('araku_notif_alerts') !== 'false') {
        setToast(notif);
        setTimeout(() => setToast(null), 4500);
      }
    });

    setSocket(s);
    return () => s.disconnect();
  }, [isAuthenticated]);

  const showToast = (title, message) => {
    const t = { title, message, id: Date.now() };
    setToast(t);
    setTimeout(() => setToast(null), 4000);
  };

  return (
    <SocketContext.Provider
      value={{ socket, connected, notifications, setNotifications, toast, showToast }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => useContext(SocketContext);
