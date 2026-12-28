// Every candidate has a unique anchor and a photo file, and no photo file is left without a candidate.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { candidateCountries, candidateId } from '../src/data/candidates.ts';

test('candidate anchors are unique and match the photo files', () => {
  const people = candidateCountries.flatMap((c) => c.groups.flatMap((g) => g.people.map((p) => ({ ...p, id: candidateId(p, c) }))));
  assert.equal(new Set(people.map((p) => p.id)).size, people.length);
  const expected = people.filter((p) => p.photo !== false).map((p) => `${p.id}.webp`).sort();
  assert.deepEqual(readdirSync(new URL('../public/img/candidates/', import.meta.url)).sort(), expected);
});
