import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, BadgeCheck, Braces, Database, FileSearch, Github, Layers, MessagesSquare, Radio, ScanSearch, ShieldCheck, Sparkles, Workflow } from 'lucide-react';
import { HeroPreview } from '@/components/landing/HeroPreview';
import { Logo } from '@/components/ui/Logo';
import { Reveal } from '@/components/ui/primitives';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useAuth } from '@/context/AuthContext';

const PILLARS = [
  { icon: Database, title: 'Repository indexing', body: 'Connect a GitHub URL. SyntaxIQ walks the tree, chunks code along symbol boundaries, embeds every chunk and stores it in Postgres with pgvector. Re-index on demand, cancel or retry jobs.', tag: 'chunk · embed · store' },
  { icon: ScanSearch, title: 'Semantic code search', body: 'Describe behaviour in plain English. Hybrid retrieval blends vector similarity with keyword and symbol signals, then re-ranks — each result shows its file, lines and a relevance score.', tag: 'hybrid · re-ranked' },
  { icon: MessagesSquare, title: 'AI code assistance', body: 'Ask about architecture, bugs or flow. Answers stream in from the retrieved code and cite file:line ranges, which the backend checks against what was actually retrieved.', tag: 'streaming · cited' },
];

const FEATURES = [
  { icon: BadgeCheck, title: 'Citation auditing', body: 'Every answer reports whether its file and line citations match retrieved chunks: verified, partial or unverified.' },
  { icon: Radio, title: 'Live streaming', body: 'Server-sent events deliver tokens as they’re generated, with a stop button and retry.' },
  { icon: Layers, title: 'Gemini or Ollama', body: 'Pick your generation provider per account and enable automatic fallback.' },
  { icon: FileSearch, title: 'Source explorer', body: 'Browse indexed files as a tree and preview source straight from GitHub.' },
  { icon: Workflow, title: 'Resilient indexing', body: 'Persistent job queue with progress, cooperative cancellation, retries and stale-file handling.' },
  { icon: ShieldCheck, title: 'Private by default', body: 'Firebase-verified tokens on every request. Repositories and chats are scoped to their owner.' },
];

const STEPS = [
  { n: '01', title: 'Connect', body: 'Paste a GitHub repository URL.' },
  { n: '02', title: 'Index', body: 'Files are chunked, embedded and stored. Watch live progress.' },
  { n: '03', title: 'Search', body: 'Find code by meaning, not just by string match.' },
  { n: '04', title: 'Ask', body: 'Get cited answers and follow up in the same thread.' },
];

const STACK = [
  { name: 'PostgreSQL + pgvector', sub: 'Vector & keyword storage' }, { name: 'Gemini · Ollama', sub: 'Generation & embeddings' },
  { name: 'Firebase Auth', sub: 'Email & Google sign-in' }, { name: 'Express 5', sub: 'REST + SSE API' },
  { name: 'React · Vite · TypeScript', sub: 'This interface' }, { name: 'Drizzle ORM', sub: 'Typed migrations' },
];

