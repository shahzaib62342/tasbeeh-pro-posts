# Tasbeeh Pro posts

Makes three Arabic + Urdu image posts a day for the Tasbeeh Pro Facebook page: Quran at 08:00, hadith at 13:00, Quran at 19:00 (Pakistan time).

- `library.json`: the only texts that can be posted. Each was compared with quran.com (Arabic and Urdu) or the sunnah.com API (Arabic, number, Sahih grade) before it was added. No text is written by AI or by hand.
- `.github/workflows/generate.yml`: every night, draws images and fills `queue.json` for the next 90 days, so posting carries on for months even if this stops.
- `queue.json`: what n8n reads and posts. `used.json`: how often each text was used; nothing repeats until every text of its kind has been posted.
- `config.json`: page name, hashtags, times. If times change here, change the n8n schedule too.

Run by hand: `npm ci`, `npm test`, `npm run generate`.

Sources: Quran Uthmani text and Urdu translation by Fateh Muhammad Jalandhry (alquran.cloud); Sahih al-Bukhari (fawazahmed0/hadith-api).
Fonts: Noto Nastaliq Urdu, Amiri and Amiri Quran, under the SIL Open Font License 1.1 (https://openfontlicense.org).
