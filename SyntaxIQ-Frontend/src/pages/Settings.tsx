import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { BadgeCheck, CheckCircle2, Cpu, Github, LogOut, MailWarning, Monitor, Moon, Sun, XCircle } from 'lucide-react';
import { PageHeader, Skeleton, Spinner } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { useRepos } from '@/context/ReposContext';
import { useTheme, type ThemePref } from '@/context/ThemeContext';
import * as api from '@/lib/api';
import type { ModelStatus } from '@/lib/types';
import { cn, timeAgo } from '@/lib/utils';

function Section({ title, desc, children }: { title: string; desc: string; children: ReactNode }) {
  return (
    <section className="panel grid gap-6 p-6 lg:grid-cols-3">
      <div><h2 className="text-sm font-semibold">{title}</h2><p className="mt-1 text-sm text-muted">{desc}</p></div>
      <div className="lg:col-span-2">{children}</div>
    </section>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={cn('relative h-6 w-11 shrink-0 rounded-full border transition', checked ? 'border-accent bg-accent' : 'border-line bg-raised')}>
      <span className={cn('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
    </button>
  );
}

function Profile() {
  const { user, updateName } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [err, setErr] = useState('');
  const dirty = name.trim() !== user?.name && name.trim().length > 0;
  async function save() { setState('saving'); setErr(''); try { await updateName(name); setState('saved'); window.setTimeout(() => setState('idle'), 2000); } catch (e) { setErr((e as Error).message); setState('error'); } }
  return (
    <Section title="Profile" desc="How you appear across SyntaxIQ.">
      <div className="flex items-center gap-4">
        <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-accent to-azure text-lg font-semibold text-[rgb(var(--on-accent))]">
          {user?.photoURL ? <img src={user.photoURL} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" /> : (user?.name[0] ?? 'D').toUpperCase()}
        </div>
        <div className="min-w-0"><div className="truncate font-medium">{user?.name}</div><div className="truncate text-sm text-muted">{user?.email}</div></div>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="mb-1.5 block text-sm font-medium">Display name</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /></label>
        <label className="block"><span className="mb-1.5 block text-sm font-medium">Email</span><input className="input opacity-60" value={user?.email ?? ''} readOnly disabled /></label>
      </div>
      {err && <p role="alert" className="mt-3 text-sm text-danger">{err}</p>}
      <div className="mt-5 flex items-center gap-3"><button onClick={save} disabled={!dirty || state === 'saving'} className="btn-primary">{state === 'saving' && <Spinner />}Save changes</button>{state === 'saved' && <span className="text-sm text-ok">Saved</span>}</div>
    </Section>
  );
}

function Appearance() {
  const { pref, setPref } = useTheme();
  const opts: Array<{ v: ThemePref; label: string; icon: typeof Sun }> = [{ v: 'dark', label: 'Dark', icon: Moon }, { v: 'light', label: 'Light', icon: Sun }, { v: 'system', label: 'System', icon: Monitor }];
  return (
    <Section title="Appearance" desc="Dark is the default. Choose light or follow your OS.">
      <div className="grid grid-cols-3 gap-3" role="radiogroup" aria-label="Theme">
        {opts.map(({ v, label, icon: Icon }) => (
          <button key={v} role="radio" aria-checked={pref === v} onClick={() => setPref(v)} className={cn('rounded-xl border p-3 text-left transition', pref === v ? 'border-accent bg-accent/10 ring-4 ring-accent/10' : 'border-line hover:bg-raised')}>
            <div className={cn('mb-3 h-14 overflow-hidden rounded-lg border border-line p-2', v === 'light' ? 'bg-[#f3f8f7]' : v === 'dark' ? 'bg-[#060d0e]' : 'bg-gradient-to-r from-[#060d0e] from-50% to-[#f3f8f7] to-50%')}>
              <div className={cn('h-1.5 w-1/2 rounded', v === 'light' ? 'bg-[#0f766e]' : 'bg-[#2dd4bf]')} /><div className={cn('mt-1.5 h-1.5 w-3/4 rounded', v === 'light' ? 'bg-[#d3dfdc]' : 'bg-[#1f3133]')} />
            </div>
            <div className="flex items-center gap-2 text-sm font-medium"><Icon size={14} />{label}</div>
          </button>
        ))}
      </div>
    </Section>
  );
}

function AccountSection() {
  const { user, resendVerification, logout } = useAuth();
  const navigate = useNavigate();
  const [verify, setVerify] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [apiOk, setApiOk] = useState<'checking' | 'ok' | 'fail'>('checking');
  useEffect(() => { let live = true; api.getMe().then(() => live && setApiOk('ok')).catch(() => live && setApiOk('fail')); return () => { live = false; }; }, []);
  const providers = user?.providers.map((p) => (p === 'google.com' ? 'Google' : p === 'password' ? 'Email & password' : p)).join(', ') || '–';
  return (
    <Section title="Account" desc="Sign-in details and session.">
      <dl className="divide-y divide-line text-sm">
        {[['Sign-in method', providers], ['Member since', user?.createdAt ? new Date(user.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' }) : '–'], ['Last sign-in', user?.lastSignIn ? timeAgo(user.lastSignIn) : '–']].map(([k, v]) => (
          <div key={k} className="flex justify-between py-3"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>
        ))}
        <div className="flex items-center justify-between py-3"><dt className="text-muted">Email status</dt>
          <dd>{user?.emailVerified ? <span className="inline-flex items-center gap-1.5 text-ok"><BadgeCheck size={15} />Verified</span>
            : <span className="inline-flex items-center gap-3 text-warn"><span className="inline-flex items-center gap-1.5"><MailWarning size={15} />Not verified</span>
              <button onClick={async () => { setVerify('sending'); try { await resendVerification(); setVerify('sent'); } catch { setVerify('error'); } }} disabled={verify === 'sending' || verify === 'sent'} className="text-xs text-azure hover:underline disabled:text-muted">{verify === 'sent' ? 'Email sent' : verify === 'error' ? 'Failed — retry' : 'Resend email'}</button></span>}</dd></div>
        <div className="flex items-center justify-between py-3"><dt className="text-muted">SyntaxIQ API</dt>
          <dd className="inline-flex items-center gap-1.5">{apiOk === 'checking' ? <Spinner size={14} /> : apiOk === 'ok' ? <><CheckCircle2 size={15} className="text-ok" />Authenticated</> : <><XCircle size={15} className="text-danger" />Unreachable or rejected</>}</dd></div>
      </dl>
      <button onClick={async () => { await logout(); navigate('/'); }} className="btn-ghost mt-5"><LogOut size={15} />Sign out</button>
    </Section>
  );
}

function GithubSection() {
  const { repos } = useRepos();
  const latest = [...repos].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))[0];
  return (
    <Section title="GitHub connection" desc="Repositories are fetched by the SyntaxIQ server using its GitHub API access.">
      <div className="flex items-center gap-4 rounded-xl border border-line bg-raised/30 p-4">
        <div className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-surface"><Github size={20} /></div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-sm font-medium">{repos.length > 0 ? <><span className="h-2 w-2 rounded-full bg-ok" />{repos.length} repositor{repos.length === 1 ? 'y' : 'ies'} connected</> : <><span className="h-2 w-2 rounded-full bg-faint" />No repositories connected</>}</div>
          <div className="mt-0.5 truncate text-xs text-muted">{latest ? `Latest: ${latest.name} · ${timeAgo(latest.createdAt)}` : 'Connect a repository by pasting its GitHub URL.'}</div>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted">Per-account GitHub sign-in isn’t part of the current API — repositories are connected by URL.</p>
    </Section>
  );
}

function Models() {
  const [status, setStatus] = useState<ModelStatus | null>(null);
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const [test, setTest] = useState<Awaited<ReturnType<typeof api.testModels>> | null>(null);
  const [testing, setTesting] = useState(false);
  useEffect(() => { api.getModelStatus().then(setStatus).catch((e) => setErr((e as Error).message)); }, []);

  async function save(provider: 'gemini' | 'ollama', fallback: boolean) {
    setSaving(true); setErr('');
    try { const r = await api.saveModelPreferences(provider, fallback); setStatus((s) => (s ? { ...s, preferences: r.preferences } : s)); } catch (e) { setErr((e as Error).message); } finally { setSaving(false); }
  }
  async function runTest() { setTesting(true); setErr(''); try { setTest(await api.testModels()); } catch (e) { setErr((e as Error).message); } finally { setTesting(false); } }

  return (
    <Section title="AI model" desc="Choose which provider answers your questions.">
      {!status && !err ? <Skeleton className="h-28" /> : status && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {(['gemini', 'ollama'] as const).map((p) => {
              const m = status.models[p]; const sel = status.preferences.generationProvider === p;
              return (
                <button key={p} disabled={saving || (p === 'gemini' && !status.models.gemini.configured)} onClick={() => save(p, status.preferences.fallbackEnabled)} aria-pressed={sel}
                  className={cn('rounded-xl border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-50', sel ? 'border-accent bg-accent/10 ring-4 ring-accent/10' : 'border-line hover:bg-raised')}>
                  <div className="flex items-center gap-2 text-sm font-medium"><Cpu size={15} className="text-accent" />{p === 'gemini' ? 'Gemini' : 'Ollama'}</div>
                  <div className="mt-1 truncate font-mono text-xs text-muted">{p === 'gemini' ? status.models.gemini.model ?? '—' : status.models.ollama.generationModel ?? '—'}</div>
                  <div className={cn('mt-2 text-xs', m.configured ? 'text-ok' : 'text-warn')}>{m.configured ? 'Configured' : 'Not configured on server'}</div>
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between rounded-xl border border-line p-4"><div><div className="text-sm font-medium">Fallback to the other provider</div><div className="text-xs text-muted">Retry with the secondary model if the primary fails.</div></div>
            <Toggle label="Enable fallback" checked={status.preferences.fallbackEnabled} onChange={(v) => save(status.preferences.generationProvider, v)} /></div>
          <div className="flex flex-wrap items-center gap-4"><button onClick={runTest} disabled={testing} className="btn-ghost">{testing && <Spinner />}Test connectivity</button>
            {test && (['gemini', 'ollama'] as const).map((p) => <span key={p} className="inline-flex items-center gap-1.5 text-sm">{test[p].available ? <CheckCircle2 size={15} className="text-ok" /> : <XCircle size={15} className="text-danger" />}<span className="capitalize">{p}</span></span>)}</div>
        </div>
      )}
      {err && <p role="alert" className="mt-3 text-sm text-danger">{err}</p>}
    </Section>
  );
}

export default function SettingsPage() {
  return (
    <div>
      <PageHeader title="Settings" subtitle="Manage your profile, appearance and workspace." />
      <div className="space-y-6"><Profile /><Appearance /><Models /><GithubSection /><AccountSection /></div>
    </div>
  );
}
