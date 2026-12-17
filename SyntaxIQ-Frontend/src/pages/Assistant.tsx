import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUp, BadgeCheck, History, MessageSquarePlus, RotateCcw, ShieldAlert, Sparkles, Square, ThumbsDown, ThumbsUp, Trash2, X } from 'lucide-react';
import { CopyButton } from '@/components/ui/CodeBlock';
import { Markdown } from '@/components/ui/Markdown';
import { Sources } from '@/components/ui/Sources';
import { StatusPill } from '@/components/ui/StatusPill';
import { useChat } from '@/context/ChatContext';
import { useRepos } from '@/context/ReposContext';
import type { ChatMessage, SourceRef } from '@/lib/types';
import { cn, extOf, timeAgo } from '@/lib/utils';

const SUGGESTIONS = [
  'Give me a high-level overview of this codebase’s architecture',
  'Where is authentication handled and how does it work?',
  'How are API routes defined and validated?',
  'Which files should I read first to onboard?',
];

function AuditBadge({ m }: { m: ChatMessage }) {
  const a = m.citationAudit;
  if (!a || a.status === 'missing') return null;
  const ok = a.status === 'verified';
  const Icon = ok ? BadgeCheck : ShieldAlert;
  const label = ok ? 'Citations verified' : a.status === 'partially_verified' ? 'Citations partially verified' : 'Citations unverified';
  return <span title={`${a.verifiedCount} of ${a.citationCount} citations match retrieved code`} className={cn('inline-flex items-center gap-1 text-xs', ok ? 'text-ok' : 'text-warn')}><Icon size={13} />{label}</span>;
}

