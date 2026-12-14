import React, { createContext, useContext, useState, useCallback } from 'react';

// ── Types ─────────────────────────────────────────────────────────────────────

type NotifCounts = { medicine: number; payment: number };

type NotifCtx = {
  counts: NotifCounts;
  /** Call when a remote realtime INSERT arrives for the given type */
  increment: (type: 'medicine' | 'payment') => void;
  /** Call when the user visits the relevant page to mark as read */
  clear: (type: 'medicine' | 'payment' | 'all') => void;
};

// ── Context ───────────────────────────────────────────────────────────────────

const NotificationContext = createContext<NotifCtx>({
  counts: { medicine: 0, payment: 0 },
  increment: () => {},
  clear: () => {},
});

// ── Provider ──────────────────────────────────────────────────────────────────

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [counts, setCounts] = useState<NotifCounts>({ medicine: 0, payment: 0 });

  const increment = useCallback((type: 'medicine' | 'payment') => {
    setCounts((prev) => ({ ...prev, [type]: prev[type] + 1 }));
  }, []);

  const clear = useCallback((type: 'medicine' | 'payment' | 'all') => {
    if (type === 'all') {
      setCounts({ medicine: 0, payment: 0 });
    } else {
      setCounts((prev) => ({ ...prev, [type]: 0 }));
    }
  }, []);

  return (
    <NotificationContext.Provider value={{ counts, increment, clear }}>
      {children}
    </NotificationContext.Provider>
  );
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useNotifications() {
  return useContext(NotificationContext);
}
