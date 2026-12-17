import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FileCode2, Search, Sparkles } from 'lucide-react';
import { CodeBlock } from '@/components/ui/CodeBlock';
import { EmptyState, ErrorNote, PageHeader, Skeleton } from '@/components/ui/primitives';
import { useRepos } from '@/context/ReposContext';
import { searchCode } from '@/lib/api';
import type { SearchResult } from '@/lib/types';
import { cn, parseGithub } from '@/lib/utils';

const EXAMPLES = ['where do we verify the auth token', 'how are database migrations run', 'retry logic for failed requests', 'function that splits files into chunks'];

function Score({ value }: { value: number }) {
  const pct = Math.max(0, Math.min(100, Math.round(value * 100)));
  const tone = pct >= 70 ? 'text-ok' : pct >= 50 ? 'text-azure' : 'text-muted';
  return (
    <div className="flex items-center gap-2" title={`Relevance score ${value.toFixed(3)}`}>
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-raised"><div className="h-full rounded-full bg-gradient-to-r from-accent to-azure" style={{ width: `${pct}%` }} /></div>
      <span className={cn('font-mono text-xs tabular-nums', tone)}>{pct}%</span>
    </div>
  );
}

export default function CodeSearch() {
  const { selected, repos } = useRepos();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [asked, setAsked] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const abort = useRef<AbortController | null>(null);
  const ready = selected?.indexingStatus === 'ready';
  const gh = selected ? parseGithub(selected.githubUrl) : null;

  useEffect(() => { setResults(null); setError(''); }, [selected?.id]);
  useEffect(() => () => abort.current?.abort(), []);

  async function run(q: string) {
    const text = q.trim();
    if (text.length < 2 || !selected || !ready) return;
    abort.current?.abort();
    const ctrl = new AbortController(); abort.current = ctrl;
    setLoading(true); setError(''); setAsked(text);
    try { const r = await searchCode(selected.id, text, 12, ctrl.signal); if (!ctrl.signal.aborted) setResults(r); }
    catch (e) { if ((e as { kind?: string }).kind !== 'cancelled') { setError((e as Error).message); setResults(null); } }
    finally { if (!ctrl.signal.aborted) setLoading(false); }
  }
  const submit = (e: FormEvent) => { e.preventDefault(); void run(query); };

  return (
    <div>
      <PageHeader title="Semantic code search" subtitle="Describe what you’re looking for in plain English — SyntaxIQ finds the code that does it." />
      <form onSubmit={submit} className="glass flex items-center gap-2 rounded-2xl p-2 focus-within:border-accent/60 focus-within:ring-4 focus-within:ring-accent/10">
        <Search size={18} className="ml-3 shrink-0 text-faint" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} disabled={!ready} aria-label="Search query" maxLength={1000}
          placeholder={ready ? 'e.g. where is the user session validated?' : 'Select an indexed repository first'} className="min-w-0 flex-1 bg-transparent px-1 py-2.5 text-[15px] outline-none placeholder:text-faint" />
        <button type="submit" disabled={!ready || loading || query.trim().length < 2} className="btn-primary !py-2">{loading ? 'Searching…' : 'Search'}</button>
      </form>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
        <span>{selected ? <>Searching <span className="font-mono text-ink">{selected.name}</span></> : 'No repository selected'}</span>
        {ready && !results && !loading && EXAMPLES.map((ex) => <button key={ex} onClick={() => { setQuery(ex); void run(ex); }} className="rounded-full border border-line px-2.5 py-1 transition hover:border-accent/50 hover:text-ink">{ex}</button>)}
      </div>

      <div className="mt-7 space-y-4">
        {repos.length === 0 ? <EmptyState icon={<Search size={22} />} title="Nothing to search yet" body="Connect and index a repository to search its code with natural language." action={<Link to="/app/repositories?connect=1" className="btn-primary">Connect repository</Link>} />
          : selected && !ready ? <ErrorNote message={`${selected.name} is ${selected.indexingStatus}. Search is available once indexing completes.`} />
          : error ? <ErrorNote message={error} onRetry={() => void run(asked)} />
          : loading ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-44" />)
          : results && results.length === 0 ? <EmptyState icon={<Search size={22} />} title="No matching code" body={`Nothing relevant found for “${asked}”. Try describing behaviour rather than exact names.`} />
          : results && (<>
            <div className="text-sm text-muted">{results.length} results for <span className="text-ink">“{asked}”</span></div>
            {results.map((r, i) => (
              <motion.article key={`${r.filePath}-${r.startLine}-${i}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.04 }} className="panel overflow-hidden">
                <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <FileCode2 size={15} className="shrink-0 text-accent" />
                    <div className="min-w-0">
                      <div className="truncate font-mono text-sm">{r.filePath}<span className="text-muted">:{r.startLine}-{r.endLine}</span></div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-muted">
                        {selected && <span>{gh ? `${gh.owner}/${gh.repo}` : selected.name}</span>}
                        {r.symbolName && <span className="font-mono text-ink/80">{r.symbolType !== 'module' ? `${r.symbolType} ` : ''}{r.symbolName}</span>}
                        <span>{r.language}</span>
                        {r.relatedFrom && <span className="inline-flex items-center gap-1 text-azure"><Sparkles size={11} />related to {r.relatedFrom}</span>}
                      </div>
                    </div>
                  </div>
                  <Score value={r.similarity} />
                </header>
                <div className="p-3"><CodeBlock code={r.content} language={r.language} startLine={r.startLine} filename={r.filePath.split('/').pop()} maxHeight="320px" /></div>
              </motion.article>
            ))}
          </>)}
      </div>
    </div>
  );
}
