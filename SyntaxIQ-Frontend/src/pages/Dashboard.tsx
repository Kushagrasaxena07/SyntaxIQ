import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowUpRight, Blocks, Boxes, Database, FileCode2, MessageSquare, Plus, Search, Sparkles, type LucideIcon } from 'lucide-react';
import { EmptyState, PageHeader, Skeleton } from '@/components/ui/primitives';
import { StatusPill } from '@/components/ui/StatusPill';
import { useAuth } from '@/context/AuthContext';
import { useChat } from '@/context/ChatContext';
import { useRepos } from '@/context/ReposContext';
import { formatNumber, timeAgo } from '@/lib/utils';

function Stat({ label, value, hint, icon: Icon, i }: { label: string; value: string; hint?: string; icon: LucideIcon; i: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="panel relative overflow-hidden p-5">
      <div className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-accent/10 blur-2xl" />
      <div className="flex items-center justify-between text-muted"><span className="text-xs font-medium uppercase tracking-wider">{label}</span><Icon size={16} /></div>
      <div className="mt-3 text-3xl font-semibold tabular-nums tracking-tight">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted">{hint}</div>}
    </motion.div>
  );
}

interface Activity { id: string; at: number; icon: LucideIcon; tone: string; text: string; to: string }

export default function Dashboard() {
  const { user } = useAuth();
  const { repos, loading, selected } = useRepos();
  const { conversations } = useChat();

  const stats = useMemo(() => {
    const ready = repos.filter((r) => r.indexingStatus === 'ready');
    return {
      total: repos.length,
      ready: ready.length,
      active: repos.filter((r) => ['queued', 'indexing', 'pending'].includes(r.indexingStatus)).length,
      failed: repos.filter((r) => r.indexingStatus === 'failed').length,
      chunks: repos.reduce((s, r) => s + (r.chunkCount || 0), 0),
      embedded: repos.reduce((s, r) => s + (r.embeddedChunks || 0), 0),
      files: repos.reduce((s, r) => s + (r.indexedFiles || 0), 0),
    };
  }, [repos]);

  // Activity is derived from real timestamps on repositories and conversations (there is no activity endpoint).
  const activity = useMemo<Activity[]>(() => {
    const items: Activity[] = [];
    for (const r of repos) {
      items.push({ id: `c-${r.id}`, at: new Date(r.createdAt).getTime(), icon: Plus, tone: 'text-azure', text: `Connected ${r.name}`, to: `/app/repositories/${r.id}` });
      if (r.lastIndexedAt && r.indexingStatus === 'ready') items.push({ id: `i-${r.id}`, at: new Date(r.lastIndexedAt).getTime(), icon: Database, tone: 'text-ok', text: `Indexed ${r.name} · ${formatNumber(r.chunkCount)} chunks`, to: `/app/repositories/${r.id}` });
      if (r.indexingStatus === 'failed') items.push({ id: `f-${r.id}`, at: new Date(r.lastIndexedAt ?? r.createdAt).getTime(), icon: AlertCircle, tone: 'text-danger', text: `Indexing failed for ${r.name}`, to: `/app/repositories/${r.id}` });
    }
    for (const c of conversations) items.push({ id: `q-${c.id}`, at: c.updatedAt, icon: MessageSquare, tone: 'text-accent', text: `“${c.title}” in ${c.repositoryName}`, to: '/app/assistant' });
    return items.filter((a) => !Number.isNaN(a.at)).sort((a, b) => b.at - a.at).slice(0, 8);
  }, [repos, conversations]);

  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div>
      <PageHeader title={`${greet}, ${user?.name.split(' ')[0] ?? 'there'}`} subtitle="Here’s the state of your indexed codebases."
        actions={<Link to="/app/repositories?connect=1" className="btn-primary"><Plus size={16} />Connect repository</Link>} />

      {loading && repos.length === 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[116px]" />)}</div>
      ) : repos.length === 0 ? (
        <EmptyState icon={<Boxes size={22} />} title="Connect your first repository" body="Paste a GitHub URL and SyntaxIQ will chunk, embed and index it so you can search and chat with the code."
          action={<Link to="/app/repositories?connect=1" className="btn-primary"><Plus size={16} />Connect repository</Link>} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat i={0} icon={Boxes} label="Repositories" value={formatNumber(stats.total)} hint={`${stats.ready} indexed${stats.active ? ` · ${stats.active} in progress` : ''}${stats.failed ? ` · ${stats.failed} failed` : ''}`} />
            <Stat i={1} icon={Blocks} label="Code chunks" value={formatNumber(stats.chunks)} hint={`${formatNumber(stats.embedded)} embedded`} />
            <Stat i={2} icon={FileCode2} label="Files indexed" value={formatNumber(stats.files)} />
            <Stat i={3} icon={MessageSquare} label="Conversations" value={formatNumber(conversations.length)} />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-5">
            <section className="panel lg:col-span-3">
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <h2 className="text-sm font-semibold">Indexed repositories</h2>
                <Link to="/app/repositories" className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink">View all <ArrowUpRight size={12} /></Link>
              </div>
              <ul className="divide-y divide-line">
                {repos.slice(0, 6).map((r) => {
                  const pct = r.totalFiles ? Math.min(100, Math.round(((r.indexedFiles ?? 0) / r.totalFiles) * 100)) : r.indexingStatus === 'ready' ? 100 : 0;
                  return (
                    <li key={r.id}>
                      <Link to={`/app/repositories/${r.id}`} className="flex items-center gap-4 px-5 py-3.5 transition hover:bg-raised/50">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2"><span className="truncate text-sm font-medium">{r.name}</span>{selected?.id === r.id && <span className="rounded bg-accent/15 px-1.5 py-0.5 text-[10px] font-medium text-accent">ACTIVE</span>}</div>
                          <div className="mt-2 h-1 overflow-hidden rounded-full bg-raised"><motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, ease: 'easeOut' }} className="h-full rounded-full bg-gradient-to-r from-accent to-azure" /></div>
                        </div>
                        <div className="hidden w-24 text-right text-xs text-muted sm:block"><div className="tabular-nums text-ink">{formatNumber(r.chunkCount)}</div>chunks</div>
                        <StatusPill status={r.indexingStatus} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>

            <div className="space-y-6 lg:col-span-2">
              <section className="panel p-5">
                <h2 className="mb-3 text-sm font-semibold">Quick actions</h2>
                <div className="grid gap-2">
                  {[
                    { to: '/app/assistant', icon: Sparkles, title: 'Ask the assistant', sub: selected ? `About ${selected.name}` : 'Chat with your code' },
                    { to: '/app/search', icon: Search, title: 'Search code', sub: 'Natural-language semantic search' },
                    { to: '/app/repositories?connect=1', icon: Plus, title: 'Connect repository', sub: 'Index another GitHub repo' },
                  ].map((a) => (
                    <Link key={a.title} to={a.to} className="group flex items-center gap-3 rounded-lg border border-line bg-raised/30 p-3 transition hover:border-accent/50 hover:bg-raised">
                      <span className="grid h-9 w-9 place-items-center rounded-lg bg-accent/10 text-accent"><a.icon size={16} /></span>
                      <span className="min-w-0 flex-1"><span className="block text-sm font-medium">{a.title}</span><span className="block truncate text-xs text-muted">{a.sub}</span></span>
                      <ArrowUpRight size={14} className="text-faint transition group-hover:text-ink" />
                    </Link>
                  ))}
                </div>
              </section>

              <section className="panel p-5">
                <h2 className="mb-3 text-sm font-semibold">Recent activity</h2>
                {activity.length === 0 ? <p className="text-sm text-muted">Nothing yet.</p> : (
                  <ol className="relative space-y-4 before:absolute before:bottom-1 before:left-[13px] before:top-1 before:w-px before:bg-line">
                    {activity.map((a) => (
                      <li key={a.id}><Link to={a.to} className="relative flex gap-3">
                        <span className={`relative z-10 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line bg-surface ${a.tone}`}><a.icon size={13} /></span>
                        <span className="min-w-0"><span className="block truncate text-sm">{a.text}</span><span className="text-xs text-muted">{timeAgo(a.at)}</span></span>
                      </Link></li>
                    ))}
                  </ol>
                )}
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
