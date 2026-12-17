import { useEffect, useState } from 'react';
import { listRepositoryFiles } from './api';
import { dominantLanguage } from './utils';

const cache = new Map<string, string | null>();
const pending = new Map<string, Promise<string | null>>();

/** Derives a repository's primary language from its indexed file inventory (no dedicated endpoint exists). */
export function useRepoLanguage(id: string, ready: boolean): string | null | undefined {
  const [lang, setLang] = useState<string | null | undefined>(cache.get(id));
  useEffect(() => {
    if (!ready) return;
    if (cache.has(id)) { setLang(cache.get(id)); return; }
    let live = true;
    const p = pending.get(id) ?? listRepositoryFiles(id).then((f) => dominantLanguage(f)).catch(() => null);
    pending.set(id, p);
    p.then((l) => { cache.set(id, l); pending.delete(id); if (live) setLang(l); });
    return () => { live = false; };
  }, [id, ready]);
  return lang;
}

export const clearRepoLanguage = (id: string) => cache.delete(id);
