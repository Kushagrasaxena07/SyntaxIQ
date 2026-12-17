import { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { highlight, normalizeLang } from '@/lib/highlight';
import { copyText, cn } from '@/lib/utils';

interface Props {
  code: string;
  language?: string | null;
  filename?: string;
  startLine?: number;
  lineNumbers?: boolean;
  maxHeight?: string;
  className?: string;
}

export function CopyButton({ text, className, label = 'Copy' }: { text: string; className?: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => { if (await copyText(text)) { setDone(true); window.setTimeout(() => setDone(false), 1600); } }}
      className={cn('inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-muted transition hover:bg-raised hover:text-ink', className)}
      aria-label={done ? 'Copied' : label}
    >
      {done ? <Check size={13} className="text-ok" /> : <Copy size={13} />}
      <span>{done ? 'Copied' : label}</span>
    </button>
  );
}

export function CodeBlock({ code, language, filename, startLine = 1, lineNumbers = true, maxHeight, className }: Props) {
  const html = useMemo(() => highlight(code.replace(/\n$/, ''), language), [code, language]);
  const lines = html.split('\n');
  const label = filename ?? normalizeLang(language) ?? language ?? 'text';
  return (
    <div className={cn('group overflow-hidden rounded-xl border border-line bg-canvas/70 text-left', className)}>
      <div className="flex items-center justify-between border-b border-line bg-raised/50 px-3 py-1.5">
        <span className="truncate font-mono text-xs text-muted">{label}</span>
        <CopyButton text={code} />
      </div>
      <pre className="overflow-auto p-0 text-[13px] leading-[1.65]" style={maxHeight ? { maxHeight } : undefined}>
        <code className="hljs block min-w-max py-3 font-mono">
          {lines.map((line, i) => (
            <div key={i} className="flex px-3 hover:bg-accent/5">
              {lineNumbers && <span className="mr-4 w-8 shrink-0 select-none text-right text-faint">{startLine + i}</span>}
              <span className="whitespace-pre" dangerouslySetInnerHTML={{ __html: line || ' ' }} />
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
}
