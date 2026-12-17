import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, FileCode2 } from 'lucide-react';
import { CodeBlock } from './CodeBlock';
import type { SourceRef } from '@/lib/types';
import { cn, extOf } from '@/lib/utils';

export function Sources({ sources }: { sources: SourceRef[] }) {
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState<number | null>(null);
  if (!sources.length) return null;
  return (
    <div className="mt-4">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="inline-flex items-center gap-2 rounded-lg border border-line bg-raised/40 px-3 py-1.5 text-xs text-muted transition hover:text-ink">
        <FileCode2 size={13} />{sources.length} source{sources.length > 1 ? 's' : ''}<ChevronDown size={13} className={cn('transition', open && 'rotate-180')} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="mt-2 space-y-2 overflow-hidden">
            {sources.map((s, i) => {
              const snippet = s.snippet || s.content;
              const lines = s.startLine ? `L${s.startLine}${s.endLine && s.endLine !== s.startLine ? `–${s.endLine}` : ''}` : '';
              return (
                <li key={`${s.filePath}-${i}`} className="rounded-lg border border-line bg-surface/60">
                  <button onClick={() => setIdx(idx === i ? null : i)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs">
                    <span className="grid h-5 w-5 place-items-center rounded bg-accent/15 font-mono text-[10px] text-accent">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate font-mono text-ink">{s.filePath}</span>
                    {lines && <span className="font-mono text-muted">{lines}</span>}
                    {s.symbolName && <span className="hidden rounded bg-raised px-1.5 py-0.5 font-mono text-muted sm:inline">{s.symbolName}</span>}
                  </button>
                  {idx === i && snippet && <div className="border-t border-line p-2"><CodeBlock code={snippet} language={s.language ?? extOf(s.filePath)} startLine={s.startLine ?? 1} filename={s.filePath} maxHeight="280px" /></div>}
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
