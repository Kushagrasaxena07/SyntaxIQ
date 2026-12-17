import { auth } from './firebase';
import type {
  AccountUser, ArchitectureGraph, DocKind, IntelligenceResult, ChatMessage, Conversation, IndexingJob, ModelStatus, RepoFile, Repository, SearchResult, SourceRef, CitationAudit,
} from './types';

export const API_URL = ((import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:5000/api').replace(/\/+$/, '');

export type ApiErrorKind = 'network' | 'auth' | 'validation' | 'notfound' | 'conflict' | 'server' | 'cancelled' | 'unknown';

export class ApiError extends Error {
  kind: ApiErrorKind;
  status?: number;
  constructor(kind: ApiErrorKind, message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
  }
}

async function authHeader(): Promise<Record<string, string>> {
  const user = auth?.currentUser;
  if (!user) return {};
  return { Authorization: `Bearer ${await user.getIdToken()}` };
}

function messageFrom(data: unknown): string {
  if (!data || typeof data !== 'object') return '';
  const d = data as Record<string, unknown>;
  if (typeof d.message === 'string') return d.message;
  if (typeof d.error === 'string') return d.error;
  if (Array.isArray(d.errors)) return d.errors.map((e) => (typeof e === 'string' ? e : (e as { message?: string })?.message ?? '')).filter(Boolean).join('; ');
  return '';
}

function kindFor(status: number): ApiErrorKind {
  if (status === 401 || status === 403) return 'auth';
  if (status === 400 || status === 422) return 'validation';
  if (status === 404) return 'notfound';
  if (status === 409) return 'conflict';
  return status >= 500 ? 'server' : 'unknown';
}

async function request<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...rest,
      headers: { 'Content-Type': 'application/json', ...(await authHeader()), ...(headers as Record<string, string>) },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw new ApiError('cancelled', 'Request cancelled.');
    throw new ApiError('network', `Cannot reach the SyntaxIQ API at ${API_URL}. Check that the server is running and CORS allows this origin.`);
  }
  let data: unknown = null;
  try { data = await res.json(); } catch { /* non-JSON body */ }
  if (!res.ok || (data && (data as { success?: boolean }).success === false)) {
    throw new ApiError(kindFor(res.status), messageFrom(data) || `Request failed (HTTP ${res.status}).`, res.status);
  }
  return data as T;
}

/* ───────── Account ───────── */
export const getMe = () => request<{ user: AccountUser }>('/auth/me').then((r) => r.user);

/* ───────── Repositories ───────── */
export const listRepositories = () => request<{ repositories: Repository[] }>('/repositories').then((r) => r.repositories);

export const connectRepository = (repositoryUrl: string) =>
  request<{ message: string; repository: { id: string; name: string; githubUrl: string; indexingStatus: string; jobId: string | null } }>(
    '/repositories/connect', { method: 'POST', json: { repositoryUrl } });

export const reindexRepository = (id: string) =>
  request<{ message: string; repository: { id: string; indexingStatus: string; jobId: string } }>(`/repositories/${id}/reindex`, { method: 'POST' });

export const deleteRepository = (id: string) => request<{ success: true }>(`/repositories/${id}`, { method: 'DELETE' });

export const getRepositoryStatus = (id: string) => request<{ repository: Repository }>(`/repositories/${id}/status`).then((r) => r.repository);

export const listRepositoryFiles = (id: string) => request<{ files: RepoFile[] }>(`/repositories/${id}/files`).then((r) => r.files);

export const getRepositoryJobs = (id: string) => request<{ jobs: IndexingJob[] }>(`/repositories/${id}/jobs`).then((r) => r.jobs);

export const getJob = (jobId: string) => request<{ job: IndexingJob }>(`/indexing-jobs/${jobId}`).then((r) => r.job);
export const cancelJob = (jobId: string) => request<{ message: string }>(`/indexing-jobs/${jobId}/cancel`, { method: 'POST' });
export const retryJob = (jobId: string) => request<{ job: IndexingJob }>(`/indexing-jobs/${jobId}/retry`, { method: 'POST' });

export const getSource = (id: string, path: string) =>
  request<{ file: { path: string; content: string; branch: string; sha: string; size: number } }>(
    `/repositories/${id}/source?path=${encodeURIComponent(path)}`).then((r) => r.file);

/* ───────── Search ───────── */
export async function searchCode(repositoryId: string, query: string, limit = 10, signal?: AbortSignal): Promise<SearchResult[]> {
  const r = await request<{ results: SearchResult[] }>('/search', { method: 'POST', json: { repositoryId, query, limit }, signal });
  return (r.results ?? []).map((x) => ({
    ...x,
    language: x.language || 'text',
    symbolName: x.symbolName ?? null,
    symbolType: x.symbolType || 'module',
    retrievalSources: Array.isArray(x.retrievalSources) ? x.retrievalSources : [],
    relatedFrom: x.relatedFrom ?? null,
  }));
}

/* ───────── Conversations ───────── */
interface RawMessage { id: string; role: 'user' | 'assistant'; content: string; sources?: SourceRef[]; citationAudit?: CitationAudit | null; model?: string | null; feedback?: 1 | -1 | null; createdAt: string }
interface RawConversation { id: string; repository_id: string; repository_name: string | null; title: string; created_at: string; updated_at: string; messages: RawMessage[] }

