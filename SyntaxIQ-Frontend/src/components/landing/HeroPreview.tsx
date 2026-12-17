import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { BadgeCheck, Boxes, FileCode2, LayoutDashboard, MessageSquare, Search, Settings, Sparkles } from 'lucide-react';

const ANSWER = 'Requests are authenticated in verifyToken(), which reads the Bearer token and checks it with Firebase Admin before attaching the user to the request.';
const FILES = [
  { path: 'src/middleware/auth.js', lines: 'L12–34', score: 94 },
  { path: 'src/services/firebase/admin.js', lines: 'L1–22', score: 81 },
  { path: 'src/routes/index.js', lines: 'L5–9', score: 67 },
];

export function HeroPreview() {
  const [pct, setPct] = useState(0);
  const [typed, setTyped] = useState(0);
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setPct(100); setTyped(ANSWER.length); return; }
    setPct(0); setTyped(0);
    const t1 = window.setInterval(() => setPct((p) => (p >= 100 ? 100 : p + 2)), 40);
    let t2: number;
    const start = window.setTimeout(() => { t2 = window.setInterval(() => setTyped((n) => (n >= ANSWER.length ? n : n + 2)), 28); }, 2200);
    const loop = window.setTimeout(() => setCycle((c) => c + 1), 11000);
    return () => { clearInterval(t1); clearInterval(t2); clearTimeout(start); clearTimeout(loop); };
  }, [cycle]);

  const done = typed >= ANSWER.length;
  return (
    <div className="relative mx-auto max-w-5xl" aria-hidden>
      <div className="absolute -inset-x-10 -inset-y-8 -z-10 rounded-[40px] bg-gradient-to-r from-accent/25 via-azure/20 to-accent/25 blur-3xl" />
      <div className="glass overflow-hidden rounded-2xl shadow-2xl">
        <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-danger/70" /><span className="h-2.5 w-2.5 rounded-full bg-warn/70" /><span className="h-2.5 w-2.5 rounded-full bg-ok/70" />
          <span className="mx-auto rounded-md bg-raised/70 px-12 py-0.5 font-mono text-[11px] text-muted">syntaxiq.ai/app/assistant</span>
        </div>
        <div className="grid grid-cols-[56px_1fr] md:grid-cols-[180px_1fr_240px]">
          <div className="hidden flex-col gap-1 border-r border-line p-3 md:flex">
            {[[LayoutDashboard, 'Dashboard'], [Boxes, 'Repositories'], [MessageSquare, 'AI Assistant'], [Search, 'Code Search'], [Settings, 'Settings']].map(([Icon, label], i) => {
              const I = Icon as typeof Search;
              return <div key={label as string} className={`flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-xs ${i === 2 ? 'bg-accent/15 text-ink' : 'text-muted'}`}><I size={14} className={i === 2 ? 'text-accent' : ''} />{label as string}</div>;
            })}
          </div>
          <div className="grid place-items-start gap-1 border-r border-line p-2 md:hidden">{[LayoutDashboard, Boxes, MessageSquare, Search].map((I, i) => <div key={i} className={`grid h-9 w-9 place-items-center rounded-md ${i === 2 ? 'bg-accent/15 text-accent' : 'text-muted'}`}><I size={15} /></div>)}</div>

          <div className="min-h-[340px] space-y-4 p-4 sm:p-5">
            <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md border border-accent/25 bg-gradient-to-br from-accent/20 to-azure/10 px-3.5 py-2 text-[13px]">How does authentication work in this API?</div>
            <div className="flex gap-2.5">
              <div className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-gradient-to-br from-accent to-azure text-[rgb(var(--on-accent))]"><Sparkles size={12} /></div>
              <div className="min-w-0 flex-1 text-[13px] leading-6 text-ink/90">
                {typed === 0 ? <span className="text-muted">Searching the codebase…</span> : <>{ANSWER.slice(0, typed)}{!done && <span className="ml-0.5 inline-block h-3.5 w-0.5 translate-y-0.5 animate-blink bg-accent" />}</>}
                {done && <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-3 overflow-hidden rounded-lg border border-line bg-canvas/70">
                  <div className="flex items-center justify-between border-b border-line bg-raised/50 px-3 py-1 font-mono text-[10.5px] text-muted"><span>auth.js</span><span className="inline-flex items-center gap-1 text-ok"><BadgeCheck size={11} />verified citation</span></div>
                  <pre className="overflow-hidden px-3 py-2 font-mono text-[11.5px] leading-5"><code><span className="text-[var(--hl-keyword)]">const</span> decoded = <span className="text-[var(--hl-keyword)]">await</span> admin.<span className="text-[var(--hl-title)]">auth</span>(){'\n'}  .<span className="text-[var(--hl-title)]">verifyIdToken</span>(token);</code></pre>
                </motion.div>}
              </div>
            </div>
          </div>

          <div className="hidden space-y-4 border-l border-line p-4 md:block">
            <div>
              <div className="mb-2 flex items-center justify-between text-[11px] text-muted"><span className="font-medium text-ink">Indexing</span><span className="tabular-nums">{Math.min(pct, 100)}%</span></div>
              <div className="h-1.5 overflow-hidden rounded-full bg-raised"><div className="h-full rounded-full bg-gradient-to-r from-accent to-azure" style={{ width: `${Math.min(pct, 100)}%` }} /></div>
              <div className="mt-1.5 text-[10.5px] text-faint">{pct >= 100 ? 'Ready · embeddings stored' : 'Chunking & embedding files…'}</div>
            </div>
            <div>
              <div className="mb-2 text-[11px] font-medium">Top matches</div>
              <div className="space-y-2">
                {FILES.map((f, i) => (
                  <motion.div key={f.path} initial={{ opacity: 0, x: 10 }} animate={{ opacity: pct > 30 + i * 20 ? 1 : 0, x: pct > 30 + i * 20 ? 0 : 10 }} className="rounded-lg border border-line bg-raised/40 p-2">
                    <div className="flex items-center gap-1.5 text-[10.5px]"><FileCode2 size={11} className="text-accent" /><span className="truncate font-mono">{f.path}</span></div>
                    <div className="mt-1.5 flex items-center gap-2"><div className="h-1 flex-1 overflow-hidden rounded-full bg-raised"><div className="h-full rounded-full bg-gradient-to-r from-accent to-azure" style={{ width: `${f.score}%` }} /></div><span className="font-mono text-[10px] text-muted">{f.score}%</span></div>
                    <div className="mt-1 font-mono text-[10px] text-faint">{f.lines}</div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-faint">Illustrative preview</p>
    </div>
  );
}
