export type IndexingStatus = 'pending' | 'queued' | 'indexing' | 'ready' | 'failed' | 'cancelled' | string;

export interface Repository {
  id: string;
  name: string;
  description: string | null;
  githubUrl: string;
  /** Optional: returned only if the backend exposes it on GET /repositories. */
  defaultBranch?: string | null;
  indexingStatus: IndexingStatus;
  indexingError: string | null;
  indexedFiles: number | null;
  totalFiles: number | null;
  failedFiles: number | null;
  skippedFiles: number | null;
  indexingDurationMs: number | null;
  lastIndexedAt: string | null;
  createdAt: string;
  chunkCount: number;
  embeddedChunks: number;
}

export interface RepoFile {
  filePath: string;
  chunkCount: number;
  firstLine: number;
  lastLine: number;
  isStale: boolean;
}

export interface JobProgress {
  discovered?: number;
  processed?: number;
  failed?: number;
  skipped?: number;
  chunks?: number;
  percent?: number;
}

export interface IndexingJob {
  id: string;
  repositoryId?: string;
  status: 'queued' | 'running' | 'completed' | 'failed' | 'cancelled' | string;
  attempts: number;
  maxAttempts: number;
  progress: JobProgress | null;
  error: string | null;
  cancelRequested?: boolean;
  createdAt?: string;
  startedAt?: string | null;
  finishedAt?: string | null;
}

export interface SourceRef {
  filePath: string;
  startLine?: number;
  endLine?: number;
  snippet?: string;
  content?: string;
  repository?: string;
  language?: string;
  symbolName?: string;
  url?: string;
}

export interface CitationAudit {
  status: 'verified' | 'partially_verified' | 'unverified' | 'missing';
  citationCount: number;
  verifiedCount: number;
  invalidCount: number;
}

export type MessageStatus = 'pending' | 'streaming' | 'done' | 'error' | 'stopped';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  status: MessageStatus;
  sources: SourceRef[];
  model?: string | null;
  citationAudit?: CitationAudit | null;
  serverMessageId?: string;
  feedback?: 1 | -1 | null;
  error?: string | null;
  createdAt: number;
}

export interface Conversation {
  id: string;
  serverId: string | null;
  title: string;
  repositoryId: string;
  repositoryName: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}

export interface SearchResult {
  filePath: string;
  startLine: number;
  endLine: number;
  content: string;
  language: string;
  symbolName: string | null;
  symbolType: string;
  similarity: number;
  retrievalSources: string[];
  relatedFrom: string | null;
}

export interface AccountUser {
  id: string;
  uid: string;
  name: string | null;
  email: string | null;
  emailVerified?: boolean;
}

export interface ModelStatus {
  preferences: { generationProvider: 'gemini' | 'ollama'; fallbackEnabled: boolean };
  models: {
    gemini: { configured: boolean; model?: string };
    ollama: { configured: boolean; generationModel?: string; embeddingModel?: string };
  };
}

export type DocKind = 'readme' | 'module' | 'api' | 'architecture' | 'setup';

export interface IntelligenceResult {
  answer: string;
  sources: SourceRef[];
  model?: string | null;
}

export interface ArchitectureEdge { sourceFile: string; targetSpecifier: string; relationshipType: string }
export interface ArchitectureGraph {
  nodes: Array<{ id: string; label: string; kind: 'file' | 'import-target' }>;
  edges: ArchitectureEdge[];
  count: number;
}
