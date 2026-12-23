#!/usr/bin/env node
// 更新 data/components.json（元件索引）與 data/meta.json（星數、授權、健康狀態）。抓不到的保留舊資料。
// 用法：node refresh.mjs。需要 GITHUB_TOKEN 或已登入的 gh：未登入時 GitHub 每小時只給 60 次查詢，不夠用。
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const read = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')); } catch { return d; } };
const L = read('libraries.json').libraries, S = read('skills.json').skills;
const old = read('components.json', { items: {} }), meta = read('meta.json', { repos: {}, registries: {} });
let token = process.env.GITHUB_TOKEN; if (!token) try { token = execFileSync('gh', ['auth', 'token'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch {}
const get = async (u, h = {}) => { const r = await fetch(u, { headers: h, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r; };
const gh = async p => (await get(`https://api.github.com/${p}`, { accept: 'application/vnd.github+json', ...(token ? { authorization: `Bearer ${token}` } : {}) })).json();
if (!token) console.log('沒有 GitHub 登入資訊，每小時只能查 60 次，多數倉庫會查不到。先執行 gh auth login，或設定 GITHUB_TOKEN。');
async function pool(items, n, f) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) await f(items[i++]); })); }
const warn = []; let ok = 0;

let dir = []; try { dir = await (await get('https://ui.shadcn.com/r/registries.json')).json(); } catch (e) { warn.push(`shadcn 名錄：${e.message}`); }
const byName = Object.fromEntries(dir.map(r => [r.name, r]));
let aceDesc = {}; try { aceDesc = Object.fromEntries([...(await (await get('https://ui.aceternity.com/llms.txt')).text()).matchAll(/\]\(https:\/\/ui\.aceternity\.com\/components\/([\w-]+)\): (.+)$/gm)].map(m => [m[1], m[2]])); } catch (e) { warn.push(`aceternity 說明：${e.message}`); }

