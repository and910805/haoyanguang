#!/usr/bin/env node
// 檢查資料檔：引用是否存在、對比是否達標、必要欄位是否齊全。編輯 data/ 之後執行。加 --fonts 會連網確認字體存在。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8'));
const { styles } = rd('styles.json'), { libraries } = rd('libraries.json'), { skills } = rd('skills.json'), { items } = rd('components.json'), meta = rd('meta.json');
const err = [], has = (o, ks, w) => ks.forEach(k => { if (o[k] === undefined || o[k] === '') err.push(`${w} 缺少 ${k}`); });
for (const [n, a] of [['風格', styles], ['元件庫', libraries], ['skill', skills]]) { const s = new Set(); for (const x of a) { if (s.has(x.id)) err.push(`${n} id 重複：${x.id}`); s.add(x.id); } }
const L = new Set(libraries.map(l => l.id)), K = new Set(skills.map(s => s.id)), T = new Set(styles.map(s => s.id)), SURF = ['website', 'app', 'mobile', 'slides', 'video', 'graphics', 'game'];
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const LAY = new Set([...fs.readFileSync(path.join(ROOT, 'scripts/board.mjs'), 'utf8').matchAll(/^  (\w+): \(\) => `/gm)].map(m => m[1])); // 樣張支援的版面
for (const s of styles) {
  has(s, ['zh', 'family', 'line', 'fits', 'avoid', 'surfaces', 'tokens', 'fonts', 'layout', 'signature', 'motion', 'traps', 'use'], `風格 ${s.id}`);
  if (!s.tokens || !s.fonts || !s.use || !s.surfaces) continue;
  has(s.fonts, ['display', 'body', 'zhDisplay', 'zhBody', 'weight'], `風格 ${s.id} 的 fonts`); if (!LAY.has(s.layout)) err.push(`風格 ${s.id} 的 layout 無效：${s.layout}，可用 ${[...LAY].join('、')}`);
  const badHex = ['text', 'muted', 'bg', 'surface', 'accent', 'onAccent'].filter(k => !/^#[0-9a-f]{6}$/i.test(s.tokens[k])); if (badHex.length) err.push(`風格 ${s.id} 的 ${badHex.join('、')} 要寫成六碼色碼，否則算不出對比`);
  else for (const [a, b] of [['text', 'bg'], ['text', 'surface'], ['muted', 'bg'], ['muted', 'surface'], ['onAccent', 'accent']]) { const c = cr(s.tokens[a], s.tokens[b]); if (c < 4.5) err.push(`風格 ${s.id}：${a} 在 ${b} 上對比只有 ${c.toFixed(2)}，需要 4.5`); }
  for (const l of s.use.libs) if (!L.has(l)) err.push(`風格 ${s.id} 引用不存在的元件庫 ${l}`);
  if (s.use.skill && !K.has(s.use.skill)) err.push(`風格 ${s.id} 引用不存在的 skill ${s.use.skill}`);
  for (const x of s.surfaces) if (!SURF.includes(x)) err.push(`風格 ${s.id} 的 surface 無效：${x}`);
}
for (const l of libraries) { has(l, ['name', 'url', 'fw', 'kind', 'weight', 'good'], `元件庫 ${l.id}`); if (l.registry && l.index !== false && !items[l.id]) err.push(`元件庫 ${l.id} 沒有元件索引，執行 refresh.mjs`); for (const s of l.styles || []) if (!T.has(s)) err.push(`元件庫 ${l.id} 引用不存在的風格 ${s}`); }
for (const s of skills) { has(s, ['repo', 'role', 'surfaces', 'when'], `skill ${s.id}`); if (!['lead', 'craft', 'review', 'reference'].includes(s.role)) err.push(`skill ${s.id} 的 role 無效`); for (const x of s.surfaces) if (!SURF.includes(x)) err.push(`skill ${s.id} 的 surface 無效：${x}`); if (s.zh_of && !K.has(s.zh_of)) err.push(`skill ${s.id} 的 zh_of 不存在：${s.zh_of}`); if (s.skill && !meta.skills?.[s.id]) err.push(`skill ${s.id} 沒有語言資料，執行 refresh.mjs`); if (s.lang && s.skill) err.push(`skill ${s.id} 的 lang 應由 refresh.mjs 判定，不要手寫`); }
// 文件裡用 `反引號` 提到、看起來像 skill id 的字，確認目錄裡真的有
const docs = ['SKILL.md', ...fs.readdirSync(path.join(ROOT, 'references')).map(f => 'references/' + f)];
for (const f of docs) for (const m of fs.readFileSync(path.join(ROOT, f), 'utf8').matchAll(/^\|.*$/gm)) for (const c of m[0].matchAll(/`([a-z][a-z0-9]*(?:-[a-z0-9]+)*)`/g)) if (!K.has(c[1])) err.push(`${f} 的表格提到目錄裡沒有的 skill：${c[1]}`);
if (process.argv.includes('--fonts')) { const F = [...new Set(styles.flatMap(s => ['display', 'body', 'zhDisplay', 'zhBody'].map(k => s.fonts[k])))]; await Promise.all(F.map(async n => { try { const r = await fetch('https://fonts.googleapis.com/css2?family=' + n.replace(/ /g, '+'), { signal: AbortSignal.timeout(15000) }); if (!r.ok) err.push(`Google Fonts 沒有 ${n}`); } catch (e) { err.push(`字體 ${n} 查詢失敗：${e.message}`); } })); }
console.log(`${styles.length} 種風格、${skills.length} 個 skill、${libraries.length} 個元件庫、${Object.values(items).reduce((a, b) => a + b.length, 0)} 個元件`);
if (err.length) { console.log(`發現 ${err.length} 個問題：\n  ${err.join('\n  ')}`); process.exit(1); } console.log('檢查通過');
