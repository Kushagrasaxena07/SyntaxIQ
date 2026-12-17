import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Boxes, ChevronsUpDown, LayoutDashboard, LogOut, MailWarning, Menu, MessageSquare, Network, Search, Settings, X } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { StatusPill } from '@/components/ui/StatusPill';
import { useAuth } from '@/context/AuthContext';
import { useRepos } from '@/context/ReposContext';
import { cn } from '@/lib/utils';

const NAV = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/repositories', label: 'Repositories', icon: Boxes },
  { to: '/app/assistant', label: 'AI Assistant', icon: MessageSquare },
  { to: '/app/search', label: 'Code Search', icon: Search },
  { to: '/app/intelligence', label: 'Code Intelligence', icon: Network },
  { to: '/app/settings', label: 'Settings', icon: Settings },
];

function RepoSwitcher() {
  const { repos, selected, select } = useRepos();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open]);
  if (!selected) return <div className="rounded-lg border border-dashed border-line px-3 py-2.5 text-xs text-muted">No repository connected</div>;
  return (
    <div className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-2 rounded-lg border border-line bg-raised/50 px-3 py-2 text-left transition hover:bg-raised">
        <div className="min-w-0 flex-1">
          <div className="text-[10px] font-medium uppercase tracking-wider text-faint">Active repository</div>
          <div className="truncate text-sm font-medium">{selected.name}</div>
        </div>
        <ChevronsUpDown size={14} className="text-muted" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-72 overflow-auto rounded-xl border border-line bg-surface p-1 shadow-2xl">
            {repos.map((r) => (
              <button key={r.id} onClick={() => { select(r.id); setOpen(false); }}
                className={cn('flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-raised', r.id === selected.id && 'bg-accent/10')}>
                <span className="truncate">{r.name}</span><StatusPill status={r.indexingStatus} />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="flex h-full flex-col gap-5 p-4">
      <div className="flex items-center justify-between px-1"><Logo to="/app" /></div>
      <RepoSwitcher />
      <nav className="flex flex-1 flex-col gap-0.5" aria-label="Main">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={onNavigate}
            className={({ isActive }) => cn('group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition', isActive ? 'bg-accent/10 text-ink' : 'text-muted hover:bg-raised hover:text-ink')}>
            {({ isActive }) => (<>
              {isActive && <motion.span layoutId="nav-active" className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-gradient-to-b from-accent to-azure" />}
              <Icon size={17} className={isActive ? 'text-accent' : ''} />{label}
            </>)}
          </NavLink>
        ))}
      </nav>
      <div className="flex items-center gap-3 rounded-xl border border-line bg-raised/40 p-2.5">
        <div className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-accent to-azure text-xs font-semibold text-[rgb(var(--on-accent))]">
          {user?.photoURL ? <img src={user.photoURL} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" /> : (user?.name?.[0] ?? 'D').toUpperCase()}
        </div>
        <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium">{user?.name}</div><div className="truncate text-xs text-muted">{user?.email}</div></div>
        <button onClick={async () => { await logout(); navigate('/'); }} aria-label="Sign out" className="rounded-md p-1.5 text-muted hover:bg-raised hover:text-ink"><LogOut size={15} /></button>
      </div>
    </div>
  );
}

function VerifyBanner() {
  const { user, resendVerification, refreshUser } = useAuth();
  const { refresh } = useRepos();
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'checking' | 'still'>('idle');
  if (!user || user.emailVerified) return null;
  return (
    <div role="alert" className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-warn/30 bg-warn/10 px-4 py-2.5 text-sm text-warn lg:px-8">
      <MailWarning size={16} className="shrink-0" />
      <span className="min-w-0 flex-1">Verify <b>{user.email}</b> to use SyntaxIQ — the API rejects unverified accounts.{state === 'sent' && ' Verification email sent.'}{state === 'still' && ' Not verified yet — check your inbox.'}</span>
      <button disabled={state === 'sending'} onClick={async () => { setState('sending'); try { await resendVerification(); setState('sent'); } catch { setState('idle'); } }} className="font-medium underline underline-offset-2">Resend email</button>
      <button disabled={state === 'checking'} onClick={async () => { setState('checking'); try { const ok = await refreshUser(); setState(ok ? 'idle' : 'still'); if (ok) void refresh(); } catch { setState('still'); } }} className="rounded-md border border-warn/40 px-2.5 py-1 font-medium hover:bg-warn/10">I’ve verified</button>
    </div>
  );
}

export function AppShell() {
  const [drawer, setDrawer] = useState(false);
  const loc = useLocation();
  const { error } = useRepos();
  useEffect(() => setDrawer(false), [loc.pathname]);
  const fullBleed = loc.pathname.startsWith('/app/assistant');

  return (
    <div className="flex h-screen overflow-hidden bg-canvas">
      <aside className="hidden w-64 shrink-0 border-r border-line bg-surface/60 backdrop-blur-xl lg:block"><SidebarContent /></aside>
      <AnimatePresence>
        {drawer && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={() => setDrawer(false)} />
            <motion.aside initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ type: 'spring', damping: 30, stiffness: 320 }} className="fixed inset-y-0 left-0 z-50 w-72 border-r border-line bg-surface lg:hidden">
              <button onClick={() => setDrawer(false)} aria-label="Close menu" className="absolute right-3 top-4 rounded-md p-1.5 text-muted"><X size={18} /></button>
              <SidebarContent onNavigate={() => setDrawer(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-line bg-canvas/80 px-4 backdrop-blur-xl lg:px-8">
          <button onClick={() => setDrawer(true)} aria-label="Open menu" className="rounded-md p-2 text-muted hover:bg-raised lg:hidden"><Menu size={18} /></button>
          <div className="hidden text-sm text-muted lg:block">{NAV.find((n) => (n.end ? loc.pathname === n.to : loc.pathname.startsWith(n.to)))?.label ?? 'SyntaxIQ'}</div>
          <div className="flex items-center gap-2"><ThemeToggle /></div>
        </header>
        <VerifyBanner />
        <main className={cn('min-h-0 flex-1', fullBleed ? 'overflow-hidden' : 'overflow-y-auto')}>
          {error && !fullBleed && <div className="mx-auto max-w-6xl px-4 pt-6 lg:px-8"><div role="alert" className="rounded-lg border border-warn/30 bg-warn/10 px-4 py-2.5 text-sm text-warn">Could not load repositories: {error}</div></div>}
          <div className={cn(fullBleed ? 'h-full' : 'mx-auto max-w-6xl px-4 py-8 lg:px-8')}><Outlet /></div>
        </main>
      </div>
    </div>
  );
}
