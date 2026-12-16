import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export interface Settings {
  vibration: boolean;
  showStatus: boolean;
}

interface SettingsContextValue {
  settings: Settings;
  updateSettings: (changes: Partial<Settings>) => void;
}

const DEFAULT_SETTINGS: Settings = { vibration: true, showStatus: true };

const SettingsContext = createContext<SettingsContextValue | null>(null);

/** Só em memória por enquanto: a persistência entra com o cache local (T1.18). */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const updateSettings = useCallback(
    (changes: Partial<Settings>) => setSettings((current) => ({ ...current, ...changes })),
    [],
  );
  const value = useMemo(() => ({ settings, updateSettings }), [settings, updateSettings]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const value = useContext(SettingsContext);
  if (!value) throw new Error('useSettings must be used inside SettingsProvider');
  return value;
}
