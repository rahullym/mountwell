// Builds seed/seed.json for EmDash from old-cms-content.json, the old CMS's content as it was on 23 December 2026.
// Run with `npm run cms:seed`. Fails if any article would come out differently from what the old CMS showed.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { Marked, type Token, type Tokens } from 'marked';
import { photoAlt } from '../../src/data/site.ts';
import { article, type PortableNode } from '../../src/lib/article.ts';
import { patterns, settings } from '../../src/lib/settings.ts';

const LIVE = 'https://mountbell.com';
type Row = Record<string, any>;
const old: Record<string, Row[]> = JSON.parse(readFileSync(new URL('./old-cms-content.json', import.meta.url), 'utf8'));
const reader = new Marked({ breaks: true });

// --- Articles: markdown to the CMS's own format ----------------------------------------------------------------------
let n = 0;
const key = (letter: string) => `${letter}${++n}`;
type Span = { _type: 'span'; _key: string; text: string; marks: string[] };
type Def = { _type: 'link'; _key: string; href: string };
const decode = (s: string) => s.replace(/&(#39|quot|lt|gt|amp);/g, (_, c) => ({ '#39': "'", quot: '"', lt: '<', gt: '>', amp: '&' })[c as 'amp']);

function inline(tokens: Token[], defs: Def[], marks: string[] = []): Span[] {
  return tokens.flatMap((token): Span[] => {
    const span = (text: string) => (text ? [{ _type: 'span' as const, _key: key('s'), text, marks }] : []);
    if (token.type === 'br') return span('\n');
    if (token.type === 'strong') return inline(token.tokens ?? [], defs, [...marks, 'strong']);
    if (token.type === 'em') return inline(token.tokens ?? [], defs, [...marks, 'em']);
    if (token.type === 'link') {
      const def: Def = { _type: 'link', _key: key('l'), href: token.href };
      defs.push(def);
      return inline(token.tokens ?? [], defs, [...marks, def._key]);
    }
    if ('tokens' in token && token.tokens) return inline(token.tokens, defs, marks);
    if (token.type !== 'text' && token.type !== 'escape') throw new Error(`Unexpected ${token.type}: ${token.raw}`);
    // Asterisks no rule in `slips` covers were visible to readers; the words stay.
    if (token.text.includes('**')) notes.push(`stray ** left out: ${token.text.slice(0, 90)}`);
    return span(decode(token.text).replace(/\n/g, ' ').replaceAll('**', ''));
  });
}
function block(tokens: Token[], more: Partial<PortableNode> = {}): PortableNode {
  const markDefs: Def[] = [];
  const children = inline(tokens, markDefs);
  return { _type: 'block', _key: key('b'), style: 'normal', markDefs, children, ...more } as PortableNode;
}
const notes: string[] = [];
function listBlocks(list: Tokens.List, level = 1): PortableNode[] {
  if (list.ordered && Number(list.start) > 1) notes.push(`a numbered list starts at ${list.start}`);
  // An empty bullet showed as a dot with nothing beside it.
  return list.items.filter((item) => item.text.trim()).flatMap((item) => [
    block(item.tokens.filter((t) => t.type !== 'list' && t.type !== 'space'), { listItem: list.ordered ? 'number' : 'bullet', level }),
    ...item.tokens.filter((t): t is Tokens.List => t.type === 'list').flatMap((l) => listBlocks(l, level + 1)),
  ]);
}
const convert = (markdown: string) => reader.lexer(markdown).flatMap((token): PortableNode[] => {
  switch (token.type) {
    case 'space': return [];
    case 'heading': return !token.text.trim() ? [] : [block(token.tokens ?? [], { style: token.depth < 3 ? 'h2' : 'h3' })];
    case 'list': return listBlocks(token as Tokens.List);
    case 'paragraph': return [block(token.tokens ?? [])];
    default: throw new Error(`Unexpected ${token.type}: ${token.raw.slice(0, 80)}`);
  }
});
/** HTML reduced to what a reader sees: heading 1 and 2 share one style, and lists look the same with or without <p>. */
const plain = (html: string) => decode(html.replace(/<(\/?)h1>/g, '<$1h2>').replace(/<li>([\s\S]*?)<\/li>/g, (m) => m.replace(/<\/?p>/g, '')).replace(/<br\s*\/?>/g, '<br>').replace(/\s*(<\/?(?:p|h2|h3|ul|ol|li|br)(?: [^>]*)?>)\s*/g, '$1').replace(/<(h2|h3|p|li)><\/\1>/g, '').replace(/\s+/g, ' ')).trim();

// --- Content types ---------------------------------------------------------------------------------------------------
const position = { slug: 'position', label: 'Order: lower numbers come first', type: 'integer' };
const page = '^(/|https://).*$';
const pageOrEmpty = '^((/|https://).*)?$';
const collections = [
  {
    slug: 'posts', label: 'Blog posts', labelSingular: 'Blog post', description: 'Guides and news. The three newest appear in "Latest updates" on the home page.', urlPattern: '/blog/{slug}/', supports: ['drafts', 'revisions', 'preview', 'search', 'scheduling'],
    fields: [
      { slug: 'title', label: 'Title', type: 'string', required: true, searchable: true },
      { slug: 'summary', label: 'Summary: one or two sentences, shown on cards and in Google results', type: 'text', required: true, searchable: true },
      { slug: 'photo', label: 'Cover photo (landscape works best; leave empty for our Kerala photo)', type: 'image' },
      { slug: 'content', label: 'Article (use Heading 2 for main sections and Heading 3 inside them)', type: 'portableText', searchable: true },
      { slug: 'tag', label: 'Tag: a short label such as Germany, Nursing or Guide', type: 'string', required: true },
      { slug: 'date', label: 'Date shown on the post. A future date keeps it hidden until then', type: 'datetime', required: true },
    ],
  },
  {
    slug: 'openings', label: 'Job openings', labelSingular: 'Job opening', description: 'Current vacancies. Nursing jobs also appear on the Nursing careers page, the rest on Overseas jobs. Unpublish a job when it is filled.', urlPattern: '/overseas-jobs/openings/', supports: ['drafts'],
    fields: [
      { slug: 'title', label: 'Job title, like: Registered Nurse, ICU', type: 'string', required: true, searchable: true },
      { slug: 'category', label: 'Category', type: 'select', required: true, validation: { options: ['Nursing', 'Healthcare and allied health', 'Skilled trades and technical', 'Drivers, delivery and general', 'IT and teaching', 'Other'] } },
      { slug: 'country', label: 'Country', type: 'string', required: true },
      { slug: 'location', label: 'City or region (optional)', type: 'string' },
      { slug: 'salary', label: 'Salary (only if the employer has confirmed it)', type: 'string' },
      { slug: 'summary', label: 'About the job', type: 'text', required: true },
      { slug: 'requirements', label: 'Requirements, one per line', type: 'text' },
    ],
  },
  {
    slug: 'reviews', label: 'Reviews', labelSingular: 'Review', description: 'Client reviews. The first three appear on the home page; all of them on Success stories and the city pages.', urlPattern: '/success-stories/', supports: ['drafts'],
    fields: [
      { slug: 'title', label: 'Client name', type: 'string', required: true },
      { slug: 'role', label: 'Line under the name, like: Nurse, now in Malta', type: 'string' },
      { slug: 'review', label: 'Review, in the client’s own words and with their permission', type: 'text', required: true },
      position,
    ],
  },
  {
    slug: 'faqs', label: 'FAQs', labelSingular: 'Question', description: 'Questions in the FAQ section of the home page.', urlPattern: '/', supports: ['drafts'],
    fields: [
      { slug: 'title', label: 'Question', type: 'string', required: true },
      { slug: 'answer', label: 'Answer', type: 'text', required: true },
      { slug: 'link_text', label: 'Link text (optional), like: How our fees work', type: 'string' },
      { slug: 'link', label: 'Link address (optional), a page on this site like /fees/', type: 'string', validation: { pattern: pageOrEmpty } },
      position,
    ],
  },
  {
    slug: 'cards', label: 'Home updates', labelSingular: 'Card', description: '"Latest updates" cards on the home page. The newest blog posts take the first places; these fill the rest, up to three cards in total.', urlPattern: '/', supports: ['drafts'],
    fields: [
      { slug: 'title', label: 'Title', type: 'string', required: true },
      { slug: 'summary', label: 'Summary: one short sentence', type: 'text', required: true },
      { slug: 'link', label: 'Page the card opens, like /resources/avoid-visa-fraud/', type: 'string', required: true, validation: { pattern: page } },
      { slug: 'photo', label: 'Photo (leave empty for our Kerala photo)', type: 'image' },
      { slug: 'tag', label: 'Tag: a short label such as Germany, Nursing or Guide', type: 'string', required: true },
      position,
    ],
  },
  {
    slug: 'contact', label: 'Contact details', labelSingular: 'Contact details', description: 'Phone numbers, email and social links used across the website. Edit the one entry here; do not add more.', urlPattern: '/contact-us/', supports: ['drafts', 'revisions'],
    fields: [
      { slug: 'title', label: 'Name (only shown here in the CMS)', type: 'string', required: true },
      ...settings.map((s) => ({ slug: s.key, label: s.kind === 'whatsapp' ? `${s.label}: country code first, digits only, like 919207014777` : s.kind === 'phone' ? `${s.label}, with +91` : s.label, type: 'string', required: true, validation: { pattern: patterns[s.kind] } })),
    ],
  },
];

// --- Entries ---------------------------------------------------------------------------------------------------------
const photo = (img: string, alt: string, name: string) => {
  const upload = /^\/media\/\d+$/.test(img);
  return { $media: { url: upload ? `${LIVE}${img}-wide.webp` : `${LIVE}/img/dest/${img}-wide.webp`, alt: upload ? alt : photoAlt[img], filename: `${upload ? name : img}.webp` } };
};
const slugOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const status = (r: Row) => (r.published ? 'published' : 'draft');

// Typing slips around ** left the asterisks showing on the old site and the words not bold. The rules run in this order.
const slips: [RegExp, string][] = [
  // "**Denmark" with the closing ** on the next line
  [/^\*\*(?=\S)([^*\n]+?)[ \t]*\n\*\*(?=\s|$)/gm, '**$1**'],
  [/^\*\* +\[([^\]\n]+)\]([^*\n]+?)[ \t]*\n\*\*[ \t]*$/gm, '[**$1**]$2'],
  // the opening ** alone on the line before: "**", then "Can I get **documents attested?" or "What they deliver.** A consultant"
  [/\n\*\*\n([^*\n]+)\*\*([^*\n]+\?)$/gm, '\n\n**$1$2**'],
  [/\n\*\*\n([^*\n]+)\*\*/g, '\n\n**$1**'],
  // a question with only the closing **
  [/^([^*\n]+\?)\n\*\*$/gm, '**$1**'],
  // "2.** Learn German.** You"
  [/^(\d+\.|-)\*\* ?([^*\n]+?) ?\*\* ?/gm, '$1 **$2** '],
  // "**Choose the 189 **if"
  [/^(- )?\*\*([^*\s][^*\n]*?) \*\*(?=\S)/gm, '$1**$2** '],
  // "**- Total: ...**": the last item of the list above it
  [/^\*\*- ([^*\n]+)\*\*$/gm, '- **$1**\n'],
  [/^- A\*\*daptation course:/gm, '- **Adaptation course:'],
  // a ** on its own before a heading
  [/\n\*\*(?=\n#)/g, '\n'],
];
const mend = (markdown: string) => slips.reduce((text, [slip, fixed]) => text.replace(slip, (match, ...groups) => {
  const result = fixed.replace(/\$(\d)/g, (_, i) => groups[Number(i) - 1] ?? '');
  notes.push(`mended bold: ${JSON.stringify(match.slice(0, 90))} -> ${JSON.stringify(result.slice(0, 90))}`);
  return result;
}), markdown);

// The page shows the title as its main heading, so a copy of it at the top of the article is left out.
const words = (s: string) => s.replace(/[#*\s]/g, '').toLowerCase();
const dropTitle = (markdown: string, title: string) => markdown.replace(/^\s*#+ [^\n]*\n?/, (line) => {
  if (words(line) !== words(title)) return line;
  notes.push(`repeated title left out: ${title}`);
  return '';
});

// Email addresses linked without "mailto:" led to a missing page.
const mendLinks = (markdown: string) => markdown.replace(/\]\(([^\s()/:]+@[^\s()/:]+)\)/g, (_, email) => { notes.push(`mended email link: ${email}`); return `](mailto:${email})`; });

const posts = old.posts.map((p) => {
  p.body = dropTitle(mendLinks(mend(p.body)), p.title);
  const content = convert(p.body);
  const html = article(content).map((piece) => ('html' in piece ? piece.html : assert.fail())).join('');
  const [now, before] = [plain(html), plain((reader.parse(p.body, { async: false }) as string).replaceAll('**', ''))];
  if (now !== before) {
    const at = [...before].findIndex((c, i) => c !== now[i]);
    throw new Error(`${p.slug} would change:\n was: ${before.slice(at - 80, at + 120)}\n now: ${now.slice(at - 80, at + 120)}`);
  }
  return { id: `posts-${p.slug}`, slug: p.slug, status: status(p), data: { title: p.title, summary: p.excerpt, photo: photo(p.img, p.title, p.slug), content, tag: p.tag, date: new Date(p.published_at ?? p.updated_at).toISOString() } };
}).sort((a, b) => a.data.date.localeCompare(b.data.date)); // The newest is listed first in the CMS.
assert.equal(old.openings.length, 0, 'job openings need adding here');
const saved = Object.fromEntries(old.settings.map((s) => [s.key, s.value]));
const content = {
  posts,
  openings: [],
  reviews: old.reviews.map((r) => ({ id: `reviews-${r.id}`, slug: slugOf(r.name), status: status(r), data: { title: r.name, role: r.role, review: r.text, position: r.sort } })),
  faqs: old.faqs.map((f) => ({ id: `faqs-${f.id}`, slug: slugOf(f.q), status: status(f), data: { title: f.q, answer: f.a, link_text: f.link, link: f.href, position: f.sort } })),
  cards: old.cards.map((c) => ({ id: `cards-${c.id}`, slug: slugOf(c.title), status: status(c), data: { title: c.title, summary: c.excerpt, link: c.href, photo: photo(c.img, '', ''), tag: c.tag, position: c.sort } })),
  contact: [{ id: 'contact', slug: 'contact', status: 'published', data: { title: 'Contact details', ...Object.fromEntries(settings.map((s) => [s.key, saved[s.key] ?? s.builtIn])) } }],
};
for (const s of settings) assert.match(String((content.contact[0].data as Row)[s.key]), new RegExp(patterns[s.kind]), s.key);
writeFileSync(new URL('../../seed/seed.json', import.meta.url), JSON.stringify({
  $schema: 'https://emdashcms.com/seed.schema.json', version: '1',
  meta: { name: 'Mount Bell', description: 'Website content of mountbell.com', author: 'Mount Bell' },
  settings: { title: 'Mount Bell', tagline: 'Immigration consultants in Kerala' },
  collections, content,
}, null, 1));
console.log(`seed.json written: ${Object.entries(content).map(([k, v]) => `${k} ${v.length}`).join(', ')}. Every article checked. ${notes.length} broken bold headings, email links and list starts noted.`);
if (process.argv.includes('--notes')) console.log(notes.join('\n'));
