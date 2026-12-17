import React, { createContext, useContext, useState } from 'react';

export interface NotificationLogItem {
  title: string | null;
  body: string | null;
  data: Record<string, unknown>;
  source: 'foreground' | 'background' | 'cold-start';
  timestamp: string;
}

interface NotificationContextValue {
  lastNotification: NotificationLogItem | null;
  setLastNotification: (item: NotificationLogItem) => void;
}

const NotificationContext = createContext<NotificationContextValue>({
  lastNotification: null,
  setLastNotification: () => {},
});

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [lastNotification, setLastNotification] = useState<NotificationLogItem | null>(null);

  return (
    <NotificationContext.Provider value={{ lastNotification, setLastNotification }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotificationLog() {
  return useContext(NotificationContext);
}
