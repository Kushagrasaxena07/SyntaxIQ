import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as api from '@/lib/api';
import type { Repository } from '@/lib/types';
import { useAuth } from './AuthContext';

interface ReposValue {
  repos: Repository[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  connect: (url: string) => Promise<string>;
  reindex: (id: string) => Promise<string>;
  remove: (id: string) => Promise<void>;
  selectedId: string | null;
  select: (id: string) => void;
  selected: Repository | null;
}

const Ctx = createContext<ReposValue | null>(null);
const SEL_KEY = 'syntaxiq-selected-repo';
const ACTIVE = new Set(['queued', 'indexing', 'pending']);

export function ReposProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [repos, setRepos] = useState<Repository[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(() => { try { return localStorage.getItem(SEL_KEY); } catch { return null; } });
  const inflight = useRef(false);

  const refresh = useCallback(async () => {
    if (inflight.current) return;
    inflight.current = true;
    try {
      const list = await api.listRepositories();
      setRepos(list); setError(null);
    } catch (e) { setError((e as Error).message); } finally { inflight.current = false; setLoading(false); }
  }, []);

  useEffect(() => {
    if (!user) { setRepos([]); setError(null); return; }
    setLoading(true);
    void refresh();
  }, [user?.uid, refresh]); // eslint-disable-line react-hooks/exhaustive-deps

  // Poll while anything is queued/indexing so progress appears without a manual refresh.
  const anyActive = repos.some((r) => ACTIVE.has(r.indexingStatus));
  useEffect(() => {
    if (!user || !anyActive) return;
    const t = window.setInterval(() => { void refresh(); }, 4000);
    return () => window.clearInterval(t);
  }, [user, anyActive, refresh]);

  const select = useCallback((id: string) => { setSelectedId(id); try { localStorage.setItem(SEL_KEY, id); } catch { /* ignore */ } }, []);

  const connect = useCallback(async (url: string) => {
    const r = await api.connectRepository(url.trim());
    await refresh();
    select(r.repository.id);
    return r.message;
  }, [refresh, select]);

  const reindex = useCallback(async (id: string) => {
    const r = await api.reindexRepository(id);
    setRepos((list) => list.map((x) => (x.id === id ? { ...x, indexingStatus: 'queued' } : x)));
    void refresh();
    return r.message;
  }, [refresh]);

  const remove = useCallback(async (id: string) => {
    await api.deleteRepository(id);
    setRepos((list) => list.filter((x) => x.id !== id));
  }, []);

  const selected = useMemo(() => repos.find((r) => r.id === selectedId) ?? repos.find((r) => r.indexingStatus === 'ready') ?? repos[0] ?? null, [repos, selectedId]);

  const value = useMemo(() => ({ repos, loading, error, refresh, connect, reindex, remove, selectedId: selected?.id ?? null, select, selected }),
    [repos, loading, error, refresh, connect, reindex, remove, select, selected]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useRepos() { const v = useContext(Ctx); if (!v) throw new Error('useRepos outside ReposProvider'); return v; }