export default function Landing() {
  const { user } = useAuth();
  const cta = user ? { to: '/app', label: 'Open dashboard' } : { to: '/signup', label: 'Start for free' };
  return (
    <div className="relative overflow-x-clip">
      <header className="fixed inset-x-0 top-0 z-40 border-b border-line/60 bg-canvas/70 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5">
          <Logo />
          <nav className="hidden items-center gap-7 text-sm text-muted md:flex">
            {[['Product', '#product'], ['Features', '#features'], ['How it works', '#workflow'], ['Stack', '#stack']].map(([l, h]) => <a key={l} href={h} className="transition hover:text-ink">{l}</a>)}
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {!user && <Link to="/login" className="btn-quiet hidden sm:inline-flex">Sign in</Link>}
            <Link to={cta.to} className="btn-primary !py-2">{cta.label}</Link>
          </div>
        </div>
      </header>

      <section className="relative px-5 pb-24 pt-32 sm:pt-40">
        <div className="grid-bg pointer-events-none absolute inset-x-0 top-0 h-[640px]" />
        <div className="pointer-events-none absolute left-1/2 top-24 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-accent/20 blur-[140px]" />
        <div className="relative mx-auto max-w-4xl text-center">
          <motion.a href="#product" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mx-auto mb-7 inline-flex items-center gap-2 rounded-full border border-line bg-surface/60 py-1 pl-1 pr-3.5 text-xs text-muted backdrop-blur transition hover:text-ink">
            <span className="rounded-full bg-gradient-to-r from-accent to-azure px-2 py-0.5 font-medium text-[rgb(var(--on-accent))]">New</span>Citation-audited answers<ArrowRight size={12} />
          </motion.a>
          <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05, duration: 0.6 }} className="text-balance text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl md:text-7xl">
            Ask your codebase.<br /><span className="gradient-text">Get answers with receipts.</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.6 }} className="mx-auto mt-6 max-w-2xl text-balance text-lg text-muted">
            SyntaxIQ indexes any GitHub repository, makes it searchable by meaning, and answers questions with citations to the exact files and lines — so you can trust it and verify it.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.6 }} className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link to={cta.to} className="btn-primary !px-6 !py-3">{cta.label}<ArrowRight size={16} /></Link>
            <a href="#product" className="btn-ghost !px-6 !py-3">See how it works</a>
          </motion.div>
        </div>
        <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.8, ease: [0.22, 1, 0.36, 1] }} className="relative mt-16 sm:mt-20"><HeroPreview /></motion.div>
      </section>

      <section id="product" className="scroll-mt-20 px-5 py-24">
        <div className="mx-auto max-w-6xl">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">The pipeline</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">From a GitHub URL to a conversation</h2>
            <p className="mt-3 text-muted">Three layers that work together, each visible in the product.</p>
          </Reveal>
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {PILLARS.map((p, i) => (
              <Reveal key={p.title} delay={i * 0.08}>
                <div className="panel group relative h-full overflow-hidden p-7 transition hover:border-accent/40">
                  <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-accent/10 blur-2xl transition group-hover:bg-accent/20" />
                  <div className="mb-5 grid h-11 w-11 place-items-center rounded-xl border border-line bg-gradient-to-br from-accent/20 to-azure/10 text-accent"><p.icon size={20} /></div>
                  <h3 className="text-lg font-semibold">{p.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted">{p.body}</p>
                  <div className="mt-5 font-mono text-[11px] uppercase tracking-wider text-faint">{p.tag}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="scroll-mt-20 border-y border-line bg-surface/40 px-5 py-24">
        <div className="mx-auto max-w-6xl">
          <Reveal className="max-w-xl"><p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">Built for developers</p><h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Details that earn trust</h2></Reveal>
          <div className="mt-12 grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <Reveal key={f.title} delay={(i % 3) * 0.07}>
                <div className="flex gap-4"><div className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line bg-raised text-azure"><f.icon size={17} /></div>
                  <div><h3 className="font-semibold">{f.title}</h3><p className="mt-1.5 text-sm leading-relaxed text-muted">{f.body}</p></div></div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="workflow" className="scroll-mt-20 px-5 py-24">
        <div className="mx-auto max-w-6xl">
          <Reveal className="mx-auto max-w-xl text-center"><p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">Workflow</p><h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Up and running in minutes</h2></Reveal>
          <div className="relative mt-14 grid gap-6 md:grid-cols-4">
            <div className="absolute left-0 right-0 top-[22px] hidden h-px bg-gradient-to-r from-transparent via-line to-transparent md:block" />
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={i * 0.08} className="relative">
                <div className="relative z-10 mb-5 grid h-11 w-11 place-items-center rounded-full border border-accent/40 bg-canvas font-mono text-sm text-accent shadow-glow">{s.n}</div>
                <h3 className="font-semibold">{s.title}</h3><p className="mt-1.5 text-sm text-muted">{s.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="stack" className="scroll-mt-20 border-t border-line px-5 py-20">
        <div className="mx-auto max-w-6xl">
          <Reveal className="mb-10 flex items-end justify-between gap-6"><div><p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">Under the hood</p><h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">A boringly solid stack</h2></div><Braces className="hidden text-faint sm:block" size={28} /></Reveal>
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-3">
            {STACK.map((s) => <div key={s.name} className="bg-surface p-5 transition hover:bg-raised"><div className="text-sm font-medium">{s.name}</div><div className="mt-1 text-xs text-muted">{s.sub}</div></div>)}
          </div>
        </div>
      </section>

      <section className="px-5 pb-24">
        <Reveal>
          <div className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl border border-accent/30 bg-surface px-6 py-16 text-center">
            <div className="absolute inset-0 bg-gradient-to-br from-accent/20 via-transparent to-azure/20" />
            <div className="grid-bg absolute inset-0 opacity-50" />
            <div className="relative">
              <Sparkles className="mx-auto mb-5 text-accent" size={26} />
              <h2 className="mx-auto max-w-xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl">Stop grepping. Start asking.</h2>
              <p className="mx-auto mt-3 max-w-md text-muted">Connect a repository and get your first cited answer in minutes.</p>
              <Link to={cta.to} className="btn-primary mt-8 !px-7 !py-3">{cta.label}<ArrowRight size={16} /></Link>
            </div>
          </div>
        </Reveal>
      </section>

      <footer className="border-t border-line px-5 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 sm:flex-row">
          <div className="flex items-center gap-4"><Logo /><span className="text-xs text-muted">© {new Date().getFullYear()} SyntaxIQ</span></div>
          <nav className="flex items-center gap-6 text-sm text-muted">
            <a href="#product" className="hover:text-ink">Product</a><a href="#features" className="hover:text-ink">Features</a><Link to="/login" className="hover:text-ink">Sign in</Link>
            <a href="https://github.com" target="_blank" rel="noreferrer noopener" aria-label="GitHub" className="hover:text-ink"><Github size={16} /></a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
