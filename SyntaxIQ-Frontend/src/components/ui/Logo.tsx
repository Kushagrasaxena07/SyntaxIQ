import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <defs>
        <linearGradient id="sx-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2dd4bf" /><stop offset="1" stopColor="#38bdf8" /></linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="#06100f" stroke="rgba(45,212,191,.45)" />
      <path d="M11 10l-5 6 5 6M21 10l5 6-5 6" fill="none" stroke="url(#sx-g)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="16" cy="16" r="2.4" fill="url(#sx-g)" />
    </svg>
  );
}

export function Logo({ to = '/', className, compact }: { to?: string; className?: string; compact?: boolean }) {
  return (
    <Link to={to} className={cn('inline-flex items-center gap-2.5 font-semibold tracking-tight', className)}>
      <LogoMark />
      {!compact && <span className="text-[15px]">Syntax<span className="gradient-text">IQ</span></span>}
    </Link>
  );
}
