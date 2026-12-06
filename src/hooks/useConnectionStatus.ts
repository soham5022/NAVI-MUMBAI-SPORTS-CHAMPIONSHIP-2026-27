// ============================================================================
// SPORTXTREME EVENTS — useConnectionStatus Hook
// ============================================================================

import { useState, useEffect } from 'react';
import { RealtimeService, RealtimeConnectionStatus } from '../services/realtime.service';
import { getAppMode } from '../config/app-mode';

export interface ConnectionState {
  status: RealtimeConnectionStatus;
  mode: 'demo' | 'live';
  isOnline: boolean;
}

export const useConnectionStatus = (): ConnectionState => {
  const [status, setStatus] = useState<RealtimeConnectionStatus>('connected');
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);

  useEffect(() => {
    const unsubscribe = RealtimeService.addStatusListener((newStatus) => {
      setStatus(newStatus);
    });

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      unsubscribe();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return {
    status,
    mode: getAppMode(),
    isOnline,
  };
};
