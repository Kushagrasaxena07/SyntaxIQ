import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { GuestOnly, RequireAuth } from '@/components/layout/RequireAuth';
import { Spinner } from '@/components/ui/primitives';
import Landing from '@/pages/Landing';
import { Login, Signup } from '@/pages/Auth';
import NotFound from '@/pages/NotFound';

const Dashboard = lazy(() => import('@/pages/Dashboard'));
const Repositories = lazy(() => import('@/pages/Repositories'));
const RepositoryDetail = lazy(() => import('@/pages/RepositoryDetail'));
const Assistant = lazy(() => import('@/pages/Assistant'));
const CodeSearch = lazy(() => import('@/pages/CodeSearch'));
const Intelligence = lazy(() => import('@/pages/Intelligence'));
const SettingsPage = lazy(() => import('@/pages/Settings'));

const Fallback = <div className="grid h-full min-h-[50vh] place-items-center text-muted"><Spinner size={22} /></div>;

export default function App() {
  return (
    <Suspense fallback={Fallback}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route element={<GuestOnly />}>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
        </Route>
        <Route element={<RequireAuth />}>
          <Route path="/app" element={<AppShell />}>
            <Route index element={<Dashboard />} />
            <Route path="repositories" element={<Repositories />} />
            <Route path="repositories/:id" element={<RepositoryDetail />} />
            <Route path="assistant" element={<Assistant />} />
            <Route path="search" element={<CodeSearch />} />
            <Route path="intelligence" element={<Intelligence />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
