import { cn } from '@/lib/utils';

const MAP: Record<string, { label: string; tone: string; pulse?: boolean }> = {
  ready: { label: 'Indexed', tone: 'text-ok bg-ok/10 border-ok/25' },
  completed: { label: 'Completed', tone: 'text-ok bg-ok/10 border-ok/25' },
  indexing: { label: 'Indexing', tone: 'text-azure bg-azure/10 border-azure/25', pulse: true },
  running: { label: 'Running', tone: 'text-azure bg-azure/10 border-azure/25', pulse: true },
  queued: { label: 'Queued', tone: 'text-warn bg-warn/10 border-warn/25', pulse: true },
  pending: { label: 'Pending', tone: 'text-warn bg-warn/10 border-warn/25', pulse: true },
  failed: { label: 'Failed', tone: 'text-danger bg-danger/10 border-danger/25' },
  cancelled: { label: 'Cancelled', tone: 'text-muted bg-raised border-line' },
};

export function StatusPill({ status, className }: { status: string; className?: string }) {
  const s = MAP[status] ?? { label: status, tone: 'text-muted bg-raised border-line' };
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium', s.tone, className)}>
      <span className={cn('h-1.5 w-1.5 rounded-full bg-current', s.pulse && 'animate-pulse')} />
      {s.label}
    </span>
  );
}
