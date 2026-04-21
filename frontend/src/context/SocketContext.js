import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const socketRef = useRef(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) {
      // Disconnect if user logs out
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    // Connect to backend
    const socket = io(
      process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000',
      { transports: ['websocket', 'polling'] }
    );

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('🔌 Socket connected');
      // Join personal room
      socket.emit('join', user._id);
      // Join role room
      socket.emit('joinRole', user.role);
    });

    socket.on('notification', (data) => {
      console.log('🔔 Notification:', data);

      // Show toast
      const icons = {
        NEW_BOOKING:       '📬',
        BOOKING_APPROVED:  '✅',
        BOOKING_REJECTED:  '❌',
        BOOKING_RESPONDED: '📋',
        PROPERTY_APPROVED: '🏠',
        PROPERTY_REJECTED: '🚫',
        ACCOUNT_VERIFIED:  '✅',
      };
      const icon = icons[data.type] || '🔔';
      toast(`${icon} ${data.message}`, {
        duration: 5000,
        style: {
          background: '#1f1f31',
          color: '#e8e8f0',
          border: '1px solid #6c63ff',
        }
      });

      // Store in notifications list
      setNotifications(prev => [{ ...data, id: Date.now(), read: false }, ...prev].slice(0, 50));
      setUnreadCount(c => c + 1);
    });

    socket.on('disconnect', () => console.log('🔌 Socket disconnected'));

    return () => {
      socket.disconnect();
    };
  }, [user]);

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  return (
    <SocketContext.Provider value={{ notifications, unreadCount, markAllRead, socket: socketRef.current }}>
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => useContext(SocketContext);