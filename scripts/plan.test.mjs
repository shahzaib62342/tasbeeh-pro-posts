import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { planQueue, caption, slotKey, DAY } from './plan.mjs';
const read = p => JSON.parse(fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const library = read('library.json'), { slots, hashtags } = read('config.json'), queue = read('queue.json');
const now = Date.parse('2026-12-31T04:00:00Z'); // 09:00 in Pakistan
const go = o => planQueue({ library, queue: [], used: {}, slots, now, styles: 5, ...o });

test('every library entry is complete and points at its own source', () => {
  assert.equal(new Set(library.map(p => p.id)).size, library.length);
  for (const p of library) {
    assert.ok(p.arabic && p.urdu && p.source && p.group, p.id);
    const ref = p.id.slice(2);
    assert.equal(p.link, p.kind === 'quran' ? `https://quran.com/${ref.replace('-', '/')}` : `https://sunnah.com/bukhari:${ref}`);
  }
});
test('no ayah and no hadith appears in two posts', () => {
  const seen = new Set();
  for (const p of library) {
    if (p.kind === 'hadith') { assert.ok(!seen.has(p.arabic), p.id); seen.add(p.arabic); continue; }
    const [s, a, b = a] = p.id.slice(2).split('-').map(Number);
    for (let n = a; n <= b; n++) { assert.ok(!seen.has(`${s}:${n}`), p.id); seen.add(`${s}:${n}`); }
  }
});
test('every text is used exactly once, three a day with no gap, then planning stops', () => {
  const { added, used } = go();
  assert.equal(added.length, library.length);
  assert.equal(new Set(added.map(q => q.id)).size, library.length);
  assert.deepEqual(added.slice(0, 3).map(slotKey), ['2026-12-31 13:00', '2026-12-31 19:00', '2027-01-01 08:00']);
  added.forEach((q, i) => { if (i) assert.ok(Date.parse(`${q.date}T${q.time}Z`) - Date.parse(`${added[i - 1].date}T${added[i - 1].time}Z`) <= 13 * 36e5); });
  assert.equal(go({ queue: added, used }).added.length, 0);
  assert.equal(go({ queue: added, used, now: now + 900 * DAY }).added.length, 0);
});
test('surahs run in order', () => {
  const ids = l => l.map(q => q.id).filter(id => id.startsWith('s-'));
  assert.deepEqual(ids(go().added), ids(library));
});
test('the prepared queue has no repeats', () => {
  assert.equal(new Set(queue.map(q => q.id)).size, queue.length);
  assert.equal(new Set(queue.map(q => q.message)).size, queue.length);
  assert.equal(new Set(queue.map(slotKey)).size, queue.length);
});
test('caption holds only the source text, reference, fixed heading and hashtags', () => {
  const p = library.find(x => x.kind === 'hadith');
  assert.deepEqual(caption(p, hashtags).split('\n\n').slice(1), [p.urdu, `📖 ${p.source}`, `Source: ${p.link}`, hashtags.join(' ')]);
});
