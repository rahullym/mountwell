// Guards the client's developer fix list: removed claims and dead links must not come back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { article } from '../src/lib/article.ts';
import { readdirSync, readFileSync } from 'node:fs';

const src = new URL('../src/', import.meta.url);
const files = readdirSync(src, { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => /\.(ts|astro)$/.test(f) && !/admin/.test(f));
const read = (f) => readFileSync(new URL(f, src), 'utf8');

const banned = [
  /\(HQ/, /Thrissur head office/i, /head office in Thrissur/i, /Thrissur centre/i, /one named/i, /named (adviser|specialist|consultant)s?\b/i,
  /written fee schedule/i, /standardised fee/i, /India and the UAE/, /evening slots/i, /Partner universities/i, /healthcare care/,
  /href="#"/, /\/countries\/#canada/, /\+91 9207014777/, /\+91 487 2221317/, /h2: 'Nurse Story'/,
  /\b(OET|PTE)\b[^'`]{0,40}\bcoaching\b/,
];

test('removed claims and dead links stay removed', () => {
  for (const f of files) for (const re of banned) {
    const hit = read(f).split('\n').find((l) => re.test(l) && !l.trim().startsWith('//'));
    assert.equal(hit, undefined, `${f} matches ${re}`);
  }
});

test('client reviews are not repeated on the city pages', () => {
  assert.doesNotMatch(read('data/pages/locations.ts'), /type: 'reviews'/);
  assert.match(read('data/pages/about.ts'), /type: 'reviews'/);
});

test('ChatGPT tracking is stripped from blog links without breaking other parameters', () => {
  const link = (href) => article([{ _type: 'block', style: 'normal', markDefs: [{ _key: 'a', _type: 'link', href }], children: [{ text: 'x', marks: ['a'] }] }])[0].html;
  assert.equal(link('/a/?utm_source=chatgpt.com'), '<p><a href="/a/">x</a></p>');
  assert.equal(link('/a/?utm_source=chatgpt.com&x=1'), '<p><a href="/a/?x=1">x</a></p>');
  assert.equal(link('/a/?x=1&utm_source=chatgpt.com#b'), '<p><a href="/a/?x=1#b">x</a></p>');
});
