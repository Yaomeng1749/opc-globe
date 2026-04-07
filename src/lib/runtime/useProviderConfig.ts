'use client';

import { useEffect, useState } from 'react';
import { ProviderConfig, ProviderStatus } from '@/lib/types';
import {
  clearStoredProviderConfig,
  getStoredProviderConfig,
  redactProviderStatus,
  storeProviderConfig,
} from '@/lib/runtime/providerConfig';

export function useProviderConfig() {
  const [config, setConfig] = useState<ProviderConfig | null>(null);

  useEffect(() => {
    const sync = () => setConfig(getStoredProviderConfig());
    sync();
    window.addEventListener('opc-provider-updated', sync);
    return () => window.removeEventListener('opc-provider-updated', sync);
  }, []);

  return {
    config,
    status: redactProviderStatus(config) as ProviderStatus,
    saveConfig: (next: ProviderConfig) => {
      storeProviderConfig(next);
      setConfig(next);
    },
    clearConfig: () => {
      clearStoredProviderConfig();
      setConfig(null);
    },
  };
}
