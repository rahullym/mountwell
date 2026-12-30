// Turns an article from the CMS (Portable Text) into the HTML the .article styles expect. No runtime imports, so
// node --test and the seed builder can use this file directly.
export interface PortableNode {
  _type: string;
  style?: string;
  listItem?: 'bullet' | 'number';
  level?: number;
  children?: { _type?: string; text?: string; marks?: string[] }[];
  markDefs?: { _key: string; _type: string; href?: string }[];
}
/** `node` is anything else the editor offers (photos, tables, videos): drawn by the CMS's own component. */
export type Piece = { html: string } | { node: PortableNode };

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** Links pasted from ChatGPT carry its tracking tag; other parameters stay. */
const untag = (href: string) => href.replace(/([?&])utm_source=chatgpt\.com(&|(?=#|$))/gi, (_, lead, more) => (more ? lead : ''));
const safeLink = (href = '') => /^(https?:|mailto:|tel:|\/|#)/i.test(href.trim());

function inline(node: PortableNode): string {
  const links = new Map((node.markDefs ?? []).filter((d) => d._type === 'link' && safeLink(d.href)).map((d) => [d._key, untag(d.href!.trim())]));
  let html = '';
  let open: string | undefined;
  for (const { text = '', marks = [] } of node.children ?? []) {
    if (!text) continue;
    const link = marks.map((m) => links.get(m)).find(Boolean);
    if (link !== open) html += (open ? '</a>' : '') + (link ? `<a href="${escape(link)}">` : '');
    open = link;
    let part = escape(text).replace(/\n/g, '<br>');
    if (marks.includes('em')) part = `<em>${part}</em>`;
    if (marks.includes('strong')) part = `<strong>${part}</strong>`;
    html += part;
  }
  return html + (open ? '</a>' : '');
}

const tagOf = (n: PortableNode) => (n.listItem === 'number' ? 'ol' : 'ul');
function list(items: PortableNode[]): string {
  const level = items[0].level ?? 1;
  const tag = tagOf(items[0]);
  let html = '';
  for (let i = 0; i < items.length; ) {
    let j = i + 1;
    while (j < items.length && (items[j].level ?? 1) > level) j++;
    html += `<li>${inline(items[i])}${j > i + 1 ? groups(items.slice(i + 1, j)).map(list).join('') : ''}</li>`;
    i = j;
  }
  return `<${tag}>${html}</${tag}>`;
}
/** Splits neighbouring list items into separate lists where the kind of list changes. */
function groups(items: PortableNode[]): PortableNode[][] {
  const top = items[0].level ?? 1;
  const out: PortableNode[][] = [];
  for (const item of items) {
    const last = out.at(-1);
    if (last && ((item.level ?? 1) > top || tagOf(item) === tagOf(last[0]))) last.push(item);
    else out.push([item]);
  }
  return out;
}

export function article(content: PortableNode[]): Piece[] {
  const out: Piece[] = [];
  const add = (html: string) => { const last = out.at(-1); if (last && 'html' in last) last.html += html; else out.push({ html }); };
  for (let i = 0; i < content.length; i++) {
    const node = content[i];
    if (node._type !== 'block') { out.push({ node }); continue; }
    if (node.listItem) {
      const items = [node];
      while (content[i + 1]?.listItem) items.push(content[++i]);
      add(groups(items).map(list).join(''));
      continue;
    }
    const html = inline(node);
    if (!html.replace(/<br>/g, '').trim()) continue; // An empty line left in the editor.
    // The page title is the only top-level heading.
    const tag = /^h[12]$/.test(node.style ?? '') ? 'h2' : /^h\d$/.test(node.style ?? '') ? 'h3' : 'p';
    add(node.style === 'blockquote' ? `<blockquote><p>${html}</p></blockquote>` : `<${tag}>${html}</${tag}>`);
  }
  return out;
}
