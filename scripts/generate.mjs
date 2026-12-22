// Plans every unused text in library.json and draws its image. Safe to run any number of times; nothing is ever used twice.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { planQueue, caption, slotKey } from './plan.mjs';
import { render, palettes } from './render.mjs';
const at = p => fileURLToPath(new URL(`../${p}`, import.meta.url));
const read = (p, fallback) => (fs.existsSync(at(p)) ? JSON.parse(fs.readFileSync(at(p), 'utf8')) : fallback);
const save = (p, v) => fs.writeFileSync(at(p), JSON.stringify(v, null, 2) + '\n');

const cfg = read('config.json'), library = read('library.json'), byId = new Map(library.map(p => [p.id, p]));
const plan = planQueue({ library, queue: read('queue.json', []), used: read('used.json', {}), slots: cfg.slots, now: Date.now(), styles: palettes.length });
fs.mkdirSync(at('images'), { recursive: true });
const jobs = new Map();
for (const q of plan.added) if (!fs.existsSync(at(q.image))) jobs.set(q.image, { post: byId.get(q.id), style: q.style, file: at(q.image) });
const list = [...jobs.values()]; // three browsers side by side
const problems = (await Promise.all([0, 1, 2].map(k => render(list.filter((_, i) => i % 3 === k), cfg.pageName)))).flat();
if (problems.length) { console.error(problems.join('\n')); process.exit(1); } // nothing is saved, so the queue stays valid
const queue = [...plan.kept, ...plan.added.map(({ style, ...q }) => ({ ...q, message: caption(byId.get(q.id), cfg.hashtags) }))];
queue.sort((a, b) => (slotKey(a) < slotKey(b) ? -1 : 1));
save('queue.json', queue);
save('used.json', plan.used);
console.log(`${plan.added.length} posts added, ${jobs.size} images drawn. ${queue.length ? `Ready until ${slotKey(queue.at(-1))}` : 'Library is empty'}.`);
