import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bug, Download, FileText, GitPullRequest, Network, Play, Search } from 'lucide-react';
import { CopyButton } from '@/components/ui/CodeBlock';
import { Markdown } from '@/components/ui/Markdown';
import { EmptyState, ErrorNote, PageHeader, Skeleton, Spinner } from '@/components/ui/primitives';
import { Sources } from '@/components/ui/Sources';
import { useRepos } from '@/context/ReposContext';
import * as api from '@/lib/api';
import type { ArchitectureGraph, DocKind, IntelligenceResult } from '@/lib/types';
import { cn, formatNumber } from '@/lib/utils';

type Tab = 'debug' | 'docs' | 'pr' | 'architecture';
const TABS: Array<{ id: Tab; label: string; icon: typeof Bug; blurb: string }> = [
  { id: 'debug', label: 'Debug', icon: Bug, blurb: 'Paste an error or stack trace. SyntaxIQ finds the related code and separates confirmed facts from hypotheses.' },
  { id: 'docs', label: 'Docs', icon: FileText, blurb: 'Generate documentation grounded only in indexed source — nothing invented.' },
  { id: 'pr', label: 'PR review', icon: GitPullRequest, blurb: 'Read-only AI review of a GitHub pull request diff: bugs, security, breaking changes, missing tests.' },
  { id: 'architecture', label: 'Architecture', icon: Network, blurb: 'Import relationships derived from your indexed source.' },
];
const DOC_KINDS: Array<{ v: DocKind; label: string }> = [
  { v: 'architecture', label: 'Architecture' }, { v: 'readme', label: 'README' }, { v: 'api', label: 'API reference' }, { v: 'module', label: 'Module guide' }, { v: 'setup', label: 'Setup guide' },
];

