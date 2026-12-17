import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronRight, ExternalLink, File, FileWarning, Folder, GitBranch, MessageSquare, RefreshCw, RotateCw, Search, Square } from 'lucide-react';
import { CodeBlock } from '@/components/ui/CodeBlock';
import { ErrorNote, Skeleton, Spinner } from '@/components/ui/primitives';
import { StatusPill } from '@/components/ui/StatusPill';
import { useRepos } from '@/context/ReposContext';
import * as api from '@/lib/api';
import type { IndexingJob, RepoFile } from '@/lib/types';
import { cn, dominantLanguage, extOf, formatDuration, formatNumber, parseGithub, timeAgo } from '@/lib/utils';

interface Node { name: string; path: string; children: Map<string, Node>; file?: RepoFile }

function buildTree(files: RepoFile[]): Node {
  const root: Node = { name: '', path: '', children: new Map() };
  for (const f of files) {
    const parts = f.filePath.split('/');
    let cur = root;
    parts.forEach((part, i) => {
      const path = parts.slice(0, i + 1).join('/');
      if (!cur.children.has(part)) cur.children.set(part, { name: part, path, children: new Map() });
      cur = cur.children.get(part)!;
      if (i === parts.length - 1) cur.file = f;
    });
  }
  return root;
}

function TreeRow({ node, depth, selected, onSelect, forceOpen }: { node: Node; depth: number; selected: string | null; onSelect: (f: RepoFile) => void; forceOpen: boolean }) {
  const [open, setOpen] = useState(depth < 1);
  const isDir = !node.file;
  const kids = useMemo(() => [...node.children.values()].sort((a, b) => Number(!!a.file) - Number(!!b.file) || a.name.localeCompare(b.name)), [node]);
  const expanded = open || forceOpen;
  return (
    <div>
      <button onClick={() => (isDir ? setOpen((o) => !o) : onSelect(node.file!))} style={{ paddingLeft: 8 + depth * 14 }}
        className={cn('flex w-full items-center gap-1.5 rounded-md py-1 pr-2 text-left text-[13px] hover:bg-raised', selected === node.path && 'bg-accent/10 text-ink', node.file?.isStale && 'opacity-60')}>
        {isDir ? <ChevronRight size={13} className={cn('shrink-0 text-faint transition', expanded && 'rotate-90')} /> : <span className="w-[13px]" />}
        {isDir ? <Folder size={14} className="shrink-0 text-azure" /> : <File size={14} className="shrink-0 text-muted" />}
        <span className="truncate">{node.name}</span>
        {node.file && <span className="ml-auto shrink-0 text-[10px] tabular-nums text-faint">{node.file.chunkCount}</span>}
      </button>
      {isDir && expanded && kids.map((k) => <TreeRow key={k.path} node={k} depth={depth + 1} selected={selected} onSelect={onSelect} forceOpen={forceOpen} />)}
    </div>
  );
}

