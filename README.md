# Tasbeeh Pro posts

Three Arabic + Urdu image posts a day for the Tasbeeh Pro Facebook page (08:00, 13:00, 19:00 Pakistan time).

- `library.json`: the only texts that can be posted. Each was compared with quran.com (Arabic and Urdu) or the sunnah.com API (Arabic, number, Sahih grade) before it was added. No text is written by AI or by hand.
- `queue.json`: every post with its date and time. n8n reads this and posts it.
- **Nothing repeats.** `used.json` lists every text already planned; each is used once. When all are used, posting stops until new texts are added.
- `config.json`: page name, hashtags, times, and which groups take turns in each slot. If times change here, change the n8n schedule too.

After adding texts: `npm ci`, `npm test`, `npm run generate`, then commit and push. The GitHub Action does the same when `library.json` changes.

Sources: Quran Uthmani text and Urdu translation by Fateh Muhammad Jalandhry (alquran.cloud); Sahih al-Bukhari (fawazahmed0/hadith-api).
Fonts: Noto Nastaliq Urdu, Amiri and Amiri Quran, under the SIL Open Font License 1.1 (https://openfontlicense.org).