export async function getConversations(): Promise<Conversation[]> {
  const r = await request<{ conversations: RawConversation[] }>('/conversations');
  return (r.conversations ?? []).map((c) => ({
    id: c.id, serverId: c.id, title: c.title, repositoryId: c.repository_id, repositoryName: c.repository_name || 'Repository',
    createdAt: new Date(c.created_at).getTime(), updatedAt: new Date(c.updated_at).getTime(),
    messages: (c.messages ?? []).map((m): ChatMessage => ({
      id: m.id, role: m.role, content: m.content, status: 'done', sources: m.sources ?? [], model: m.model,
      citationAudit: m.citationAudit ?? null, serverMessageId: m.role === 'assistant' ? m.id : undefined,
      feedback: m.feedback ?? null, createdAt: new Date(m.createdAt).getTime(),
    })),
  }));
}
export const deleteConversation = (id: string) => request<{ success: true }>(`/conversations/${id}`, { method: 'DELETE' });
export const sendFeedback = (messageId: string, rating: 1 | -1) => request('/feedback', { method: 'POST', json: { messageId, rating } });

/* ───────── AI models ───────── */
export const getModelStatus = () => request<ModelStatus>('/ai/models');
export const saveModelPreferences = (generationProvider: 'gemini' | 'ollama', fallbackEnabled: boolean) =>
  request<{ preferences: ModelStatus['preferences'] }>('/ai/models/preferences', { method: 'PUT', json: { generationProvider, fallbackEnabled } });
export const testModels = () =>
  request<{ gemini: { configured: boolean; available: boolean; error?: string }; ollama: { configured: boolean; available: boolean; error?: string } }>('/ai/models/test', { method: 'POST' });

/* ───────── Streaming chat (SSE over POST) ───────── */
export type StreamEvent =
  | { type: 'meta'; conversationId: string; sources: SourceRef[]; model: string | null; userMessageId?: string }
  | { type: 'token'; token: string }
  | { type: 'done'; answer: string; model: string | null; messageId?: string; citationAudit?: CitationAudit | null }
  | { type: 'error'; message: string };

export async function streamQuestion(opts: {
  repositoryId: string; question: string; conversationId?: string | null;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  signal: AbortSignal; onEvent: (e: StreamEvent) => void;
}): Promise<void> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/ai/ask/stream`, {
      method: 'POST', signal: opts.signal,
      headers: { 'Content-Type': 'application/json', ...(await authHeader()) },
      body: JSON.stringify({ repositoryId: opts.repositoryId, question: opts.question, history: opts.history, ...(opts.conversationId ? { conversationId: opts.conversationId } : {}) }),
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw new ApiError('cancelled', 'Stopped.');
    throw new ApiError('network', `Cannot reach the SyntaxIQ API at ${API_URL}.`);
  }
  if (!res.ok || !res.body) {
    let detail = '';
    try { detail = messageFrom(await res.json()); } catch { /* ignore */ }
    throw new ApiError(kindFor(res.status), detail || `The server returned HTTP ${res.status}.`, res.status);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  const dispatch = (block: string) => {
    let event = 'message'; let data = '';
    for (const line of block.split(/\r?\n/)) {
      if (line.startsWith('event:')) event = line.slice(6).trim();
      else if (line.startsWith('data:')) data += line.slice(5).trim();
    }
    if (!data) return;
    let p: Record<string, unknown>;
    try { p = JSON.parse(data); } catch { return; }
    if (event === 'meta') opts.onEvent({ type: 'meta', conversationId: String(p.conversationId), sources: (p.sources as SourceRef[]) ?? [], model: (p.model as string) ?? null, userMessageId: p.userMessageId as string | undefined });
    else if (event === 'token') opts.onEvent({ type: 'token', token: String(p.token ?? '') });
    else if (event === 'done') opts.onEvent({ type: 'done', answer: String(p.answer ?? ''), model: (p.model as string) ?? null, messageId: p.messageId as string | undefined, citationAudit: (p.citationAudit as CitationAudit) ?? null });
    else if (event === 'error') opts.onEvent({ type: 'error', message: String(p.message ?? 'The AI request failed.') });
  };
  try {
    for (;;) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value ?? new Uint8Array(), { stream: !done });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() ?? '';
      blocks.forEach(dispatch);
      if (done) break;
    }
    if (buffer.trim()) dispatch(buffer);
  } catch (err) {
    if (opts.signal.aborted || (err as Error).name === 'AbortError') throw new ApiError('cancelled', 'Stopped.');
    throw new ApiError('network', 'The connection dropped while streaming the answer.');
  } finally { reader.releaseLock(); }
}

/* ───────── Code intelligence ───────── */
export const debugError = (repositoryId: string, error: string) =>
  request<IntelligenceResult>('/ai/debug', { method: 'POST', json: { repositoryId, error } });

export const generateDocs = (repositoryId: string, kind: DocKind, topic?: string) =>
  request<IntelligenceResult & { documentation: string }>('/ai/docs', { method: 'POST', json: { repositoryId, kind, ...(topic?.trim() ? { topic: topic.trim() } : {}) } });

export const reviewPullRequest = (repositoryId: string, pullNumber: number) =>
  request<IntelligenceResult & { review: string; pullNumber: number; diffTruncated: boolean }>('/ai/review-pr', { method: 'POST', json: { repositoryId, pullNumber } });

export const getArchitecture = (repositoryId: string) => request<ArchitectureGraph>(`/repositories/${repositoryId}/architecture`);
