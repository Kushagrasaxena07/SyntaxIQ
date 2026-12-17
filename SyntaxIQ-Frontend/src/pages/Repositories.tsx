import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Boxes, ExternalLink, GitBranch, Github, MoreHorizontal, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { EmptyState, ErrorNote, PageHeader, Skeleton, Spinner } from '@/components/ui/primitives';
import { StatusPill } from '@/components/ui/StatusPill';
import { useRepos } from '@/context/ReposContext';
import { useRepoLanguage } from '@/lib/useRepoLanguage';
import type { Repository } from '@/lib/types';
import { LANG_COLORS, formatNumber, isGithubUrl, parseGithub, timeAgo } from '@/lib/utils';

function ConnectModal({ onClose }: { onClose: () => void }) {
  const { connect } = useRepos();
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const valid = isGithubUrl(url);
  const parsed = parseGithub(url.trim());

  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && !busy && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [busy, onClose]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!valid) { setError('Enter a full GitHub URL, e.g. https://github.com/vercel/next.js'); return; }
    setBusy(true); setError('');
    try { await connect(url); onClose(); } catch (err) { setError((err as Error).message); setBusy(false); }
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <motion.form role="dialog" aria-modal="true" aria-labelledby="connect-title" onSubmit={submit} initial={{ opacity: 0, scale: 0.96, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} className="glass w-full max-w-md rounded-2xl p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div><h2 id="connect-title" className="text-lg font-semibold">Connect a repository</h2><p className="mt-1 text-sm text-muted">SyntaxIQ will fetch, chunk and embed the code. Public repositories work out of the box.</p></div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1 text-muted hover:bg-raised"><X size={18} /></button>
        </div>
        <label className="mt-5 block"><span className="mb-1.5 block text-sm font-medium">GitHub URL</span>
          <div className="relative"><Github size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
            <input autoFocus className="input pl-9 font-mono text-[13px]" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://github.com/owner/repository" /></div>
        </label>
        {valid && parsed && <p className="mt-2 text-xs text-muted">Will connect <span className="font-mono text-ink">{parsed.owner}/{parsed.repo}</span></p>}
        {error && <div role="alert" className="mt-4 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">{error}</div>}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={busy} className="btn-quiet">Cancel</button>
          <button type="submit" disabled={busy || !url.trim()} className="btn-primary">{busy ? <Spinner /> : <Plus size={16} />}Connect &amp; index</button>
        </div>
      </motion.form>
    </motion.div>
  );
}

