// Pasted rich text must keep its structure, and the article must render as separate headings, paragraphs and lists.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { marked } from 'marked';
import { htmlToMarkdown } from '../src/lib/html-to-md.ts';

// Minimal DOM-shaped nodes: el('P', {style}, ...children), strings are text nodes.
const el = (nodeName, attrs, ...children) => ({
  nodeType: 1, nodeName, getAttribute: (n) => attrs?.[n] ?? null,
  childNodes: children.map((c) => (typeof c === 'string' ? { nodeType: 3, nodeName: '#text', nodeValue: c, childNodes: [] } : c)),
});

test('Word-style HTML keeps headings, paragraphs, lists, quotes and bold', () => {
  const md = htmlToMarkdown(el('BODY', null,
    el('H1', null, 'Study in Canada'),
    el('P', null, 'First ', el('STRONG', null, 'important'), ' paragraph.'),
    el('H3', null, 'Costs'),
    el('P', null, 'Second paragraph.'),
    el('UL', null, el('LI', null, 'Tuition'), el('LI', null, 'Rent', el('OL', null, el('LI', null, 'Deposit')))),
    el('BLOCKQUOTE', null, el('P', null, 'Plan early.')),
    el('P', null, '· Word bullet'),
  ));
  assert.equal(md, [
    '## Study in Canada',
    'First **important** paragraph.',
    '### Costs',
    'Second paragraph.',
    '- Tuition\n- Rent\n   1. Deposit',
    '> Plan early.',
    '- Word bullet',
  ].join('\n\n'));
});

test('Google Docs wrapper <b style="font-weight:normal"> is not bold, span weight 700 is', () => {
  const md = htmlToMarkdown(el('BODY', null,
    el('B', { style: 'font-weight:normal;' },
      el('H2', null, el('SPAN', { style: 'font-weight:400' }, 'Visa steps')),
      el('P', null, el('SPAN', { style: 'font-weight:400' }, 'Apply '), el('SPAN', { style: 'font-weight:700' }, 'now'), el('SPAN', null, '.')),
    ),
  ));
  assert.equal(md, '## Visa steps\n\nApply **now**.');
});

test('unsafe link schemes are dropped, safe ones kept', () => {
  const md = htmlToMarkdown(el('P', null, el('P', null, el('A', { href: 'javascript:alert(1)' }, 'bad'), ' ', el('A', { href: '/fees/' }, 'fees'))));
  assert.equal(md, 'bad [fees](/fees/)');
});

test('rendered article has separate h2, h3, p, ul and blockquote; single line breaks are kept', () => {
  const html = marked.parse('## Heading\n\nPara one\nstill para one\n\n### Sub\n\n- a\n- b\n\n> quote\n\n**bold** text', { async: false, breaks: true });
  for (const tag of ['<h2', '<h3', '<p>', '<ul>', '<li>', '<blockquote>', '<strong>', '<br>']) assert.ok(html.includes(tag), tag);
  assert.equal((html.match(/<p>/g) ?? []).length, 3);
});