function JobsPanel({ repoId, active, onChange }: { repoId: string; active: boolean; onChange: () => void }) {
  const [jobs, setJobs] = useState<IndexingJob[] | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const load = useCallback(() => api.getRepositoryJobs(repoId).then((j) => { setJobs(j); setErr(''); }).catch((e) => setErr((e as Error).message)), [repoId]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { if (!active) return; const t = window.setInterval(() => void load(), 3000); return () => window.clearInterval(t); }, [active, load]);

  async function act(kind: 'cancel' | 'retry', id: string) {
    setBusy(id); setErr('');
    try { await (kind === 'cancel' ? api.cancelJob(id) : api.retryJob(id)); await load(); onChange(); } catch (e) { setErr((e as Error).message); } finally { setBusy(null); }
  }

  return (
    <section className="panel">
      <div className="border-b border-line px-5 py-4"><h2 className="text-sm font-semibold">Indexing history</h2></div>
      <div className="p-5">
        {err && <ErrorNote message={err} />}
        {!jobs ? <Skeleton className="h-20" /> : jobs.length === 0 ? <p className="text-sm text-muted">No indexing jobs yet.</p> : (
          <ul className="space-y-3">
            {jobs.slice(0, 6).map((j) => {
              const live = j.status === 'queued' || j.status === 'running';
              const p = j.progress ?? {};
              return (
                <li key={j.id} className="rounded-lg border border-line bg-raised/30 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2"><StatusPill status={j.status} /><span className="text-xs text-muted">{timeAgo(j.createdAt)}</span></div>
                    <div className="flex gap-1">
                      {live && <button disabled={busy === j.id} onClick={() => act('cancel', j.id)} className="btn-quiet !px-2 !py-1 text-xs"><Square size={11} />Cancel</button>}
                      {(j.status === 'failed' || j.status === 'cancelled') && <button disabled={busy === j.id} onClick={() => act('retry', j.id)} className="btn-quiet !px-2 !py-1 text-xs"><RotateCw size={11} />Retry</button>}
                    </div>
                  </div>
                  {live && <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-raised"><div className="h-full rounded-full bg-gradient-to-r from-accent to-azure transition-all" style={{ width: `${p.percent ?? 4}%` }} /></div>}
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                    {p.processed != null && <span>{formatNumber(p.processed)}/{formatNumber(p.discovered)} files</span>}
                    {p.chunks != null && <span>{formatNumber(p.chunks)} chunks</span>}
                    {!!p.failed && <span className="text-danger">{p.failed} failed</span>}
                    {!!p.skipped && <span>{p.skipped} skipped</span>}
                    <span>attempt {j.attempts}/{j.maxAttempts}</span>
                  </div>
                  {j.error && <p className="mt-2 line-clamp-3 text-xs text-danger">{j.error}</p>}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

export default function RepositoryDetail() {
  const { id = '' } = useParams();
  const { repos, loading, reindex, select, refresh } = useRepos();
  const repo = repos.find((r) => r.id === id);
  const [files, setFiles] = useState<RepoFile[] | null>(null);
  const [filesErr, setFilesErr] = useState('');
  const [filter, setFilter] = useState('');
  const [current, setCurrent] = useState<RepoFile | null>(null);
  const [src, setSrc] = useState<{ content: string; branch: string; size: number } | null>(null);
  const [srcErr, setSrcErr] = useState('');
  const [srcLoading, setSrcLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionErr, setActionErr] = useState('');

  const ready = repo?.indexingStatus === 'ready';
  const active = !!repo && ['queued', 'indexing', 'pending'].includes(repo.indexingStatus);

  useEffect(() => {
    if (!repo || active) return;
    let live = true;
    api.listRepositoryFiles(id).then((f) => { if (live) { setFiles(f); setFilesErr(''); } }).catch((e) => live && setFilesErr((e as Error).message));
    return () => { live = false; };
  }, [id, repo?.indexingStatus, active]); // eslint-disable-line react-hooks/exhaustive-deps

  async function openFile(f: RepoFile) {
    setCurrent(f); setSrc(null); setSrcErr(''); setSrcLoading(true);
    try { const s = await api.getSource(id, f.filePath); setSrc({ content: s.content, branch: s.branch, size: s.size }); }
    catch (e) { setSrcErr((e as Error).message); } finally { setSrcLoading(false); }
  }

  const visible = useMemo(() => (files ?? []).filter((f) => !filter || f.filePath.toLowerCase().includes(filter.toLowerCase())), [files, filter]);
  const tree = useMemo(() => buildTree(visible), [visible]);
  const language = useMemo(() => (files ? dominantLanguage(files) : null), [files]);
  const gh = repo ? parseGithub(repo.githubUrl) : null;
  const branch = src?.branch ?? repo?.defaultBranch;

  if (loading && !repo) return <Skeleton className="h-64" />;
  if (!repo) return <div className="text-center"><p className="text-muted">Repository not found.</p><Link to="/app/repositories" className="btn-ghost mt-4">Back to repositories</Link></div>;

  return (
    <div>
      <Link to="/app/repositories" className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft size={14} />Repositories</Link>
      <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-semibold tracking-tight">{repo.name}</h1><StatusPill status={repo.indexingStatus} /></div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            <a href={repo.githubUrl} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 font-mono hover:text-ink">{gh ? `${gh.owner}/${gh.repo}` : repo.githubUrl}<ExternalLink size={12} /></a>
            {branch && <span className="inline-flex items-center gap-1 font-mono"><GitBranch size={13} />{branch}</span>}
            {language && <span>{language}</span>}
          </div>
          {repo.description && <p className="mt-2 max-w-2xl text-sm text-muted">{repo.description}</p>}
        </div>
        <div className="flex gap-2">
          <button disabled={busy || active} onClick={async () => { setBusy(true); setActionErr(''); try { await reindex(id); } catch (e) { setActionErr((e as Error).message); } finally { setBusy(false); } }} className="btn-ghost">{busy ? <Spinner size={15} /> : <RefreshCw size={15} />}Re-index</button>
          <Link to="/app/assistant" onClick={() => select(id)} className={cn('btn-primary', !ready && 'pointer-events-none opacity-50')}><MessageSquare size={15} />Ask AI</Link>
          <Link to="/app/search" onClick={() => select(id)} className={cn('btn-ghost', !ready && 'pointer-events-none opacity-50')}><Search size={15} />Search</Link>
        </div>
      </div>
      {actionErr && <div className="mb-5"><ErrorNote message={actionErr} /></div>}
      {repo.indexingStatus === 'failed' && repo.indexingError && <div className="mb-5"><ErrorNote message={repo.indexingError} /></div>}

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        {[['Chunks', formatNumber(repo.chunkCount)], ['Embedded', formatNumber(repo.embeddedChunks)], ['Files', `${formatNumber(repo.indexedFiles)}${repo.totalFiles ? ` / ${formatNumber(repo.totalFiles)}` : ''}`], ['Last indexed', `${timeAgo(repo.lastIndexedAt)}${repo.indexingDurationMs ? ` · ${formatDuration(repo.indexingDurationMs)}` : ''}`]].map(([k, v]) => (
          <div key={k} className="panel p-4"><div className="text-xs uppercase tracking-wider text-faint">{k}</div><div className="mt-1.5 text-lg font-semibold tabular-nums">{v}</div></div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="panel flex h-[620px] flex-col overflow-hidden lg:col-span-1">
          <div className="border-b border-line p-3">
            <div className="relative"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" /><input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter files…" className="input !py-2 pl-9 text-[13px]" /></div>
            <div className="mt-2 px-1 text-xs text-muted">{files ? `${formatNumber(visible.length)} indexed files` : 'Loading…'}</div>
          </div>
          <div className="flex-1 overflow-auto p-2">
            {active ? <p className="p-4 text-sm text-muted">Files will appear once indexing finishes.</p>
              : filesErr ? <ErrorNote message={filesErr} />
              : !files ? <div className="space-y-2 p-2">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-6" />)}</div>
              : visible.length === 0 ? <p className="p-4 text-sm text-muted">No files match.</p>
              : [...tree.children.values()].sort((a, b) => Number(!!a.file) - Number(!!b.file) || a.name.localeCompare(b.name)).map((n) => <TreeRow key={n.path} node={n} depth={0} selected={current?.filePath ?? null} onSelect={openFile} forceOpen={!!filter} />)}
          </div>
        </section>

        <section className="panel min-h-[620px] overflow-hidden lg:col-span-2">
          {!current ? (
            <div className="grid h-full min-h-[620px] place-items-center p-8 text-center text-sm text-muted"><div><File size={28} className="mx-auto mb-3 text-faint" />Select a file to preview its source.</div></div>
          ) : (
            <div className="flex h-full flex-col">
              <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
                <div className="min-w-0"><div className="truncate font-mono text-sm">{current.filePath}</div><div className="text-xs text-muted">{current.chunkCount} chunks · lines {current.firstLine}–{current.lastLine}{current.isStale && ' · stale revision'}</div></div>
                {gh && branch && <a href={`${repo.githubUrl}/blob/${branch}/${current.filePath}`} target="_blank" rel="noreferrer noopener" className="btn-quiet !px-2 !py-1.5 text-xs"><ExternalLink size={13} />GitHub</a>}
              </div>
              <div className="flex-1 overflow-auto p-4">
                {srcLoading ? <div className="grid place-items-center p-10 text-muted"><Spinner size={20} /></div>
                  : srcErr ? <div className="flex items-start gap-3 rounded-lg border border-line bg-raised/40 p-4 text-sm text-muted"><FileWarning size={16} className="mt-0.5 shrink-0" />{srcErr}</div>
                  : src && <CodeBlock code={src.content} language={extOf(current.filePath)} filename={current.filePath.split('/').pop()} />}
              </div>
            </div>
          )}
        </section>
      </div>

      <div className="mt-6"><JobsPanel repoId={id} active={active} onChange={() => void refresh()} /></div>
    </div>
  );
}