function RepoCard({ repo, i }: { repo: Repository; i: number }) {
  const { reindex, remove, select, selected } = useRepos();
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const lang = useRepoLanguage(repo.id, repo.indexingStatus === 'ready');
  const active = ['queued', 'indexing', 'pending'].includes(repo.indexingStatus);
  const gh = parseGithub(repo.githubUrl);
  const pct = repo.totalFiles ? Math.min(100, Math.round(((repo.indexedFiles ?? 0) / repo.totalFiles) * 100)) : 0;

  async function doReindex() {
    setBusy(true); setMsg(null);
    try { await reindex(repo.id); } catch (e) { setMsg({ tone: 'err', text: (e as Error).message }); } finally { setBusy(false); }
  }
  async function doDelete() {
    setBusy(true);
    try { await remove(repo.id); } catch (e) { setMsg({ tone: 'err', text: (e as Error).message }); setBusy(false); setConfirm(false); }
  }

  return (
    <motion.article layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ delay: i * 0.04 }} className="panel group relative flex flex-col p-5 transition hover:border-accent/40">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link to={`/app/repositories/${repo.id}`} className="block truncate text-[15px] font-semibold hover:text-accent">{repo.name}</Link>
          <div className="mt-0.5 truncate font-mono text-xs text-muted">{gh ? `${gh.owner}/${gh.repo}` : repo.githubUrl}</div>
        </div>
        <div className="relative">
          <button onClick={() => setMenu((m) => !m)} aria-label="Repository menu" className="rounded-md p-1.5 text-muted hover:bg-raised hover:text-ink"><MoreHorizontal size={16} /></button>
          {menu && (<>
            <div className="fixed inset-0 z-20" onClick={() => setMenu(false)} />
            <div className="absolute right-0 z-30 mt-1 w-44 rounded-xl border border-line bg-surface p-1 text-sm shadow-2xl">
              <a href={repo.githubUrl} target="_blank" rel="noreferrer noopener" className="flex items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-raised"><ExternalLink size={14} />Open on GitHub</a>
              <button onClick={() => { setMenu(false); setConfirm(true); }} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-danger hover:bg-danger/10"><Trash2 size={14} />Remove</button>
            </div>
          </>)}
        </div>
      </div>

      <p className="mt-3 line-clamp-2 min-h-[2.5rem] text-sm text-muted">{repo.description || 'No description provided.'}</p>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
        {lang && <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: LANG_COLORS[lang] ?? 'rgb(var(--faint))' }} />{lang}</span>}
        {repo.defaultBranch && <span className="inline-flex items-center gap-1 font-mono"><GitBranch size={12} />{repo.defaultBranch}</span>}
        <StatusPill status={repo.indexingStatus} />
      </div>

      {active ? (
        <div className="mt-4">
          <div className="mb-1.5 flex justify-between text-xs text-muted"><span>{repo.indexingStatus === 'queued' ? 'Waiting for a worker…' : `${formatNumber(repo.indexedFiles)} / ${formatNumber(repo.totalFiles)} files`}</span>{repo.totalFiles ? <span>{pct}%</span> : null}</div>
          <div className="h-1.5 overflow-hidden rounded-full bg-raised">
            {repo.totalFiles ? <motion.div animate={{ width: `${pct}%` }} className="h-full rounded-full bg-gradient-to-r from-accent to-azure" /> : <div className="h-full w-1/3 animate-pulse rounded-full bg-gradient-to-r from-accent to-azure" />}
          </div>
        </div>
      ) : (
        <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-line pt-4 text-xs">
          <div><dt className="text-faint">Chunks</dt><dd className="mt-0.5 font-medium tabular-nums text-ink">{formatNumber(repo.chunkCount)}</dd></div>
          <div><dt className="text-faint">Files</dt><dd className="mt-0.5 font-medium tabular-nums text-ink">{formatNumber(repo.indexedFiles)}</dd></div>
          <div><dt className="text-faint">Indexed</dt><dd className="mt-0.5 font-medium text-ink">{timeAgo(repo.lastIndexedAt)}</dd></div>
        </dl>
      )}
      {repo.indexingStatus === 'failed' && repo.indexingError && <p className="mt-3 line-clamp-2 text-xs text-danger">{repo.indexingError}</p>}
      {msg && <p role="alert" className={`mt-3 text-xs ${msg.tone === 'err' ? 'text-danger' : 'text-ok'}`}>{msg.text}</p>}

      <div className="mt-5 flex gap-2">
        <button onClick={doReindex} disabled={busy || active} className="btn-ghost flex-1 !py-2 text-[13px]">{busy ? <Spinner size={14} /> : <RefreshCw size={14} />}{repo.indexingStatus === 'ready' ? 'Re-index' : repo.indexingStatus === 'failed' ? 'Retry index' : 'Index'}</button>
        <Link to={`/app/repositories/${repo.id}`} className="btn-ghost flex-1 !py-2 text-[13px]">Explore</Link>
        {repo.indexingStatus === 'ready' && selected?.id !== repo.id && <button onClick={() => select(repo.id)} className="btn-quiet !px-3 !py-2 text-[13px]">Use</button>}
      </div>

      <AnimatePresence>{confirm && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-10 grid place-items-center rounded-xl bg-surface/95 p-5 text-center backdrop-blur">
          <div><p className="text-sm font-medium">Remove {repo.name}?</p><p className="mt-1 text-xs text-muted">Its index and related conversations will be deleted.</p>
            <div className="mt-4 flex justify-center gap-2"><button onClick={() => setConfirm(false)} className="btn-ghost !py-1.5">Cancel</button><button onClick={doDelete} disabled={busy} className="btn !bg-danger !py-1.5 text-white">{busy && <Spinner size={14} />}Remove</button></div></div>
        </motion.div>
      )}</AnimatePresence>
    </motion.article>
  );
}

export default function Repositories() {
  const { repos, loading, error, refresh } = useRepos();
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(params.get('connect') === '1');
  const close = () => { setOpen(false); if (params.has('connect')) { params.delete('connect'); setParams(params, { replace: true }); } };

  return (
    <div>
      <PageHeader title="Repositories" subtitle="Connect GitHub repositories and manage their search index."
        actions={<><button onClick={() => void refresh()} className="btn-ghost" aria-label="Refresh"><RefreshCw size={15} /></button><button onClick={() => setOpen(true)} className="btn-primary"><Plus size={16} />Connect repository</button></>} />
      {error && <div className="mb-5"><ErrorNote message={error} onRetry={() => void refresh()} /></div>}
      {loading && repos.length === 0 ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-60" />)}</div>
      ) : repos.length === 0 && !error ? (
        <EmptyState icon={<Boxes size={22} />} title="No repositories yet" body="Connect a GitHub repository to start indexing code for search and AI answers." action={<button onClick={() => setOpen(true)} className="btn-primary"><Plus size={16} />Connect repository</button>} />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3"><AnimatePresence>{repos.map((r, i) => <RepoCard key={r.id} repo={r} i={i} />)}</AnimatePresence></div>
      )}
      <AnimatePresence>{open && <ConnectModal onClose={close} />}</AnimatePresence>
    </div>
  );
}
