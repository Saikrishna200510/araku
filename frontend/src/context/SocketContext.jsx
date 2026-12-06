import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [toast, setToast] = useState(null);

  useEffect(() => {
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
  }, []);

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
