// 從 works.json 產生示範頁。用法：node docs/examples/build.mjs（改了 works.json 或新增作品之後執行）
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), read = (f) => JSON.parse(fs.readFileSync(path.join(here, f), 'utf8'));
const styles = Object.fromEntries(read('../../aesthetic-director/data/styles.json').styles.map((s) => [s.id, s.zh]));
const all = read('works.json'), W = all.filter((w) => fs.existsSync(path.join(here, w.slug, 'index.html'))), by = Object.fromEntries(W.map((w) => [w.slug, w]));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
// 視力表：字越下面越小，跟真的一樣
const ROWS = [['0.1', 'umbrella kids-dentist'], ['0.2', 'bookshop guesthouse labor-lawyer'], ['0.4', 'douhua climbing-gym florist cinema'], ['0.6', 'scooter-garage nail-studio pomelo-farm piano-tuner night-run'], ['0.8', 'vinyl-night indie-game bakery-board architect tide-tour'], ['1.0', 'vet-clinic data-rescue night-market community-kitchen cron-tool']];
const CATS = [['shop', '開店的'], ['out', '帶人出門的'], ['pro', '靠專業吃飯的'], ['screen', '店裡自己用的畫面'], ['digital', '做軟體的']];
const FIRST = by['climbing-gym'] ? 'climbing-gym' : W[0].slug, one = by[FIRST];
const chart = ROWS.map(([n, s], i) => `<li class="r${i + 1}"><span class="n" aria-hidden="true">${n}</span>${s.split(' ').filter((x) => by[x]).map((x) => `<a href="${x}/" data-k="${x}"${x === FIRST ? ' class="on"' : ''}>${by[x].word}</a>`).join('')}</li>`).join('\n        ');
const size = (f) => { const b = fs.readFileSync(path.join(here, 'img', f)); const i = b.indexOf('VP8 '); return i > 0 ? [b.readUInt16LE(i + 14) & 0x3fff, b.readUInt16LE(i + 16) & 0x3fff] : [1120, 700]; };
const item = (w) => { const [a, b] = size(w.slug + '.webp'), [c, d] = size(w.slug + '-m.webp'), tall = b > a;
  return `<li class="work${tall ? ' tall' : ''}" id="${w.slug}">
      <a class="shot" href="${w.slug}/"><picture><source media="(max-width: 640px)" srcset="img/${w.slug}-m.webp" width="${c}" height="${d}"><img src="img/${w.slug}.webp" width="${a}" height="${b}" loading="lazy" alt="${esc(w.name)}的第一個畫面"></picture></a>
      <div class="cap"><p class="kind">${w.kind}${w.test ? '<i>盲測題目</i>' : ''}</p><h3><a href="${w.slug}/">${esc(w.name)}</a></h3>
        <p class="ask"><b>他說</b>「${esc(w.ask)}」</p><p class="made"><b>做出來</b>${esc(w.made)}</p>
        <details><summary>完整需求${w.style ? `，風格是${styles[w.style]}` : ''}</summary><p>${esc(w.full)}</p></details></div>
    </li>`; };
const groups = CATS.map(([id, t]) => [t, W.filter((w) => w.cat === id)]).filter(([, l]) => l.length).map(([t, l]) => `<section class="group"><h2>${t}<span>${l.length} 件</span></h2>
    <ul class="works">
    ${l.map(item).join('\n    ')}
    </ul></section>`).join('\n  ');
const tested = W.filter((w) => w.test).length, url = 'https://and910805.github.io/haoyanguang/examples/';
const html = fs.readFileSync(path.join(here, 'template.html'), 'utf8').replace(/\{\{(\w+)\}\}/g, (m, k) => ({ chart, groups, n: W.length, tested, fresh: W.length - tested, url, first: FIRST, fname: esc(one.name), fkind: one.kind, fmade: esc(one.made),
  data: JSON.stringify(Object.fromEntries(W.map((w) => [w.slug, { n: w.name, k: w.kind, m: w.made, x: w.x ?? 50 }]))).replace(/</g, '\\u003c') })[k] ?? m);
// 字型區塊由 fonts.py 產生，重建時沿用；文字有改就再跑一次 python fonts.py .
const out = path.join(here, 'index.html'), old = fs.existsSync(out) ? fs.readFileSync(out, 'utf8').match(/<!-- 字型來源 [\s\S]*?<!-- 字型結束 -->\r?\n/)?.[0] : '';
fs.writeFileSync(out, old ? html.replace(/<link rel="preconnect"[^>]*gstatic[^>]*>\r?\n<link[^>]*fonts\.googleapis[^>]*>\r?\n/, () => old) : html);
console.log(W.length, '件', all.filter((w) => !by[w.slug]).map((w) => w.slug).join(' ') && '還沒有：' + all.filter((w) => !by[w.slug]).map((w) => w.slug).join(' '), W.filter((w) => !w.made).map((w) => '缺說明 ' + w.slug).join(' '));
