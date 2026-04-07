import { ProviderConfig, ProviderStatus } from '@/lib/types';

const STORAGE_KEY = 'opc-globe-provider-config';

function safeWindow() {
  return typeof window !== 'undefined' ? window : null;
}

export function getStoredProviderConfig(): ProviderConfig | null {
  const target = safeWindow();
  if (!target) {
    return null;
  }
  const raw = target.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as ProviderConfig;
  } catch {
    return null;
  }
}

export function storeProviderConfig(config: ProviderConfig) {
  const target = safeWindow();
  if (!target) {
    return;
  }
  target.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  target.dispatchEvent(new CustomEvent('opc-provider-updated'));
}

export function clearStoredProviderConfig() {
  const target = safeWindow();
  if (!target) {
    return;
  }
  target.localStorage.removeItem(STORAGE_KEY);
  target.dispatchEvent(new CustomEvent('opc-provider-updated'));
}

export function redactProviderStatus(config: ProviderConfig | null): ProviderStatus {
  if (!config) {
    return { connected: false };
  }
  return {
    connected: true,
    type: config.type,
    model: config.model,
    baseUrl: config.baseUrl,
  };
}
