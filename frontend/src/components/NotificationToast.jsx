import React, { useState, useEffect, useCallback } from 'react';
import { X, MessageSquare, Hash } from 'lucide-react';

const NotificationToast = ({ notifications, onDismiss, onClickNotification }) => {
  return (
    <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 pointer-events-none" style={{ maxWidth: '380px' }}>
      {notifications.map((notif) => (
        <ToastItem
          key={notif.id}
          notification={notif}
          onDismiss={onDismiss}
          onClick={onClickNotification}
        />
      ))}
    </div>
  );
};

const ToastItem = ({ notification, onDismiss, onClick }) => {
  const [isExiting, setIsExiting] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Animate in
    const showTimer = setTimeout(() => setIsVisible(true), 10);
    // Auto dismiss after 4 seconds
    const dismissTimer = setTimeout(() => {
      setIsExiting(true);
      setTimeout(() => onDismiss(notification.id), 300);
    }, 4000);
    return () => {
      clearTimeout(showTimer);
      clearTimeout(dismissTimer);
    };
  }, [notification.id, onDismiss]);

  const handleDismiss = () => {
    setIsExiting(true);
    setTimeout(() => onDismiss(notification.id), 300);
  };

  return (
    <div
      className={`pointer-events-auto bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden cursor-pointer transition-all duration-300 ${
        isVisible && !isExiting
          ? 'translate-x-0 opacity-100'
          : 'translate-x-[120%] opacity-0'
      }`}
      onClick={() => {
        onClick?.(notification);
        handleDismiss();
      }}
    >
      <div className="flex items-start gap-3 p-3">
        {/* Avatar */}
        <img
          src={notification.avatar}
          alt={notification.senderName}
          className="w-10 h-10 rounded-lg object-cover shrink-0"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="font-bold text-[14px] text-gray-900 truncate">
              {notification.senderName}
            </span>
            {notification.channelName && (
              <span className="text-[12px] text-gray-500 flex items-center gap-0.5 shrink-0">
                <Hash size={10} />
                {notification.channelName}
              </span>
            )}
            {notification.isDM && (
              <span className="text-[12px] text-gray-500 flex items-center gap-0.5 shrink-0">
                <MessageSquare size={10} />
                DM
              </span>
            )}
          </div>
          <p className="text-[13px] text-gray-600 line-clamp-2 leading-snug">
            {notification.text}
          </p>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleDismiss();
          }}
          className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-gray-100 transition-colors shrink-0 mt-0.5"
        >
          <X size={14} className="text-gray-400" />
        </button>
      </div>
      {/* Progress bar */}
      <div className="h-[3px] bg-gray-100 overflow-hidden">
        <div
          className="h-full bg-[#611f69] transition-all ease-linear"
          style={{
            width: isVisible && !isExiting ? '0%' : '100%',
            transitionDuration: isVisible && !isExiting ? '4000ms' : '0ms',
          }}
        />
      </div>
    </div>
  );
};

// Hook to manage notifications
export const useNotifications = () => {
  const [notifications, setNotifications] = useState([]);

  const addNotification = useCallback((notif) => {
    const id = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setNotifications(prev => [...prev.slice(-4), { ...notif, id }]); // Keep max 5
  }, []);

  const dismissNotification = useCallback((id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  return { notifications, addNotification, dismissNotification };
};

export default NotificationToast;
