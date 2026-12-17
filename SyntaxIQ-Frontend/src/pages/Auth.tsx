import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertTriangle, ArrowLeft, Eye, EyeOff, MailCheck } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Spinner } from '@/components/ui/primitives';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useAuth } from '@/context/AuthContext';

function GoogleIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
    </svg>
  );
}

function AuthForm({ mode }: { mode: 'login' | 'signup' }) {
  const isSignup = mode === 'signup';
  const { login, register, loginWithGoogle, resetPassword, configured } = useAuth();
  const navigate = useNavigate();
  const loc = useLocation();
  const from = (loc.state as { from?: string } | null)?.from || '/app';
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState<'form' | 'google' | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(''); setNotice('');
    if (isSignup && form.password.length < 10) { setError('Use at least 10 characters for your password.'); return; }
    setBusy('form');
    try {
      if (isSignup) {
        const r = await register(form.name, form.email, form.password);
        setNotice(r.verificationSent ? 'Account created — check your inbox to verify your email.' : 'Account created.');
        navigate('/app', { replace: true });
      } else { await login(form.email, form.password); navigate(from, { replace: true }); }
    } catch (err) { setError((err as Error).message); } finally { setBusy(null); }
  }

  async function google() {
    setError(''); setBusy('google');
    try { await loginWithGoogle(); navigate(from, { replace: true }); } catch (err) { setError((err as Error).message); } finally { setBusy(null); }
  }

  async function forgot() {
    if (!form.email) { setError('Enter your email above first, then choose “Forgot password”.'); return; }
    setError('');
    try { await resetPassword(form.email); setNotice('Password reset email sent if that account exists.'); } catch (err) { setError((err as Error).message); }
  }

  return (
    <div className="relative grid min-h-screen lg:grid-cols-2">
      <div className="absolute right-4 top-4 z-10"><ThemeToggle /></div>
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <div className="flex items-center justify-between"><Logo /><Link to="/" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft size={14} />Home</Link></div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
            <h1 className="text-3xl font-semibold tracking-tight">{isSignup ? 'Create your account' : 'Welcome back'}</h1>
            <p className="mt-2 text-sm text-muted">{isSignup ? 'Index your first repository in under two minutes.' : 'Sign in to continue to your workspace.'}</p>

            {!configured && (
              <div className="mt-6 flex gap-3 rounded-lg border border-warn/30 bg-warn/10 p-3 text-sm text-warn">
                <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                <span>Firebase isn’t configured. Copy <code className="font-mono">.env.example</code> to <code className="font-mono">.env</code>, add the <code className="font-mono">VITE_FIREBASE_*</code> values and restart.</span>
              </div>
            )}

            <button type="button" onClick={google} disabled={busy !== null} className="btn-ghost mt-7 w-full">
              {busy === 'google' ? <Spinner /> : <GoogleIcon />} Continue with Google
            </button>
            <div className="my-6 flex items-center gap-3 text-xs text-faint"><span className="h-px flex-1 bg-line" />or with email<span className="h-px flex-1 bg-line" /></div>

            <form onSubmit={submit} className="space-y-4" noValidate>
              {isSignup && (
                <label className="block"><span className="mb-1.5 block text-sm font-medium">Full name</span>
                  <input className="input" autoComplete="name" required value={form.name} onChange={set('name')} placeholder="Ada Lovelace" /></label>
              )}
              <label className="block"><span className="mb-1.5 block text-sm font-medium">Email</span>
                <input className="input" type="email" autoComplete="email" required value={form.email} onChange={set('email')} placeholder="you@company.com" /></label>
              <label className="block">
                <span className="mb-1.5 flex items-center justify-between text-sm font-medium">Password
                  {!isSignup && <button type="button" onClick={forgot} className="text-xs font-normal text-azure hover:underline">Forgot password?</button>}</span>
                <div className="relative">
                  <input className="input pr-10" type={show ? 'text' : 'password'} autoComplete={isSignup ? 'new-password' : 'current-password'} required value={form.password} onChange={set('password')} placeholder={isSignup ? 'At least 10 characters' : '••••••••••'} />
                  <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink">{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
                </div>
              </label>
              {error && <div role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">{error}</div>}
              {notice && <div role="status" className="flex items-center gap-2 rounded-lg border border-ok/30 bg-ok/10 px-3 py-2 text-sm text-ok"><MailCheck size={15} />{notice}</div>}
              <button type="submit" disabled={busy !== null || !form.email || !form.password || (isSignup && !form.name)} className="btn-primary w-full">
                {busy === 'form' && <Spinner />}{isSignup ? 'Create account' : 'Sign in'}
              </button>
            </form>
            <p className="mt-6 text-center text-sm text-muted">
              {isSignup ? 'Already have an account? ' : 'New to SyntaxIQ? '}
              <Link to={isSignup ? '/login' : '/signup'} className="font-medium text-azure hover:underline">{isSignup ? 'Sign in' : 'Create an account'}</Link>
            </p>
          </motion.div>
        </div>
      </div>

      <aside className="relative hidden overflow-hidden border-l border-line bg-surface lg:block">
        <div className="absolute inset-0 grid-bg opacity-60" />
        <div className="absolute -right-24 top-1/4 h-96 w-96 rounded-full bg-accent/25 blur-[120px]" />
        <div className="absolute -left-24 bottom-10 h-80 w-80 rounded-full bg-azure/20 blur-[120px]" />
        <div className="relative flex h-full flex-col justify-center px-14">
          <div className="glass rounded-2xl p-6 shadow-card">
            <div className="mb-3 flex items-center gap-2 font-mono text-xs text-muted"><span className="h-2 w-2 rounded-full bg-ok" />auth/middleware.ts · L18–31</div>
            <pre className="overflow-x-auto font-mono text-[12.5px] leading-6"><code>
<span className="text-[var(--hl-keyword)]">export async function</span> <span className="text-[var(--hl-title)]">verifyToken</span>(req) {'{'}{'\n'}
{'  '}<span className="text-[var(--hl-keyword)]">const</span> token = <span className="text-[var(--hl-title)]">bearer</span>(req.headers);{'\n'}
{'  '}<span className="text-[var(--hl-keyword)]">const</span> decoded = <span className="text-[var(--hl-keyword)]">await</span> admin.auth(){'\n'}
{'    '}.<span className="text-[var(--hl-title)]">verifyIdToken</span>(token, <span className="text-[var(--hl-number)]">true</span>);{'\n'}
{'  '}req.user = decoded;{'\n'}
{'}'}</code></pre>
          </div>
          <blockquote className="mt-10 max-w-md">
            <p className="text-xl font-medium leading-snug tracking-tight">“Every answer links back to the exact lines it came from. I stopped grepping.”</p>
            <footer className="mt-3 text-sm text-muted">What SyntaxIQ answers look like — grounded and cited.</footer>
          </blockquote>
        </div>
      </aside>
    </div>
  );
}
export const Login = () => <AuthForm mode="login" />;
export const Signup = () => <AuthForm mode="signup" />;
