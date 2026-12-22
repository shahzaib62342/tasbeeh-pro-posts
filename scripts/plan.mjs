// Decides which post goes out when. Pure functions, so they can be tested without a browser.
export const DAY = 864e5;
const pkt = t => new Date(t + 5 * 36e5).toISOString(); // Pakistan is UTC+5 all year
export const slotKey = q => `${q.date} ${q.time}`;

// Fills every empty slot. A text is used once and never again: when all are used, planning simply stops.
// Each slot takes turns between its groups (surah = whole surahs in order, ayah, hadith); an empty group is replaced by another.
export function planQueue({ library, queue, used, slots, now, styles }) {
  const gone = new Set(Object.keys(used)), nowKey = pkt(now).slice(0, 16).replace('T', ' ');
  const oldest = pkt(now - 3 * DAY).slice(0, 10);
  const kept = queue.filter(q => q.date >= oldest), taken = new Set(kept.map(slotKey)), added = [];
  const left = { surah: [], ayah: [], hadith: [] };
  library.forEach((post, i) => { if (!gone.has(post.id)) left[post.group].push({ post, style: i % styles }); });
  const today = Math.floor((now + 5 * 36e5) / DAY);
  for (let d = 0; Object.values(left).some(l => l.length); d++) {
    const date = pkt(now + d * DAY).slice(0, 10);
    for (const { time, groups } of slots) {
      if (taken.has(`${date} ${time}`) || `${date} ${time}` <= nowKey) continue;
      const turn = groups[(today + d) % groups.length], from = [turn, 'surah', 'ayah', 'hadith'].find(g => left[g].length);
      if (!from) break;
      const { post, style } = left[from].shift();
      gone.add(post.id);
      added.push({ date, time, id: post.id, image: `images/${post.id}-${style}.jpg`, style });
    }
  }
  return { added, kept, used: Object.fromEntries([...gone].map(id => [id, 1])) };
}

export function caption(p, hashtags) {
  const lead = p.kind === 'quran' ? 'ارشادِ باری تعالیٰ' : 'رسول اللہ ﷺ نے فرمایا';
  return [`${lead}:`, p.urdu, `📖 ${p.source}`, p.credit, `Source: ${p.link}`, hashtags.join(' ')].filter(Boolean).join('\n\n');
}
