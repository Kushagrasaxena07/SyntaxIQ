import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type ThemePref = 'dark' | 'light' | 'system';
interface ThemeValue { pref: ThemePref; resolved: 'dark' | 'light'; setPref: (p: ThemePref) => void; toggle: () => void }
const Ctx = createContext<ThemeValue | null>(null);
const KEY = 'syntaxiq-theme';

function read(): ThemePref {
  try { const v = localStorage.getItem(KEY); if (v === 'dark' || v === 'light' || v === 'system') return v; } catch { /* storage blocked */ }
  return 'dark';
}
const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches;

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [pref, setPrefState] = useState<ThemePref>(read);
  const [sysDark, setSysDark] = useState(systemDark);
  const resolved = pref === 'system' ? (sysDark ? 'dark' : 'light') : pref;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const h = (e: MediaQueryListEvent) => setSysDark(e.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  useEffect(() => { document.documentElement.classList.toggle('dark', resolved === 'dark'); }, [resolved]);

  const setPref = useCallback((p: ThemePref) => { setPrefState(p); try { localStorage.setItem(KEY, p); } catch { /* ignore */ } }, []);
  const toggle = useCallback(() => setPref(resolved === 'dark' ? 'light' : 'dark'), [resolved, setPref]);
  const value = useMemo(() => ({ pref, resolved, setPref, toggle }), [pref, resolved, setPref, toggle]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useTheme() { const v = useContext(Ctx); if (!v) throw new Error('useTheme outside ThemeProvider'); return v; }
