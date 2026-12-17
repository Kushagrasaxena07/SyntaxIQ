import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  GoogleAuthProvider, createUserWithEmailAndPassword, onIdTokenChanged, sendEmailVerification, sendPasswordResetEmail,
  signInWithEmailAndPassword, signInWithPopup, signOut, updateProfile, type User,
} from 'firebase/auth';
import { auth, firebaseConfigured } from '@/lib/firebase';

export interface SessionUser {
  uid: string; name: string; email: string; photoURL: string | null; emailVerified: boolean;
  providers: string[]; createdAt: string | null; lastSignIn: string | null;
}

interface AuthValue {
  user: SessionUser | null;
  loading: boolean;
  configured: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<{ verificationSent: boolean }>;
  loginWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  updateName: (name: string) => Promise<void>;
  refreshUser: () => Promise<boolean>;
  logout: () => Promise<void>;
}

const Ctx = createContext<AuthValue | null>(null);

const MESSAGES: Record<string, string> = {
  'auth/email-already-in-use': 'An account with this email already exists.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/weak-password': 'Choose a stronger password (at least 10 characters).',
  'auth/invalid-credential': 'Email or password is incorrect.',
  'auth/user-not-found': 'Email or password is incorrect.',
  'auth/wrong-password': 'Email or password is incorrect.',
  'auth/user-disabled': 'This account has been disabled.',
  'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
  'auth/network-request-failed': 'Could not reach Firebase. Check your connection.',
  'auth/popup-blocked': 'The sign-in popup was blocked. Allow popups for this site and retry.',
  'auth/account-exists-with-different-credential': 'This email is registered with a different sign-in method.',
  'auth/requires-recent-login': 'Please sign in again to do that.',
};
const friendly = (e: unknown) => {
  const code = (e as { code?: string })?.code;
  return new Error((code && MESSAGES[code]) || (e as Error)?.message || 'Authentication failed.');
};
const toUser = (u: User): SessionUser => ({
  uid: u.uid, name: u.displayName || u.email?.split('@')[0] || 'Developer', email: u.email ?? '', photoURL: u.photoURL,
  emailVerified: u.emailVerified, providers: u.providerData.map((p) => p.providerId),
  createdAt: u.metadata.creationTime ?? null, lastSignIn: u.metadata.lastSignInTime ?? null,
});
function need() {
  if (!auth) throw new Error('Firebase is not configured. Add the VITE_FIREBASE_* values to .env and restart Vite.');
  return auth;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(Boolean(auth));

  useEffect(() => {
    if (!auth) return;
    return onIdTokenChanged(auth, (u) => { setUser(u ? toUser(u) : null); setLoading(false); });
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    try { await signInWithEmailAndPassword(need(), email.trim(), password); } catch (e) { throw friendly(e); }
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    try {
      const cred = await createUserWithEmailAndPassword(need(), email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim() });
      let verificationSent = false;
      try { await sendEmailVerification(cred.user); verificationSent = true; } catch { /* non-fatal */ }
      await cred.user.getIdToken(true);
      setUser(toUser(cred.user));
      return { verificationSent };
    } catch (e) { throw friendly(e); }
  }, []);

  const loginWithGoogle = useCallback(async () => {
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(need(), provider);
    } catch (e) {
      if ((e as { code?: string }).code === 'auth/popup-closed-by-user' || (e as { code?: string }).code === 'auth/cancelled-popup-request') return;
      throw friendly(e);
    }
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    try { await sendPasswordResetEmail(need(), email.trim()); } catch (e) { throw friendly(e); }
  }, []);

  const resendVerification = useCallback(async () => {
    const a = need();
    if (!a.currentUser) throw new Error('Sign in first.');
    try { await sendEmailVerification(a.currentUser); } catch (e) { throw friendly(e); }
  }, []);

  const updateName = useCallback(async (name: string) => {
    const a = need();
    if (!a.currentUser) throw new Error('Sign in first.');
    try { await updateProfile(a.currentUser, { displayName: name.trim() }); setUser(toUser(a.currentUser)); } catch (e) { throw friendly(e); }
  }, []);

  /** Reloads the Firebase user and forces a fresh ID token so a newly verified email is accepted by the API. */
  const refreshUser = useCallback(async () => {
    const u = auth?.currentUser;
    if (!u) return false;
    await u.reload();
    await u.getIdToken(true);
    setUser(toUser(u));
    return u.emailVerified;
  }, []);

  const logout = useCallback(async () => { if (auth) await signOut(auth); setUser(null); }, []);

  const value = useMemo(() => ({ user, loading, configured: firebaseConfigured, login, register, loginWithGoogle, resetPassword, resendVerification, updateName, refreshUser, logout }),
    [user, loading, login, register, loginWithGoogle, resetPassword, resendVerification, updateName, refreshUser, logout]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useAuth() { const v = useContext(Ctx); if (!v) throw new Error('useAuth outside AuthProvider'); return v; }
