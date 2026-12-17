import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Spinner } from '@/components/ui/primitives';

export function RequireAuth() {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <div className="grid h-screen place-items-center text-muted"><Spinner size={22} /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  return <Outlet />;
}

/** Keeps signed-in users out of /login and /signup. */
export function GuestOnly() {
  const { user, loading } = useAuth();
  if (loading) return <div className="grid h-screen place-items-center text-muted"><Spinner size={22} /></div>;
  if (user) return <Navigate to="/app" replace />;
  return <Outlet />;
}
