// Articles from the CMS must render as proper headings, paragraphs and lists, and the seed must hold the old CMS's content.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { article } from '../src/lib/article.ts';
import { applyReplacements, replacements, settings } from '../src/lib/settings.ts';

const seed = JSON.parse(readFileSync(new URL('../seed/seed.json', import.meta.url), 'utf8'));
const block = (text, more = {}) => ({ _type: 'block', style: 'normal', markDefs: [], children: [{ _type: 'span', text, marks: [] }], ...more });
const html = (nodes) => article(nodes).map((p) => p.html ?? '[node]').join('');

test('headings, paragraphs, quotes and nested lists', () => {
  assert.equal(html([
    block('Main', { style: 'h2' }), block('Sub', { style: 'h4' }), block(''), block('A\nB'), block('Q', { style: 'blockquote' }),
    block('one', { listItem: 'bullet', level: 1 }), block('deep', { listItem: 'number', level: 2 }), block('two', { listItem: 'bullet', level: 1 }), block('first', { listItem: 'number', level: 1 }),
    { _type: 'image' },
  ]), '<h2>Main</h2><h3>Sub</h3><p>A<br>B</p><blockquote><p>Q</p></blockquote><ul><li>one<ol><li>deep</li></ol></li><li>two</li></ul><ol><li>first</li></ol>[node]');
});

test('text is escaped and unsafe links are dropped', () => {
  const link = (href) => html([{ _type: 'block', markDefs: [{ _key: 'a', _type: 'link', href }], children: [{ text: '<x>', marks: ['a', 'strong'] }] }]);
  assert.equal(link('/fees/'), '<p><a href="/fees/"><strong>&lt;x&gt;</strong></a></p>');
  assert.equal(link('javascript:alert(1)'), '<p><strong>&lt;x&gt;</strong></p>');
});

test('the seed holds every post, review, question and card', () => {
  const count = Object.fromEntries(Object.entries(seed.content).map(([k, v]) => [k, v.length]));
  assert.deepEqual(count, { posts: 26, openings: 0, reviews: 3, faqs: 8, cards: 3, contact: 1 });
  assert.equal(seed.content.posts.filter((p) => p.status === 'draft').length, 2);
});

test('articles have no stray ** marks, empty lines or headings, repeated title or broken email links', () => {
  for (const { slug, data } of seed.content.posts) {
    const words = (b) => (b.children ?? []).map((c) => c.text).join('').trim();
    assert.ok(data.content.every((b) => words(b)), `${slug}: empty block`);
    assert.ok(!data.content.some((b) => words(b).includes('**')), `${slug}: **`);
    assert.notEqual(words(data.content[0]), data.title, `${slug}: title repeated`);
    for (const { href } of data.content.flatMap((b) => b.markDefs ?? [])) assert.match(href, /^(https?:\/\/|mailto:|tel:|\/|#)/, slug);
  }
});

test('a changed phone number is swapped everywhere, including its tel: link', () => {
  const phone = settings.find((s) => s.key === 'phone').builtIn;
  const pairs = replacements({ phone: '+91 90000 00000' });
  assert.equal(applyReplacements(`<a href="tel:+${phone.replace(/\D/g, '')}">${phone}</a>`, pairs), '<a href="tel:+919000000000">+91 90000 00000</a>');
  assert.deepEqual(replacements(Object.fromEntries(settings.map((s) => [s.key, s.builtIn]))), []);
});
