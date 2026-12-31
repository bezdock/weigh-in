import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { tokens, type Tokens } from './tokens';

export type Appearance = 'system' | 'dark' | 'light';

interface ThemeValue {
  t: Tokens;
  mode: 'dark' | 'light';
  appearance: Appearance;
  setAppearance(a: Appearance): void;
}

const Ctx = createContext<ThemeValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  // EXPO_PUBLIC_THEME pins a theme for the screenshot checks.
  const [appearance, setAppearance] = useState<Appearance>((process.env.EXPO_PUBLIC_THEME as Appearance) || 'system');
  const mode = appearance === 'system' ? (system === 'light' ? 'light' : 'dark') : appearance;
  const value = useMemo(() => ({ t: tokens[mode], mode, appearance, setAppearance }), [mode, appearance]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme(): ThemeValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useTheme outside ThemeProvider');
  return v;
}
