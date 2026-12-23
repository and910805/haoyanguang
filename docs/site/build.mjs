// 從 aesthetic-director/data 產生網站用的 data.js，並更新 index.html 裡標了 data-n 的數字。
// 用法：node docs/site/build.mjs（跑過 refresh.mjs 之後再跑一次）
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), D = path.join(here, '../../aesthetic-director/data');
const read = (f) => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'));
const styles = read('styles.json').styles, skills = read('skills.json').skills, meta = read('meta.json'), libs = read('libraries.json'), comps = read('components.json');
// 紅框（減度數）放內斂的風格，其餘是黑框（加度數）
const MINUS = ['editorial', 'quiet-luxury', 'eastern-space', 'swiss', 'soft-minimal', 'data-dense', 'bento-product', 'civic-trust', 'tech-precision', 'cinematic-dark', 'terminal'];
// 風格庫的說明是寫給整個網站的，這裡只有首屏，改成看得到的樣子
const LINE = { 'quiet-luxury': '留白很多，字小，色彩壓低', 'cinematic-dark': '一束光打在主角身上，像預告片開場', industrial: '旋鈕、刻度、單一警示色，像一台機器', 'bento-product': '大小不一的圓角格子，一格放一件事', 'collage-zine': '剪下來的紙片、歪掉的字，手作的混亂', 'hand-drawn': '手寫字、歪歪的線，像朋友畫給你看', editorial: '像一本雜誌：粗線、大標題、分欄的內文' };
const LANG = { en: '英文', 'zh-Hant': '繁中', 'zh-Hans': '簡中', ja: '日文' }, ROLE = { lead: '主導', craft: '工藝', review: '檢查', reference: '參考' };
const S = styles.map((s) => ({ id: s.id, zh: s.zh, line: LINE[s.id] || s.line, minus: MINUS.includes(s.id), t: s.tokens, zd: s.fonts.zhDisplay, zb: s.fonts.zhBody, w: s.fonts.weight }))
  .sort((a, b) => b.minus - a.minus);
const K = skills.map((s) => ({ id: s.id, role: ROLE[s.role], repo: s.repo, lang: LANG[s.lang || meta.skills[s.id]?.lang] || '', stars: meta.repos[s.repo]?.stars ?? 0, when: s.when, mixed: !!s.mixed, caution: s.caution }))
  .sort((a, b) => b.stars - a.stars);
const total = Object.values(comps.items).reduce((a, x) => a + x.length, 0);
const n = { skills: K.length, zh: K.filter((k) => k.lang === '繁中').length, styles: S.length, libs: libs.libraries.length, comps: total.toLocaleString('en-US'), date: meta.updated };
fs.writeFileSync(path.join(here, 'data.js'), `// 由 build.mjs 產生，不要手改\nwindow.HYG = ${JSON.stringify({ n, styles: S, skills: K })};\n`);
const page = path.join(here, '../index.html');
if (fs.existsSync(page)) fs.writeFileSync(page, fs.readFileSync(page, 'utf8').replace(/(data-n="(\w+)"[^>]*>)[^<]*/g, (m, a, k) => k in n ? a + n[k] : m));
console.log(n, S.filter((s) => s.minus).length, '片紅框');
