import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { PiBellZFill, PiFireFill, PiSparkleFill } from 'react-icons/pi';
import { sounds } from '../lib/sounds';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';

interface Notification {
  id: string;
  title: string;
  message: string;
  icon: 'reminder' | 'streak' | 'achievement';
}

interface NotificationContextType {
  notify: (title: string, message: string, icon: 'reminder' | 'streak' | 'achievement') => void;
  scheduleNativeReminder: () => Promise<void>;
  cancelNativeReminders: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const notify = useCallback((title: string, message: string, icon: 'reminder' | 'streak' | 'achievement') => {
    const id = crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).substring(2);
    setNotifications(prev => [...prev, { id, title, message, icon }]);
    
    if (icon === 'achievement') sounds.playLevelUp();
    else if (icon === 'streak') sounds.playSuccess();
    else sounds.playTap();
    
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 6000);
  }, []);

  const scheduleNativeReminder = useCallback(async () => {
    if (!Capacitor.isNativePlatform()) {
      if ('Notification' in window && Notification.permission === 'default') {
        try {
          await Notification.requestPermission();
        } catch (e) {
          // ignore
        }
      }
      return;
    }
    try {
      const perms = await LocalNotifications.checkPermissions();
      if (perms.display !== 'granted') {
        const req = await LocalNotifications.requestPermissions();
        if (req.display !== 'granted') return;
      }
      
      await LocalNotifications.cancel({ notifications: [{ id: 1 }] });
      await LocalNotifications.schedule({
        notifications: [
          {
            title: "We miss you! 🧠",
            body: "Your flashcards are waiting. Keep your streak alive today!",
            id: 1,
            schedule: { allowWhileIdle: true, on: { hour: 17, minute: 0 } },
            autoCancel: true,
          }
        ]
      });
    } catch (e) {
      // Ignore if not native
    }
  }, []);

  const cancelNativeReminders = useCallback(async () => {
    if (!Capacitor.isNativePlatform()) return;
    try {
      await LocalNotifications.cancel({ notifications: [{ id: 1 }] });
    } catch (e) {
      // Ignore if not native
    }
  }, []);

  return (
    <NotificationContext.Provider value={{ notify, scheduleNativeReminder, cancelNativeReminders }}>
      {children}
      <div className="fixed top-4 left-0 right-0 z-[100] flex flex-col items-center gap-2 pointer-events-none px-4">
        <AnimatePresence mode="popLayout">
          {notifications.map(n => (
            <motion.div
              key={n.id}
              initial={{ opacity: 0, y: -50, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, y: -20 }}
              className="bg-surface-card border border-outline-strong shadow-soft rounded-2xl p-4 w-full max-w-sm flex items-center gap-4 pointer-events-auto cursor-pointer"
              onClick={() => setNotifications(prev => prev.filter(x => x.id !== n.id))}
            >
              <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
                n.icon === 'reminder' ? 'bg-sky-500/20 text-sky-500' :
                n.icon === 'streak' ? 'bg-amber-500/20 text-amber-500' :
                'bg-fuchsia-500/20 text-fuchsia-500'
              }`}>
                {n.icon === 'reminder' && <PiBellZFill size={24} />}
                {n.icon === 'streak' && <PiFireFill size={24} />}
                {n.icon === 'achievement' && <PiSparkleFill size={24} />}
              </div>
              <div className="flex-1">
                <h4 className="text-content-main font-bold text-sm tracking-tight">{n.title}</h4>
                <p className="text-content-subtle text-xs mt-0.5 leading-relaxed">{n.message}</p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </NotificationContext.Provider>
  );
}

export function useNotification() {
  const context = useContext(NotificationContext);
  if (!context) throw new Error('useNotification must be used within NotificationProvider');
  return context;
}
