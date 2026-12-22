// Draws posts as 1080x1350 images. The text is printed exactly as it is in library.json.
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';

const font = f => `data:font/woff2;base64,${fs.readFileSync(new URL(`../fonts/${f}`, import.meta.url)).toString('base64')}`;
const logo = `data:image/png;base64,${fs.readFileSync(new URL('../brand/logo.png', import.meta.url)).toString('base64')}`;
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// bg, panel, ink, accent
export const palettes = [
  ['#0d3b34', '#0a2f2a', '#fbf6e9', '#d9b566'],
  ['#f5eddc', '#fffaf0', '#23302c', '#9a6b1f'],
  ['#16264a', '#101d3b', '#f7f3e8', '#dcb870'],
  ['#4a1f2b', '#3b1721', '#fbf1e6', '#e0b47a'],
  ['#e3ece4', '#f8fbf6', '#17382f', '#2f7a5f'],
];
// Eight-pointed star lattice, drawn here so the artwork is original to the page.
const pattern = c => {
  const sq = r => `<rect x="${60 - 30}" y="${60 - 30}" width="60" height="60" transform="rotate(${r} 60 60)"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><g fill="none" stroke="${c}" stroke-width="1.6">${sq(0)}${sq(45)}<circle cx="60" cy="60" r="17"/><path d="M60 0V17.6M60 102.4V120M0 60H17.6M102.4 60H120M0 0L30 30M120 0L90 30M0 120L30 90M120 120L90 90"/></g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};
const shell = `<!doctype html><meta charset="utf-8"><style>@font-face{font-family:N;src:url(${font('nastaliq.woff2')})}
@font-face{font-family:N;font-weight:700;src:url(${font('nastaliq-700.woff2')})}
@font-face{font-family:Q;src:url(${font('amiri-quran.woff2')})}
@font-face{font-family:A;src:url(${font('amiri.woff2')})}
.logo{width:92px;height:92px;background:currentColor;-webkit-mask:url(${logo}) center/contain no-repeat;mask:url(${logo}) center/contain no-repeat}</style><body></body>`;
const html = (p, i, pageName) => {
  const [bg, panel, ink, acc] = palettes[i % palettes.length], arch = i % 2 === 0;
  return `<style>
*{box-sizing:border-box;margin:0}body{width:1080px;height:1350px;background:${bg};color:${ink};position:relative;overflow:hidden}
.pat{position:absolute;inset:0;background:${pattern(acc)};opacity:.32}
.panel{position:absolute;inset:70px 70px 130px;background:${panel};border:3px solid ${acc};border-radius:${arch ? '430px 430px 24px 24px' : '24px'};outline:1px solid ${acc};outline-offset:12px}
.in{position:absolute;inset:${arch ? '210px' : '120px'} 130px 180px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;text-align:center;direction:rtl}
.kind{font:700 34px/2.5 N;color:${acc}}
.ar{font-family:${p.kind === 'quran' ? 'Q' : 'A'};line-height:${p.kind === 'quran' ? 2.4 : 1.8}}
.rule{width:220px;height:2px;background:${acc};flex:none}
.ur{font-family:N;line-height:2.15}
.src{font:700 30px/2 N;color:${acc}}.cr{font:22px/2 N;opacity:.8}
.foot{position:absolute;bottom:10px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:16px;padding:0 26px;background:${bg};font:600 32px/1 Georgia,serif;color:${bg === '#f5eddc' || bg === '#e3ece4' ? ink : acc}}
</style><div class="pat"></div><div class="panel"></div><div class="in" id="in">
<div class="kind">${p.kind === 'quran' ? 'ارشادِ باری تعالیٰ' : 'فرمانِ رسول ﷺ'}</div>
<div class="ar" id="ar" lang="ar">${esc(p.arabic)}</div><div class="rule"></div>
<div class="ur" id="ur" lang="ur">${esc(p.urdu)}</div>
<div><div class="src">${esc(p.source)}</div>${p.credit ? `<div class="cr">${esc(p.credit)}</div>` : ''}</div></div>
<div class="foot"><div class="logo"></div>${esc(pageName)}</div>`;
};

// jobs: [{ post, style, file }]. Returns a list of problems; a post with a problem gets no image.
export async function render(jobs, pageName) {
  const problems = [];
  if (!jobs.length) return problems;
  const chrome = process.env.CHROME_PATH || (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome');
  const browser = await puppeteer.launch({ executablePath: chrome, headless: true, protocolTimeout: 30000, args: process.env.CI ? ['--no-sandbox'] : [] });
  try {
    // One tab: Chrome stalls screenshots of background tabs.
    const page = await browser.newPage();
    await page.setViewport({ width: 1080, height: 1350 });
    await page.setContent(shell, { waitUntil: 'load' });
    for (const { post, style, file } of jobs) {
      const size = await page.evaluate(async markup => {
        document.body.innerHTML = markup;
        await Promise.all(['400 40px N', '700 40px N', '40px Q', '40px A'].map(f => document.fonts.load(f, 'ا')));
        const box = document.getElementById('in'), ar = document.getElementById('ar'), ur = document.getElementById('ur');
        const used = () => [...box.children].reduce((h, e) => h + e.offsetHeight, 0) + 34 * (box.children.length - 1);
        const fits = s => { ar.style.fontSize = s + 'px'; ur.style.fontSize = s * 0.56 + 'px'; return used() <= box.clientHeight; };
        let s = 116;
        while (!fits(s) && s > 30) s--;
        return { s, fits: fits(s) };
      }, html(post, style, pageName));
      if (!size.fits || size.s < 38) { problems.push(`${post.id}: text too long (size ${size.s})`); continue; };
      await page.screenshot({ path: file, type: 'jpeg', quality: 88 });
    }
  } finally {
    await browser.close();
  }
  return problems;
}
