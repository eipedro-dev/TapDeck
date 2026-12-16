import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { z } from 'zod';

const KEY = 'tapdeck.settings';

const Settings = z.object({ vibration: z.boolean(), showStatus: z.boolean() });
export type Settings = z.infer<typeof Settings>;

interface SettingsContextValue {
  settings: Settings;
  updateSettings: (changes: Partial<Settings>) => void;
}

const DEFAULT_SETTINGS: Settings = { vibration: true, showStatus: true };

const SettingsContext = createContext<SettingsContextValue | null>(null);

/** Preferências deste celular. Continuam depois de fechar o app e de sair da conta. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((saved) => saved !== null && setSettings(Settings.parse(JSON.parse(saved))))
      // Ilegível: valem as preferências padrão.
      .catch(() => {});
  }, []);

  const updateSettings = useCallback(
    (changes: Partial<Settings>) => {
      const next = { ...settings, ...changes };
      setSettings(next);
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
    },
    [settings],
  );
  const value = useMemo(() => ({ settings, updateSettings }), [settings, updateSettings]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const value = useContext(SettingsContext);
  if (!value) throw new Error('useSettings must be used inside SettingsProvider');
  return value;
}
