// Turns HTML pasted from Word, Google Docs or a web page into the Markdown the article box uses,
// so headings, paragraphs, lists, quotes and bold text survive the paste instead of collapsing into one block.
// Works on anything shaped like a DOM node (the browser's DOMParser output, or plain objects in tests).
export type MdNode = { nodeType: number; nodeName: string; nodeValue?: string | null; childNodes: ArrayLike<MdNode>; getAttribute?(n: string): string | null };

const SKIP = new Set(['SCRIPT', 'STYLE', 'HEAD', 'TITLE', 'META', 'LINK', 'TEMPLATE']);
const BLOCK = /^(H[1-6]|P|UL|OL|LI|BLOCKQUOTE|DIV|SECTION|ARTICLE|TABLE|TBODY|THEAD|TR|TD|TH|HR|PRE)$/;
const kids = (n: MdNode) => Array.from(n.childNodes);
const style = (n: MdNode) => n.getAttribute?.('style') ?? '';
const hasBlock = (n: MdNode): boolean => kids(n).some((k) => k.nodeType === 1 && (BLOCK.test(k.nodeName) || hasBlock(k)));

const inline = (n: MdNode): string => {
  if (n.nodeType === 3) return (n.nodeValue ?? '').replace(/\s+/g, ' ');
  if (n.nodeType !== 1 || SKIP.has(n.nodeName)) return '';
  const text = kids(n).map(inline).join('');
  const wrap = (m: string) => (text.trim() ? text.replace(/^(\s*)(.*?)(\s*)$/s, `$1${m}$2${m}$3`) : text);
  const weight = style(n).match(/font-weight:\s*(\w+)/)?.[1];
  // Google Docs marks bold as <span style="font-weight:700"> and wraps everything in <b style="font-weight:normal">.
  const bold = weight ? weight === 'bold' || Number(weight) >= 600 : n.nodeName === 'STRONG' || n.nodeName === 'B';
  const italic = /font-style:\s*italic/.test(style(n)) || n.nodeName === 'EM' || n.nodeName === 'I';
  if (n.nodeName === 'BR') return '\n';
  if (n.nodeName === 'A') {
    const href = n.getAttribute?.('href');
    return href && /^(https?:|mailto:|tel:|\/)/i.test(href) ? `[${text.trim()}](${href})` : text;
  }
  return bold ? wrap('**') : italic ? wrap('*') : text;
};

const clean = (s: string) => s.replace(/[ \t]*\n[ \t]*/g, '\n').replace(/ {2,}/g, ' ').replace(/\*\*\*\*/g, '').trim();

const list = (n: MdNode, depth: number): string => {
  let i = 0;
  return kids(n).filter((li) => li.nodeName === 'LI').map((li) => {
    const own = clean(kids(li).filter((k) => k.nodeName !== 'UL' && k.nodeName !== 'OL').map(inline).join(''));
    const nested = kids(li).filter((k) => k.nodeName === 'UL' || k.nodeName === 'OL').map((k) => '\n' + list(k, depth + 1)).join('');
    return `${'   '.repeat(depth)}${n.nodeName === 'OL' ? `${++i}.` : '-'} ${own}${nested}`;
  }).join('\n');
};

const blocks = (n: MdNode, out: string[]): void => {
  for (const c of kids(n)) {
    if (c.nodeType !== 1) { const t = clean(inline(c)); if (t) out.push(t); continue; }
    if (SKIP.has(c.nodeName)) continue;
    const name = c.nodeName;
    const t = () => clean(inline(c));
    // The page title is already the H1, so pasted H1s become main headings (H2).
    if (name === 'H1' || name === 'H2') { if (t()) out.push(`## ${t()}`); }
    else if (/^H[3-6]$/.test(name)) { if (t()) out.push(`### ${t()}`); }
    else if (name === 'UL' || name === 'OL') { const l = list(c, 0); if (l) out.push(l); }
    else if (name === 'BLOCKQUOTE') {
      const inner: string[] = [];
      blocks(c, inner);
      if (inner.length) out.push(inner.join('\n\n').split('\n').map((l) => (l ? `> ${l}` : '>')).join('\n'));
    } else if (name === 'HR') out.push('---');
    else if (name !== 'P' && hasBlock(c)) blocks(c, out);
    // Word pastes bullet lists as paragraphs that start with a bullet symbol.
    else { const s = t().replace(/^[·•▪]\s*/, '- '); if (s) out.push(s); }
  }
};

export const htmlToMarkdown = (root: MdNode): string => {
  const out: string[] = [];
  blocks(root, out);
  return out.join('\n\n').replace(/\n{3,}/g, '\n\n').trim();
};
