'use client';

import { useEffect } from 'react';
import { ensureAmplifyConfigured } from '@/lib/amplify';

export function AmplifyProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    ensureAmplifyConfigured();
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  return <>{children}</>;
}
