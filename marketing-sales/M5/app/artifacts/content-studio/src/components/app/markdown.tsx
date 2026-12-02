import { Fragment, type ReactNode } from 'react';

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*/g;
  let last = 0; let m: RegExpExecArray | null; let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) out.push(<a key={i++} href={m[2]} onClick={(e) => e.preventDefault()}>{m[1]}</a>);
    else out.push(<strong key={i++}>{m[3]}</strong>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Minimal markdown renderer for ## / ### headings, paragraphs, lists, links and bold. */
export function Markdown({ source }: { source: string }) {
  const blocks = source.split(/\n{2,}/);
  return (
    <div className="md-preview text-[13px] text-foreground/90">
      {blocks.map((b, bi) => {
        const lines = b.split('\n').filter((l) => l.trim() !== '');
        return (
          <Fragment key={bi}>
            {(() => {
              const nodes: ReactNode[] = [];
              let list: string[] = [];
              let para: string[] = [];
              const flush = () => {
                if (para.length) { nodes.push(<p key={`p${nodes.length}`}>{inline(para.join(' '))}</p>); para = []; }
                if (list.length) { nodes.push(<ul key={`u${nodes.length}`}>{list.map((li, k) => <li key={k}>{inline(li)}</li>)}</ul>); list = []; }
              };
              for (const l of lines) {
                if (l.startsWith('### ')) { flush(); nodes.push(<h3 key={`h${nodes.length}`}>{l.slice(4)}</h3>); }
                else if (l.startsWith('## ')) { flush(); nodes.push(<h2 key={`h${nodes.length}`}>{l.slice(3)}</h2>); }
                else if (/^[-*] /.test(l)) { if (para.length) flush(); list.push(l.slice(2)); }
                else { if (list.length) flush(); para.push(l); }
              }
              flush();
              return nodes;
            })()}
          </Fragment>
        );
      })}
    </div>
  );
}
