import { Link } from 'react-router-dom';
import { Logo } from '@/components/ui/Logo';

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <Logo className="mb-8" />
        <p className="font-mono text-sm text-accent">404</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">This path isn’t in the index</h1>
        <p className="mt-2 text-muted">The page you’re looking for doesn’t exist or has moved.</p>
        <Link to="/" className="btn-primary mt-7">Back to home</Link>
      </div>
    </div>
  );
}
