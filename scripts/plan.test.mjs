import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { planQueue, caption, slotKey, DAY } from './plan.mjs';
const read = p => JSON.parse(fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const library = read('library.json'), { slots, hashtags } = read('config.json');
const now = Date.parse('2026-12-31T04:00:00Z'); // 09:00 in Pakistan
const go = o => planQueue({ library, queue: [], used: {}, slots, daysAhead: 14, now, styles: 5, ...o });

test('every library entry is complete and points at its own source', () => {
  assert.equal(new Set(library.map(p => p.id)).size, library.length);
  for (const p of library) {
    assert.ok(p.arabic && p.urdu && p.source, p.id);
    const ref = p.id.slice(2);
    assert.equal(p.link, p.kind === 'quran' ? `https://quran.com/${ref.replace('-', '/')}` : `https://sunnah.com/bukhari:${ref}`);
  }
});
test('three a day, past slots skipped, across new year', () => {
  const { added } = go();
  assert.equal(added.length, 2 + 14 * 3);
  assert.deepEqual(added.slice(0, 3).map(slotKey), ['2026-12-31 13:00', '2026-12-31 19:00', '2027-01-01 08:00']);
  assert.equal(new Set(added.map(slotKey)).size, added.length);
});
test('running again adds nothing', () => {
  const a = go(), b = go({ queue: a.added, used: a.used });
  assert.equal(b.added.length, 0); assert.equal(b.kept.length, a.added.length);
});
test('nothing repeats until its whole kind has been used, then the design changes', () => {
  let queue = [], used = {}; const seen = [];
  for (let d = 0; d < 100; d++) { const r = go({ queue, used, now: now + d * DAY }); queue = [...r.kept, ...r.added]; used = r.used; seen.push(...r.added); }
  for (const kind of ['quran', 'hadith']) {
    const size = library.filter(p => p.kind === kind).length, ids = seen.filter(q => q.id[0] === kind[0]);
    assert.equal(new Set(ids.slice(0, size).map(q => q.id)).size, size);
    assert.equal(ids[size].id, ids[0].id); assert.notEqual(ids[size].image, ids[0].image);
  }
});
test('caption holds only the source text, reference, fixed heading and hashtags', () => {
  const p = library.find(x => x.kind === 'hadith');
  assert.deepEqual(caption(p, hashtags).split('\n\n').slice(1), [p.urdu, `📖 ${p.source}`, `Source: ${p.link}`, hashtags.join(' ')]);
});