const SKIP = /^(registry:)?(example|lib|hook|font|style|base|file|internal)$/;
const clean = d => (d || '').replace(/\s+/g, ' ').trim();
function shape(lib, items) {
  const seen = new Map();
  for (const x of items) {
    if (!x?.name || SKIP.test(x.type || '') || /(^|-)(demo|example)s?(-|\d|$)/i.test(x.name)) continue;
    if (lib.id === 'animate-ui' && x.name.startsWith('icons-')) continue; // 數百個圖示會淹沒搜尋結果
    let name = x.name, key = name;
    if (lib.id === 'react-bits' || lib.id === 'vue-bits') { const m = name.match(/^(.*?)-(JS|TS)-(CSS|TW)$/); if (m) { if (m[2] + m[3] !== 'TSTW') continue; key = m[1]; } }
    if (lib.id === 'canvas-ui') { const m = name.match(/^(.*?)-(react|vue|svelte|solid|preact|vanilla|ts|js)$/); if (m) { if (m[2] !== 'react') continue; key = m[1]; } }
    let d = clean(x.description); if (lib.id === 'aceternity' && !d) d = aceDesc[name] || '';
    if (/^an? (ui )?component\.?$/i.test(d)) d = ''; const title = clean(x.title);
    if (title && title.toLowerCase().replace(/[^a-z0-9]/g, '') !== key.toLowerCase().replace(/[^a-z0-9]/g, '') && !d.toLowerCase().includes(title.toLowerCase())) d = d ? `${title}: ${d}` : title;
    if (!seen.has(key)) seen.set(key, [name, d.length > 150 ? d.slice(0, 147).replace(/\s\S*$/, '') + '…' : d]);
  }
  return [...seen.values()];
}
const items = {};
const jobs = [pool(L.filter(l => l.registry), 10, async l => {
  const r = byName[l.registry]; if (r) meta.registries[l.registry] = { status: r.health?.status, score: r.health?.score }; else if (dir.length) { warn.push(`${l.registry} 已不在 shadcn 名錄`); delete meta.registries[l.registry]; }
  if (l.index === false) return;
  const urls = r ? [r.url.replace('{name}', 'registry'), r.url.replace(/[^/]*\{name\}.*$/, 'index.json'), new URL(r.homepage).origin + '/registry.json'] : [];
  for (const u of urls) try { const j = await (await get(u)).json(), a = Array.isArray(j) ? j : j.items; const s = Array.isArray(a) ? shape(l, a) : []; if (s.length) { items[l.id] = s; return; } } catch {}
  if (old.items[l.id]) items[l.id] = old.items[l.id]; warn.push(`${l.registry} 元件清單抓取失敗${old.items[l.id] ? '，沿用舊資料' : ''}`);
})];
const repos = [...new Set([...S, ...L].map(x => x.repo).filter(Boolean))];
jobs.push(pool(repos, 10, async r => { try { const m = await gh(`repos/${r}`); ok++; meta.repos[r] = { stars: m.stargazers_count, pushed: m.pushed_at.slice(0, 10), license: m.license ? (m.license.spdx_id === 'NOASSERTION' ? '自訂授權' : m.license.spdx_id) : null, ...(m.archived ? { archived: true } : {}) }; if (m.archived) warn.push(`${r} 已封存`); if (m.full_name.toLowerCase() !== r.toLowerCase()) warn.push(`${r} 已改名為 ${m.full_name}`); } catch (e) { warn.push(`${r}：${e.message}`); } }));
// 確認每個 skill 名稱在倉庫裡真的存在（避免給出裝不起來的指令），順便讀內文判定撰寫語言
const TR = '這個為來時們說對會學開關點應還進過後從樣實現經頁體設計環節標題顏觀風覺讓無與將據處麼義務動畫網寫區塊圖間選擇顯層級數檔該產業變規範', SI = '这个为来时们说对会学开关点应还进过后从样实现经页体设计环节标题颜观风觉让无与将据处么义务动画网写区块图间选择显层级数档该产业变规范';
const onlyT = new Set([...TR].filter(c => !SI.includes(c))), onlyS = new Set([...SI].filter(c => !TR.includes(c)));
function langOf(text) {
  const b = text.replace(/```[\s\S]*?```/g, ''), count = re => (b.match(re) || []).length, han = count(/[\u4e00-\u9fff]/g), kana = count(/[\u3040-\u30ff]/g);
  const words = count(/[A-Za-z]+/g);
  if (kana > 40 && kana > han * .2) return 'ja'; if (count(/[\uac00-\ud7af]/g) > words * .35) return 'ko'; if (han < 60 || han < words * .35) return count(/\b(the|and|to|of|is|for|with|use|a|in)\b/gi) > words * .04 ? 'en' : 'other';
  let t = 0, s = 0; for (const c of b) { if (onlyT.has(c)) t++; if (onlyS.has(c)) s++; } return t > s ? 'zh-Hant' : 'zh-Hans';
}
meta.skills ??= {}; const need = {}; for (const s of S) if (s.skill) (need[s.repo] ??= []).push(s);
jobs.push(pool(Object.keys(need), 10, async r => { try {
  const t = await gh(`repos/${r}/git/trees/HEAD?recursive=1`), files = t.tree.filter(f => /(^|\/)SKILL\.md$/i.test(f.path)).sort((a, b) => a.path.length - b.path.length);
  await Promise.all(need[r].map(async s => {
    const at = s.install?.match(/\/tree\/[^/]+\/(\S+)/)?.[1], dir = f => f.path.split('/').at(-2); // 指定了資料夾就只認那一份（同名的原文與譯本並存時）
    const likely = at ? files.filter(f => f.path === `${at}/SKILL.md`) : [...files.filter(f => dir(f) === s.skill), ...files.filter(f => dir(f) !== s.skill)].slice(0, 25); let ok = false;
    for (const f of likely) { const x = await (await get(`https://raw.githubusercontent.com/${r}/HEAD/${f.path.split('/').map(encodeURIComponent).join('/')}`)).text(); if (x.match(/^name:\s*["']?(.+?)["']?\s*$/m)?.[1] === s.skill) { ok = true; meta.skills[s.id] = { lang: langOf(x), kb: Math.max(1, Math.round(f.size / 1024)) }; break; } }
    if (!ok) warn.push(`${r} 找不到名為 ${s.skill} 的 skill${at ? `（${at}）` : ''}`);
  })); } catch (e) { warn.push(`${r} 檢查 skill 名稱失敗：${e.message}`); } }));
await Promise.all(jobs);
for (const l of L) if (l.items) items[l.id] = l.items; // 沒有 registry 的套件，用人工整理的清單
for (const id of Object.keys(meta.skills)) if (!S.some(s => s.id === id)) delete meta.skills[id];

const enough = ok >= repos.length / 2; if (enough) meta.updated = new Date().toISOString().slice(0, 10); // 大多查不到時保留舊日期，免得過期的星數看起來是新的
fs.writeFileSync(path.join(DATA, 'meta.json'), JSON.stringify(meta, null, 1) + '\n');
fs.writeFileSync(path.join(DATA, 'components.json'), `{"updated":"${meta.updated}","items":{\n${L.filter(l => items[l.id]).map(l => `${JSON.stringify(l.id)}:[\n${items[l.id].map(i => JSON.stringify(i)).join(',\n')}]`).join(',\n')}\n}}\n`);
console.log(`元件：${Object.values(items).reduce((a, b) => a + b.length, 0)} 個，來自 ${Object.keys(items).length} 個庫；倉庫：${repos.length} 個；讀過內文的 skill：${Object.keys(meta.skills).length} 個，其中繁體中文 ${Object.values(meta.skills).filter(s => s.lang === 'zh-Hant').length} 個`);
if (!enough) { console.log(`GitHub 只查到 ${ok}/${repos.length} 個倉庫，星數與授權沿用 ${meta.updated} 的資料，日期沒有更新。`); process.exitCode = 1; }
console.log(warn.length ? `需要留意：\n  ${warn.join('\n  ')}` : '沒有異常');