function Bubble({ m, last }: { m: ChatMessage; last: boolean }) {
  const { retry, rate, busy } = useChat();
  if (m.role === 'user') {
    return <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex justify-end"><div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md border border-accent/25 bg-gradient-to-br from-accent/20 to-azure/10 px-4 py-2.5 text-[15px]">{m.content}</div></motion.div>;
  }
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex gap-3">
      <div className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-accent to-azure text-[rgb(var(--on-accent))]"><Sparkles size={14} /></div>
      <div className="min-w-0 flex-1">
        {m.status === 'pending' && <div className="flex items-center gap-2 py-2 text-sm text-muted" role="status"><span className="flex gap-1">{[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent" style={{ animationDelay: `${i * 0.15}s` }} />)}</span>Searching the codebase…</div>}
        {m.content && <div className="relative"><Markdown>{m.content}</Markdown>{m.status === 'streaming' && <span className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 animate-blink bg-accent" />}</div>}
        {m.status === 'stopped' && <p className="mt-2 text-xs text-muted">Generation stopped.</p>}
        {m.status === 'error' && <div role="alert" className="mt-2 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">{m.error || 'Something went wrong.'}</div>}
        {(m.status === 'streaming' || m.status === 'done') && <Sources sources={m.sources} />}
        {m.status !== 'pending' && m.status !== 'streaming' && (
          <div className="mt-3 flex flex-wrap items-center gap-1 text-muted">
            {m.content && <CopyButton text={m.content} label="Copy answer" />}
            {last && !busy && <button onClick={() => retry(m.id)} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs hover:bg-raised hover:text-ink"><RotateCcw size={13} />Regenerate</button>}
            {m.serverMessageId && m.status === 'done' && <>
              <button onClick={() => rate(m, 1)} aria-label="Good answer" aria-pressed={m.feedback === 1} className={cn('rounded-md p-1.5 hover:bg-raised', m.feedback === 1 && 'text-ok')}><ThumbsUp size={13} /></button>
              <button onClick={() => rate(m, -1)} aria-label="Bad answer" aria-pressed={m.feedback === -1} className={cn('rounded-md p-1.5 hover:bg-raised', m.feedback === -1 && 'text-danger')}><ThumbsDown size={13} /></button>
            </>}
            <span className="ml-auto flex items-center gap-3"><AuditBadge m={m} />{m.model && <span className="font-mono text-[11px] text-faint">{m.model}</span>}</span>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function HistoryList({ onPick }: { onPick?: () => void }) {
  const { conversations, activeId, open, remove, newChat, loadingHistory } = useChat();
  return (
    <div className="flex h-full flex-col">
      <div className="p-3"><button onClick={() => { newChat(); onPick?.(); }} className="btn-ghost w-full"><MessageSquarePlus size={15} />New chat</button></div>
      <div className="flex-1 space-y-0.5 overflow-auto px-2 pb-3">
        {loadingHistory && <p className="px-3 py-2 text-xs text-muted">Loading history…</p>}
        {!loadingHistory && conversations.length === 0 && <p className="px-3 py-6 text-center text-xs text-muted">No conversations yet.</p>}
        {conversations.map((c) => (
          <div key={c.id} className={cn('group flex items-center rounded-lg transition hover:bg-raised', c.id === activeId && 'bg-accent/10')}>
            <button onClick={() => { open(c.id); onPick?.(); }} className="min-w-0 flex-1 px-3 py-2 text-left">
              <div className="truncate text-[13px]">{c.title}</div>
              <div className="truncate text-[11px] text-muted">{c.repositoryName} · {timeAgo(c.updatedAt)}</div>
            </button>
            <button onClick={() => void remove(c.id)} aria-label={`Delete ${c.title}`} className="mr-1 rounded-md p-1.5 text-faint opacity-0 hover:text-danger focus:opacity-100 group-hover:opacity-100"><Trash2 size={13} /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Assistant() {
  const { active, busy, send, stop } = useChat();
  const { selected, repos } = useRepos();
  const [input, setInput] = useState('');
  const [drawer, setDrawer] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const stick = useRef(true);
  const ready = selected?.indexingStatus === 'ready';
  const lastContent = active?.messages[active.messages.length - 1]?.content;

  useLayoutEffect(() => { const el = scroller.current; if (el && stick.current) el.scrollTop = el.scrollHeight; }, [active?.id, active?.messages.length, lastContent]);
  useEffect(() => { const el = box.current; if (!el) return; el.style.height = 'auto'; el.style.height = `${Math.min(el.scrollHeight, 200)}px`; }, [input]);

  function submit(text = input) {
    if (send(text)) { setInput(''); stick.current = true; }
  }
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } };

  return (
    <div className="flex h-full">
      <aside className="hidden w-64 shrink-0 border-r border-line bg-surface/40 xl:block"><HistoryList /></aside>
      <AnimatePresence>{drawer && (<>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 bg-black/60 xl:hidden" onClick={() => setDrawer(false)} />
        <motion.aside initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} className="fixed inset-y-0 left-0 z-50 w-72 border-r border-line bg-surface xl:hidden">
          <button onClick={() => setDrawer(false)} aria-label="Close history" className="absolute right-3 top-3 rounded-md p-1.5 text-muted"><X size={16} /></button>
          <div className="pt-8 h-full"><HistoryList onPick={() => setDrawer(false)} /></div>
        </motion.aside></>)}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-3">
            <button onClick={() => setDrawer(true)} aria-label="Conversation history" className="rounded-md p-1.5 text-muted hover:bg-raised xl:hidden"><History size={17} /></button>
            <div className="min-w-0 truncate text-sm"><span className="text-muted">Chatting with </span><span className="font-medium">{selected?.name ?? 'no repository'}</span></div>
            {selected && <StatusPill status={selected.indexingStatus} />}
          </div>
        </div>

        <div ref={scroller} onScroll={(e) => { const el = e.currentTarget; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; }} className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-3xl space-y-7 px-4 py-8">
            {!active || active.messages.length === 0 ? (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="pt-10 text-center sm:pt-20">
                <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-accent to-azure text-[rgb(var(--on-accent))] shadow-glow"><Sparkles size={24} /></div>
                <h1 className="text-2xl font-semibold tracking-tight">Ask anything about your code</h1>
                <p className="mx-auto mt-2 max-w-md text-sm text-muted">Answers are grounded in your indexed repository and cite the exact files and lines they came from.</p>
                {repos.length === 0 ? <Link to="/app/repositories?connect=1" className="btn-primary mt-7">Connect a repository</Link>
                  : !ready ? <p className="mt-7 text-sm text-warn">{selected?.name} is {selected?.indexingStatus}. The assistant works once indexing completes.</p>
                  : <div className="mx-auto mt-8 grid max-w-xl gap-2 sm:grid-cols-2">{SUGGESTIONS.map((s) => <button key={s} onClick={() => submit(s)} className="rounded-xl border border-line bg-surface/60 p-3.5 text-left text-sm text-muted transition hover:border-accent/50 hover:bg-raised hover:text-ink">{s}</button>)}</div>}
              </motion.div>
            ) : active.messages.map((m, i) => <Bubble key={m.id} m={m} last={i === active.messages.length - 1} />)}
          </div>
        </div>

        <div className="border-t border-line bg-canvas/80 px-4 pb-4 pt-3 backdrop-blur-xl">
          <div className="mx-auto max-w-3xl">
            <div className={cn('glass flex items-end gap-2 rounded-2xl p-2 transition focus-within:border-accent/60 focus-within:ring-4 focus-within:ring-accent/10', !ready && 'opacity-60')}>
              <textarea ref={box} rows={1} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={onKey} disabled={!ready} maxLength={8000}
                placeholder={ready ? 'Ask about architecture, a function, a bug…' : 'Select an indexed repository to start'} aria-label="Message"
                className="max-h-[200px] min-h-[40px] flex-1 resize-none bg-transparent px-3 py-2 text-[15px] outline-none placeholder:text-faint" />
              {busy ? <button onClick={stop} aria-label="Stop generating" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-raised text-ink hover:bg-line"><Square size={14} fill="currentColor" /></button>
                : <button onClick={() => submit()} disabled={!ready || input.trim().length < 2} aria-label="Send" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-b from-accent to-azure text-[rgb(var(--on-accent))] shadow-glow transition enabled:hover:brightness-110 disabled:opacity-40 disabled:shadow-none"><ArrowUp size={18} /></button>}
            </div>
            <p className="mt-2 text-center text-[11px] text-faint"><span className="kbd">Enter</span> to send · <span className="kbd">Shift</span>+<span className="kbd">Enter</span> for a new line · Verify answers against the cited code</p>
          </div>
        </div>
      </div>
    </div>
  );
}