function ResultCard({ title, markdown, sources, model, footer, filename }: { title: string; markdown: string; sources: IntelligenceResult['sources']; model?: string | null; footer?: ReactNode; filename?: string }) {
  function download() {
    const url = URL.createObjectURL(new Blob([markdown], { type: 'text/markdown' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: filename ?? 'syntaxiq-output.md' });
    a.click(); URL.revokeObjectURL(url);
  }
  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="panel mt-6">
      <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        <div className="flex items-center gap-1">{model && model !== 'none' && <span className="mr-2 font-mono text-[11px] text-faint">{model}</span>}<CopyButton text={markdown} />{filename && <button onClick={download} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-muted hover:bg-raised hover:text-ink"><Download size={13} />Download</button>}</div>
      </header>
      <div className="px-5 py-4">{footer}<Markdown>{markdown}</Markdown><Sources sources={sources} /></div>
    </motion.section>
  );
}

function useRun<T>() {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function run(fn: () => Promise<T>) {
    setBusy(true); setError(''); setData(null);
    try { setData(await fn()); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return { data, error, busy, run };
}

function DebugTab({ repoId }: { repoId: string }) {
  const [text, setText] = useState('');
  const { data, error, busy, run } = useRun<IntelligenceResult>();
  const valid = text.trim().length >= 5;
  return (<>
    <div className="panel p-5">
      <label className="block"><span className="mb-1.5 block text-sm font-medium">Error message or stack trace</span>
        <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={12000} rows={8} placeholder={'TypeError: Cannot read properties of undefined (reading \'id\')\n    at getUser (src/services/users.js:42:18)'} className="input font-mono text-[13px]" /></label>
      <div className="mt-4 flex items-center justify-between"><span className="text-xs text-faint">{text.length.toLocaleString()} / 12,000</span>
        <button disabled={!valid || busy} onClick={() => run(() => api.debugError(repoId, text.trim()))} className="btn-primary">{busy ? <Spinner /> : <Play size={15} />}Analyze error</button></div>
    </div>
    {error && <div className="mt-5"><ErrorNote message={error} /></div>}
    {busy && <Skeleton className="mt-6 h-48" />}
    {data && <ResultCard title="Analysis" markdown={data.answer} sources={data.sources} model={data.model} filename="debug-analysis.md" />}
  </>);
}

function DocsTab({ repoId, repoName }: { repoId: string; repoName: string }) {
  const [kind, setKind] = useState<DocKind>('architecture');
  const [topic, setTopic] = useState('');
  const { data, error, busy, run } = useRun<IntelligenceResult & { documentation: string }>();
  return (<>
    <div className="panel p-5">
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Document type">
        {DOC_KINDS.map((k) => <button key={k.v} role="radio" aria-checked={kind === k.v} onClick={() => setKind(k.v)} className={cn('rounded-full border px-3.5 py-1.5 text-sm transition', kind === k.v ? 'border-accent bg-accent/15 text-ink' : 'border-line text-muted hover:text-ink')}>{k.label}</button>)}
      </div>
      <label className="mt-5 block"><span className="mb-1.5 block text-sm font-medium">Focus <span className="font-normal text-muted">(optional)</span></span>
        <input value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={500} placeholder="e.g. authentication and session handling" className="input" /></label>
      <div className="mt-4 flex justify-end"><button disabled={busy} onClick={() => run(() => api.generateDocs(repoId, kind, topic))} className="btn-primary">{busy ? <Spinner /> : <FileText size={15} />}Generate documentation</button></div>
    </div>
    {error && <div className="mt-5"><ErrorNote message={error} /></div>}
    {busy && <Skeleton className="mt-6 h-64" />}
    {data && <ResultCard title={`${DOC_KINDS.find((k) => k.v === kind)?.label} documentation`} markdown={data.documentation || data.answer} sources={data.sources} model={data.model} filename={`${repoName}-${kind}.md`} />}
  </>);
}

function PrTab({ repoId }: { repoId: string }) {
  const [num, setNum] = useState('');
  const { data, error, busy, run } = useRun<IntelligenceResult & { review: string; pullNumber: number; diffTruncated: boolean }>();
  const n = Number(num);
  const valid = Number.isInteger(n) && n > 0 && n <= 1000000;
  return (<>
    <div className="panel p-5">
      <label className="block max-w-xs"><span className="mb-1.5 block text-sm font-medium">Pull request number</span>
        <div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-faint">#</span>
          <input inputMode="numeric" value={num} onChange={(e) => setNum(e.target.value.replace(/\D/g, ''))} placeholder="123" className="input pl-7 font-mono" /></div></label>
      <p className="mt-2 text-xs text-muted">Reviews the diff of a PR in this repository. Nothing is modified or merged.</p>
      <div className="mt-4 flex justify-end"><button disabled={!valid || busy} onClick={() => run(() => api.reviewPullRequest(repoId, n))} className="btn-primary">{busy ? <Spinner /> : <GitPullRequest size={15} />}Review pull request</button></div>
    </div>
    {error && <div className="mt-5"><ErrorNote message={error} /></div>}
    {busy && <Skeleton className="mt-6 h-56" />}
    {data && <ResultCard title={`Review · PR #${data.pullNumber}`} markdown={data.review || data.answer} sources={data.sources ?? []} model={data.model} filename={`pr-${data.pullNumber}-review.md`}
      footer={data.diffTruncated ? <div className="mb-4 rounded-lg border border-warn/30 bg-warn/10 px-3 py-2 text-xs text-warn">This diff was large and truncated — only the first part was reviewed.</div> : undefined} />}
  </>);
}

function ArchitectureTab({ repoId }: { repoId: string }) {
  const [graph, setGraph] = useState<ArchitectureGraph | null>(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { let live = true; setGraph(null); setError(''); api.getArchitecture(repoId).then((g) => live && setGraph(g)).catch((e) => live && setError((e as Error).message)); return () => { live = false; }; }, [repoId]);

  const derived = useMemo(() => {
    if (!graph) return null;
    const byFile = new Map<string, string[]>();
    const inbound = new Map<string, number>();
    for (const e of graph.edges) {
      byFile.set(e.sourceFile, [...(byFile.get(e.sourceFile) ?? []), e.targetSpecifier]);
      inbound.set(e.targetSpecifier, (inbound.get(e.targetSpecifier) ?? 0) + 1);
    }
    const ranked = [...inbound.entries()].sort((a, b) => b[1] - a[1]);
    return {
      files: [...byFile.entries()].sort((a, b) => a[0].localeCompare(b[0])),
      internal: ranked.filter(([t]) => t.startsWith('.')).slice(0, 8),
      external: ranked.filter(([t]) => !t.startsWith('.')).slice(0, 8),
    };
  }, [graph]);

  if (error) return <ErrorNote message={error} />;
  if (!graph || !derived) return <Skeleton className="h-72" />;
  if (graph.edges.length === 0) return <EmptyState icon={<Network size={22} />} title="No relationships indexed" body="Import relationships are captured while indexing. Re-index this repository if it was indexed before this feature existed." />;
  const files = derived.files.filter(([f]) => !q || f.toLowerCase().includes(q.toLowerCase()));
  const Bar = ({ rows, max }: { rows: Array<[string, number]>; max: number }) => (
    <ul className="space-y-2.5">{rows.map(([t, n]) => <li key={t}><div className="flex justify-between gap-3 text-xs"><span className="truncate font-mono">{t}</span><span className="tabular-nums text-muted">{n}</span></div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-raised"><div className="h-full rounded-full bg-gradient-to-r from-accent to-azure" style={{ width: `${(n / max) * 100}%` }} /></div></li>)}</ul>
  );
  return (<>
    <div className="grid grid-cols-3 gap-4">
      {[['Source files', derived.files.length], ['Import targets', graph.nodes.filter((n) => n.kind === 'import-target').length], ['Relationships', graph.count]].map(([k, v]) => <div key={k as string} className="panel p-4"><div className="text-xs uppercase tracking-wider text-faint">{k}</div><div className="mt-1 text-xl font-semibold tabular-nums">{formatNumber(v as number)}</div></div>)}
    </div>
    {graph.count >= 2000 && <p className="mt-3 text-xs text-warn">Showing the first 2,000 relationships.</p>}
    <div className="mt-5 grid gap-5 md:grid-cols-2">
      <div className="panel p-5"><h3 className="mb-4 text-sm font-semibold">Most-imported internal modules</h3>{derived.internal.length ? <Bar rows={derived.internal} max={derived.internal[0][1]} /> : <p className="text-sm text-muted">None found.</p>}</div>
      <div className="panel p-5"><h3 className="mb-4 text-sm font-semibold">Most-used external packages</h3>{derived.external.length ? <Bar rows={derived.external} max={derived.external[0][1]} /> : <p className="text-sm text-muted">None found.</p>}</div>
    </div>
    <section className="panel mt-5 overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-line p-3"><h3 className="pl-2 text-sm font-semibold">Imports by file</h3>
        <div className="relative w-56"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter files…" className="input !py-1.5 pl-9 text-[13px]" /></div></div>
      <ul className="max-h-[460px] divide-y divide-line overflow-auto">
        {files.slice(0, 200).map(([file, targets]) => (
          <li key={file}><button onClick={() => setOpen(open === file ? null : file)} className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-[13px] hover:bg-raised/50"><span className="truncate font-mono">{file}</span><span className="shrink-0 text-xs text-muted">{targets.length} imports</span></button>
            <AnimatePresence initial={false}>{open === file && <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden bg-raised/30"><div className="flex flex-wrap gap-1.5 px-4 py-3">{targets.map((t, i) => <span key={`${t}-${i}`} className={cn('rounded-md border px-2 py-0.5 font-mono text-[11px]', t.startsWith('.') ? 'border-accent/30 text-accent' : 'border-line text-muted')}>{t}</span>)}</div></motion.div>}</AnimatePresence></li>
        ))}
      </ul>
    </section>
  </>);
}

export default function Intelligence() {
  const { selected, repos } = useRepos();
  const [tab, setTab] = useState<Tab>('debug');
  const ready = selected?.indexingStatus === 'ready';
  const current = TABS.find((t) => t.id === tab)!;
  return (
    <div>
      <PageHeader title="Code intelligence" subtitle={selected ? `Analysing ${selected.name}` : 'Debug, document and review your code.'} />
      {repos.length === 0 ? <EmptyState icon={<Network size={22} />} title="Connect a repository first" body="These tools work on indexed source code." action={<Link to="/app/repositories?connect=1" className="btn-primary">Connect repository</Link>} />
        : !ready ? <ErrorNote message={`${selected?.name} is ${selected?.indexingStatus}. These tools are available once indexing completes.`} /> : (<>
          <div role="tablist" className="mb-2 flex gap-1 overflow-x-auto rounded-xl border border-line bg-surface/60 p-1">
            {TABS.map((t) => <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={cn('relative flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition', tab === t.id ? 'text-ink' : 'text-muted hover:text-ink')}>
              {tab === t.id && <motion.span layoutId="intel-tab" className="absolute inset-0 rounded-lg border border-accent/30 bg-accent/10" />}<t.icon size={15} className="relative" /><span className="relative">{t.label}</span></button>)}
          </div>
          <p className="mb-5 px-1 text-sm text-muted">{current.blurb}</p>
          {tab === 'debug' && <DebugTab repoId={selected!.id} />}
          {tab === 'docs' && <DocsTab repoId={selected!.id} repoName={selected!.name} />}
          {tab === 'pr' && <PrTab repoId={selected!.id} />}
          {tab === 'architecture' && <ArchitectureTab repoId={selected!.id} />}
        </>)}
    </div>
  );
}
