// Decides which post goes out when. Pure functions, so they can be tested without a browser.
export const DAY = 864e5;
const pkt = t => new Date(t + 5 * 36e5).toISOString(); // Pakistan is UTC+5 all year
export const slotKey = q => `${q.date} ${q.time}`;

// Fills every empty slot from now until `daysAhead` days from now, using the least-used post of each kind first.
export function planQueue({ library, queue, used, slots, daysAhead, now, styles }) {
  const count = { ...used }, nowKey = pkt(now).slice(0, 16).replace('T', ' ');
  const oldest = pkt(now - 3 * DAY).slice(0, 10);
  const kept = queue.filter(q => q.date >= oldest), taken = new Set(kept.map(slotKey)), added = [];
  for (let d = 0; d <= daysAhead; d++) {
    const date = pkt(now + d * DAY).slice(0, 10);
    for (const { time, kind } of slots) {
      if (taken.has(`${date} ${time}`) || `${date} ${time}` <= nowKey) continue;
      const pool = library.filter(p => p.kind === kind);
      if (!pool.length) throw new Error(`No ${kind} posts in the library`);
      const post = pool.reduce((a, b) => ((count[b.id] || 0) < (count[a.id] || 0) ? b : a));
      const n = count[post.id] || 0, style = (library.indexOf(post) + n) % styles; // a repeat gets a new design
      count[post.id] = n + 1;
      added.push({ date, time, id: post.id, image: `images/${post.id}-${style}.jpg`, style });
    }
  }
  return { added, kept, used: count };
}

export function caption(p, hashtags) {
  const lead = p.kind === 'quran' ? 'ارشادِ باری تعالیٰ' : 'رسول اللہ ﷺ نے فرمایا';
  return [`${lead}:`, p.urdu, `📖 ${p.source}`, p.credit, `Source: ${p.link}`, hashtags.join(' ')].filter(Boolean).join('\n\n');
}
