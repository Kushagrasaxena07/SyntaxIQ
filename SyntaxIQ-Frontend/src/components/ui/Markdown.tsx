import { memo, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { CodeBlock } from './CodeBlock';

function textOf(node: ReactNode): string {
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(textOf).join('');
  return '';
}

export const Markdown = memo(function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-sx">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          pre: ({ children: c }) => <>{c}</>,
          code: ({ className, children: c }) => {
            const match = /language-([\w+#-]+)/.exec(className ?? '');
            const text = textOf(c);
            if (!match && !text.includes('\n')) return <code>{c}</code>;
            return <CodeBlock code={text} language={match?.[1]} lineNumbers={false} className="my-4" />;
          },
          a: ({ href, children: c }) => <a href={href} target="_blank" rel="noreferrer noopener">{c}</a>,
          table: ({ children: c }) => <div className="overflow-x-auto"><table>{c}</table></div>,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
});
