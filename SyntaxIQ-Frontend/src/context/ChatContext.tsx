import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as api from '@/lib/api';
import type { ChatMessage, Conversation } from '@/lib/types';
import { useAuth } from './AuthContext';
import { useRepos } from './ReposContext';

interface ChatValue {
  conversations: Conversation[];
  active: Conversation | null;
  activeId: string | null;
  loadingHistory: boolean;
  busy: boolean;
  send: (question: string) => boolean;
  retry: (messageId: string) => void;
  stop: () => void;
  newChat: () => void;
  open: (id: string) => void;
  remove: (id: string) => Promise<void>;
  rate: (message: ChatMessage, rating: 1 | -1) => Promise<void>;
}

const Ctx = createContext<ChatValue | null>(null);
const uid = () => crypto.randomUUID();
const trunc = (s: string, n = 48) => (s.length > n ? `${s.slice(0, n)}…` : s);

export function ChatProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { selected } = useRepos();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const controllers = useRef(new Map<string, AbortController>());

  useEffect(() => {
    if (!user) { setConversations([]); setActiveId(null); return; }
    let live = true;
    setLoadingHistory(true);
    api.getConversations().then((c) => { if (live) setConversations(c); }).catch(() => undefined).finally(() => { if (live) setLoadingHistory(false); });
    return () => { live = false; };
  }, [user?.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  const patch = useCallback((convId: string, msgId: string, p: Partial<ChatMessage>) => {
    setConversations((list) => list.map((c) => (c.id === convId ? { ...c, messages: c.messages.map((m) => (m.id === msgId ? { ...m, ...p } : m)) } : c)));
  }, []);

  const run = useCallback(async (a: { convId: string; msgId: string; question: string; repositoryId: string; serverId: string | null; history: Array<{ role: 'user' | 'assistant'; content: string }> }) => {
    const ctrl = new AbortController();
    controllers.current.set(a.msgId, ctrl);
    try {
      await api.streamQuestion({
        repositoryId: a.repositoryId, question: a.question, conversationId: a.serverId, history: a.history, signal: ctrl.signal,
        onEvent: (e) => {
          if (e.type === 'meta') {
            setConversations((list) => list.map((c) => (c.id === a.convId ? { ...c, serverId: e.conversationId, messages: c.messages.map((m) => (m.id === a.msgId ? { ...m, sources: e.sources, model: e.model, status: 'streaming' } : m)) } : c)));
          } else if (e.type === 'token') {
            setConversations((list) => list.map((c) => (c.id === a.convId ? { ...c, messages: c.messages.map((m) => (m.id === a.msgId ? { ...m, status: 'streaming', content: m.content + e.token } : m)) } : c)));
          } else if (e.type === 'done') {
            patch(a.convId, a.msgId, { status: 'done', content: e.answer, model: e.model, serverMessageId: e.messageId, citationAudit: e.citationAudit ?? null, error: null });
          } else if (e.type === 'error') {
            patch(a.convId, a.msgId, { status: 'error', error: e.message });
          }
        },
      });
    } catch (err) {
      const kind = (err as api.ApiError).kind;
      if (kind === 'cancelled') patch(a.convId, a.msgId, { status: 'stopped' });
      else patch(a.convId, a.msgId, { status: 'error', error: (err as Error).message });
    } finally { controllers.current.delete(a.msgId); }
  }, [patch]);

  const active = useMemo(() => conversations.find((c) => c.id === activeId) ?? null, [conversations, activeId]);
  const busy = !!active?.messages.some((m) => m.status === 'pending' || m.status === 'streaming');

  const send = useCallback((raw: string) => {
    const question = raw.trim();
    if (question.length < 2 || busy || !selected) return false;
    const now = Date.now();
    let conv = active && active.repositoryId === selected.id ? active : null;
    if (!conv) {
      conv = { id: uid(), serverId: null, title: trunc(question), repositoryId: selected.id, repositoryName: selected.name, createdAt: now, updatedAt: now, messages: [] };
      const created = conv;
      setConversations((l) => [created, ...l]);
      setActiveId(created.id);
    }
    const target = conv;
    const history = target.messages.filter((m) => m.status === 'done').slice(-8).map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));
    const userMsg: ChatMessage = { id: uid(), role: 'user', content: question, status: 'done', sources: [], createdAt: now };
    const aiMsg: ChatMessage = { id: uid(), role: 'assistant', content: '', status: 'pending', sources: [], createdAt: now };
    setConversations((l) => l.map((c) => (c.id === target.id ? { ...c, updatedAt: now, messages: [...c.messages, userMsg, aiMsg] } : c)));
    void run({ convId: target.id, msgId: aiMsg.id, question, repositoryId: target.repositoryId, serverId: target.serverId, history });
    return true;
  }, [active, busy, selected, run]);

  const retry = useCallback((messageId: string) => {
    if (!active || busy) return;
    const i = active.messages.findIndex((m) => m.id === messageId);
    const question = active.messages[i - 1]?.content;
    if (!question) return;
    const history = active.messages.slice(0, i - 1).filter((m) => m.status === 'done').slice(-8).map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));
    patch(active.id, messageId, { status: 'pending', content: '', error: null, sources: [] });
    void run({ convId: active.id, msgId: messageId, question, repositoryId: active.repositoryId, serverId: active.serverId, history });
  }, [active, busy, patch, run]);

  const stop = useCallback(() => { active?.messages.forEach((m) => controllers.current.get(m.id)?.abort()); }, [active]);
  const newChat = useCallback(() => setActiveId(null), []);
  const open = useCallback((id: string) => setActiveId(id), []);

  const remove = useCallback(async (id: string) => {
    const c = conversations.find((x) => x.id === id);
    c?.messages.forEach((m) => controllers.current.get(m.id)?.abort());
    if (c?.serverId) { try { await api.deleteConversation(c.serverId); } catch { return; } }
    setConversations((l) => l.filter((x) => x.id !== id));
    setActiveId((cur) => (cur === id ? null : cur));
  }, [conversations]);

  const rate = useCallback(async (m: ChatMessage, rating: 1 | -1) => {
    if (!m.serverMessageId || !activeId) return;
    try { await api.sendFeedback(m.serverMessageId, rating); patch(activeId, m.id, { feedback: rating }); } catch { /* leave unrated */ }
  }, [activeId, patch]);

  const value = useMemo(() => ({ conversations, active, activeId, loadingHistory, busy, send, retry, stop, newChat, open, remove, rate }),
    [conversations, active, activeId, loadingHistory, busy, send, retry, stop, newChat, open, remove, rate]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useChat() { const v = useContext(Ctx); if (!v) throw new Error('useChat outside ChatProvider'); return v; }
