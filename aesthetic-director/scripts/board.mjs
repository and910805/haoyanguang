#!/usr/bin/env node
// 產生風格樣張 HTML，讓使用者用看的選風格。零依賴。
// 用法：node board.mjs --styles swiss,organic,neo-brutalism --content content.json --out styleboard.html [--surface mobile|slides|game]
// content.json：{ "name": "...", "headline": "...", "sub": "...", "cta": "...", "items": [{"t":"...","d":"..."}] }（items 3–4 個，全用真實內容）
// --surface game 會畫成標題畫面：name 是遊戲名、headline 是一句話介紹、cta 與 items 的 t 是選單；可再加 "hud": [{ "t": "體力", "v": "3／5" }] 顯示遊玩中的資訊，art 用 16:9 的 viewBox，左側三分之一會被選單蓋住
// 可再加 "signatures": { "swiss": "這個產品專屬的記憶點" }，會取代通用說明
// 再加 "art": { "swiss": "<svg …>" 或 "swiss.svg" } 把記憶點畫進樣張；"colors": { "swiss": { "bg", "surface", "text", "muted", "accent", "onAccent", "border" } } 換成這個產品的顏色；"motions": { "swiss": "怎麼動" }
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const all = JSON.parse(fs.readFileSync(path.join(DATA, 'styles.json'), 'utf8')).styles;
const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : undefined; };
const ids = arg('styles') === 'all' ? all.map(s => s.id) : (arg('styles') || '').split(',').map(s => s.trim()).filter(Boolean);
const known = ['styles', 'content', 'out', 'surface', 'demo'], odd = process.argv.slice(2).find(a => a.startsWith('--') && !known.includes(a.slice(2))); if (odd) { console.error(`沒有 ${odd} 這個選項。可用：${known.map(k => '--' + k).join(' ')}`); process.exit(1); }
const SURF = ['website', 'app', 'mobile', 'slides', 'video', 'graphics', 'game']; if (arg('surface') && !SURF.includes(arg('surface'))) { console.error(`沒有「${arg('surface')}」這個場景。--surface 可用：${SURF.join(' ')}`); process.exit(1); }
const bad = ids.filter(i => !all.some(s => s.id === i));
if (!ids.length || bad.length) { console.error(bad.length ? `沒有這些風格：${bad.join('、')}` : '要給 --styles，例：--styles swiss,organic,terminal（或 all）'); process.exit(1); }
const demo = { name: '示範店名', headline: '一句話說清楚，你賣的是什麼', sub: '這是示範文案，請換成真實內容。', cta: '主要動作', items: [{ t: '項目一', d: '一句說明' }, { t: '項目二', d: '一句說明' }, { t: '項目三', d: '一句說明' }] };
if (!arg('content') && !process.argv.includes('--demo')) { console.error('要給 --content content.json，內容用使用者的名稱與已知事實。格式：{ "name", "headline", "sub", "cta", "items": [{ "t", "d" }] }。只是想看風格長相時加 --demo'); process.exit(1); }
if (arg('content') && !fs.existsSync(arg('content'))) { console.error(`找不到 ${arg('content')}。格式：{ "name", "headline", "sub", "cta", "items": [{ "t", "d" }] }`); process.exit(1); }
let C = demo;
if (arg('content')) {
  try { C = JSON.parse(fs.readFileSync(arg('content'), 'utf8').replace(/^\uFEFF/, '')); } catch (x) { console.error(`${arg('content')} 不是合法的 JSON：${x.message}`); process.exit(1); }
  const ok = v => ['string', 'number'].includes(typeof v) && String(v).trim(), miss = ['name', 'headline', 'sub', 'cta'].filter(k => !ok(C?.[k])).map(k => `缺少 ${k}`);
  if (!Array.isArray(C?.items) || !C.items.length) miss.push('items 要是陣列，每項寫成 { "t", "d" }'); else C.items.forEach((x, i) => { for (const k of ['t', 'd']) if (!ok(x?.[k])) miss.push(`items 第 ${i + 1} 項缺少 ${k}`); });
  if (miss.length) { console.error(`${arg('content')} 內容不完整：${miss.join('；')}`); process.exit(1); }
  C.name = String(C.name); if (C.items.length > 4) console.log(`items 有 ${C.items.length} 個，樣張只用前 4 個`);
}
const ART = {}; for (const [id, v] of Object.entries(C.art || {})) { // 直接寫 SVG，或給檔名（從 content.json 所在的資料夾找起）
  if (!ids.includes(id)) { console.log(`art 裡的 ${id} 不在這次的風格裡，略過`); continue; }
  if (/^\s*</.test(v)) ART[id] = v; else { const f = path.resolve(path.dirname(arg('content')), String(v)); if (!fs.existsSync(f)) { console.error(`art 的 ${id} 找不到檔案：${f}`); process.exit(1); } ART[id] = /\.svg$/i.test(f) ? fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '').replace(/<\?xml[\s\S]*?\?>|<!DOCTYPE[^>]*>/gi, '') : `<img alt="" src="data:image/${path.extname(f).slice(1).toLowerCase().replace('jpg', 'jpeg')};base64,${fs.readFileSync(f).toString('base64')}">`; }
}
const KEYS = ['bg', 'surface', 'text', 'muted', 'accent', 'onAccent', 'border'], lum = h => { const v = h.length === 4 ? [...h.slice(1)].map(c => c + c) : h.slice(1).match(/../g), [r, g, b] = v.map(c => { c = parseInt(c, 16) / 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
for (const [id, c] of Object.entries(C.colors || {})) { const s = all.find(s => s.id === id); if (!s) continue; const odd = Object.keys(c).filter(k => !KEYS.includes(k)); if (odd.length) { console.error(`colors 的 ${id} 有不認得的欄位：${odd.join('、')}。可用：${KEYS.join(' ')}`); process.exit(1); }
  const t = s.tokens = { ...s.tokens, ...c }; for (const [a, b, n] of [['text', 'bg', '文字與底色'], ['muted', 'bg', '次要文字與底色'], ['onAccent', 'accent', '按鈕文字與按鈕']]) if ([t[a], t[b]].every(h => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(h))) { const [p, q] = [lum(t[a]), lum(t[b])].sort((m, n) => n - m), r = (p + .05) / (q + .05); if (r < 4.5) console.log(`${id}：${n}的對比只有 ${r.toFixed(1)}:1，要 4.5:1 以上`); } }
const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const own = s => C.signatures?.[s.id] && e(C.signatures[s.id]); // 這個產品專屬的記憶點；有寫就不印通用的適合對象
const I = C.items.slice(0, 4), slides = arg('surface') === 'slides', cta = slides ? '' : `<a class="btn" href="#" onclick="return false">${e(C.cta)}</a>`, // 中文標題只在標點後換行，避免把「早上」這種詞拆成兩行
  h = `<h2 class="hd">${(String(C.headline).match(/[^，。、；：？！,;:?!]+[，。、；：？！,;:?!]*/g) || [C.headline]).map(x => `<span>${e(x)}</span>`).join('')}</h2>`, sub = `<p class="sub">${e(C.sub)}</p>`;
const list = f => I.map((x, i) => f(x, i)).join('');
const rows = list(x => `<div class="row"><b>${e(x.t)}</b><span>${e(x.d)}</span></div>`);
const layouts = {
  masthead: () => `<div class="mast"><b>${e(C.name)}</b></div>${h}<div class="cols"><p class="sub drop">${e(C.sub)}</p>${list(x => `<div><b>${e(x.t)}</b><p>${e(x.d)}</p></div>`)}</div>${cta}`,
  grid: () => `<div class="g12"><b class="side">${e(C.name)}</b><div class="main">${h}${sub}${cta}</div></div><div class="g12 foot"><span class="side"></span><div class="main tri">${list(x => `<div><b>${e(x.t)}</b><p>${e(x.d)}</p></div>`)}</div></div>`,
  calm: () => `${ART.now ? '' : '<div class="plate" aria-hidden="true"></div>'}<div class="calm"><b>${e(C.name)}</b>${h}${sub}${cta}</div>`,
  split: () => `<div class="two"><div><b class="brand">${e(C.name)}</b>${h}${sub}${cta}</div><div class="panel">${rows}</div></div>`,
  bento: () => `<div class="bento"><div class="cell big"><b class="brand">${e(C.name)}</b>${h}${cta}</div><div class="cell tint">${sub}</div>${list(x => `<div class="cell"><b>${e(x.t)}</b><p>${e(x.d)}</p></div>`)}</div>`,
  poster: () => `<b class="brand">${e(C.name)}</b>${h}<div class="two low"><div>${sub}</div><div class="end">${cta}</div></div>`,
  console: () => `<div class="con"><aside><b>${e(C.name)}</b>${list((x, i) => `<span class="${i ? '' : 'on'}">${e(x.t)}</span>`)}</aside><div class="main">${h}${sub}<div class="panel">${rows}</div>${cta}</div></div>`,
  windows: () => `<div class="win w1"><div class="bar"><i></i>${e(C.name)}</div><div class="in">${h}${sub}${cta}</div></div><div class="win w2"><div class="bar"><i></i>${e(I[0]?.t)}</div><div class="in">${rows}</div></div>`,
  stage: () => `<div class="glow" aria-hidden="true"></div><div class="stage"><b class="brand">${e(C.name)}</b>${h}${sub}${cta}</div><div class="dock">${list(x => `<span>${e(x.t)}</span>`)}</div>`,
  vertical: () => `<div class="vert" style="--n:${Math.max(6, ...String(C.headline).split(/(?<=[，。！？、；：])/).map(p => p.length))}">${h}<p class="sub">${e(C.sub)}</p><div class="vi">${list(x => `<p><b>${e(x.t)}</b>　${e(x.d)}</p>`)}</div></div><div class="seal">${e(C.name.slice(0, 4))}</div><div class="vfoot">${cta}</div>`,
  service: () => `<div class="sbar"><b>${e(C.name)}</b></div>${h}${sub}<div class="tasks">${list(x => `<a href="#" onclick="return false"><b>${e(x.t)}</b><span>${e(x.d)}</span></a>`)}</div>${cta}`,
  game: () => `${ART.now ? "" : `<div class="glow" aria-hidden="true"></div>`}${C.hud?.length ? `<div class="hud">${C.hud.slice(0, 4).map(x => `<span><b>${e(x.t)}</b>${e(x.v)}</span>`).join('')}</div>` : ''}<div class="gm"><h2 class="hd">${e(C.name)}</h2><p class="sub">${e(C.headline)}</p><div class="menu"><a href="#" class="on" onclick="return false">${e(C.cta)}</a>${list(x => `<a href="#" onclick="return false">${e(x.t)}</a>`)}</div></div>`,
  phone: () => `<b class="brand">${e(C.name)}</b>${h}${sub}<div class="panel">${rows}</div>${cta}`,
  scraps: () => `<div class="scrap s0"><b class="brand">${e(C.name)}</b>${h}</div><div class="scrap s1">${sub}${cta}</div>${list((x, i) => `<div class="scrap t${i}"><b>${e(x.t)}</b><p>${e(x.d)}</p></div>`)}`
};
const extra = {
  'liquid-glass': '.S{background:radial-gradient(60% 80% at 15% 10%,#8FC2F2,transparent),radial-gradient(50% 70% at 90% 30%,#F3C6D8,transparent),radial-gradient(70% 60% at 60% 100%,#A9E0D2,transparent),var(--bg)}.S .glow{display:none}.S .dock{background:rgba(255,255,255,.55);backdrop-filter:blur(18px) saturate(1.6);box-shadow:var(--sh),inset 0 1px 0 #fff}',
  'cinematic-dark': '.S .glow{background:radial-gradient(38% 55% at 70% 38%,rgba(235,166,78,.55),rgba(235,166,78,.10) 55%,transparent 75%)}.S .glow::after{content:"";position:absolute;right:12%;top:12%;height:64%;aspect-ratio:1;border-radius:50%;background:#080706;box-shadow:inset 6px 8px 14px -4px #F7C883,-2px -4px 40px rgba(235,166,78,.45)}',
  'y2k-chrome': '.S{background:linear-gradient(160deg,#EEF2FA,#AEB8CE 45%,#E6EAF4 60%,#98A4C0)}.S>*{position:relative;z-index:1}.S::before{content:"";position:absolute;right:6%;top:9%;width:34%;aspect-ratio:1.15;border-radius:62% 38% 46% 54%/48% 58% 42% 52%;background:conic-gradient(from 210deg at 42% 40%,#fff,#5B6784,#EEF2FB,#2D3550,#C9D3EA,#F9FBFF,#7D89A8,#fff);box-shadow:inset -14px -18px 34px rgba(20,26,50,.45),inset 12px 14px 22px #fff,0 26px 50px rgba(40,50,90,.3)}',
  'terminal': '.S .hd::before{content:"$ ";color:var(--accent)}.S .hd::after{content:"";display:inline-block;width:.5em;height:.9em;background:var(--accent);margin-left:.15em;vertical-align:-.1em}.S .hd{font-size:clamp(20px,3.6cqw,38px)}',
  'industrial': '.S .hd{font-size:clamp(24px,4.6cqw,50px)}.S aside .on::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--accent);display:inline-block;margin-right:8px}',
  'data-dense': '.S .hd{font-size:clamp(18px,2.6cqw,26px)}.S .row{padding:7px 12px;font-size:13px}',
  'retro-pixel': '.S .hd{line-height:1.45;font-size:clamp(22px,4.6cqw,48px)}',
  'neo-brutalism': '.S .btn{box-shadow:4px 4px 0 var(--bd)}.S .btn:active{transform:translate(4px,4px);box-shadow:none}',
  'organic': '.S .panel{border-radius:28px 28px 90px 28px;padding-bottom:44px}',
  'hand-drawn': '.S .panel{transform:rotate(1.2deg)}.S .btn{border-radius:22px 14px 24px 12px}',
  'claymorphism': '.S .btn{box-shadow:0 8px 16px rgba(200,90,40,.3),inset 0 -4px 6px rgba(150,50,10,.25),inset 0 4px 6px rgba(255,255,255,.5)}'
};
const fam = [...new Set(ids.flatMap(i => { const s = all.find(x => x.id === i); return ['display', 'zhDisplay'].map(k => `${s.fonts[k]}|${s.fonts.weight}`).concat(['body', 'zhBody'].map(k => `${s.fonts[k]}|400`)); }))];
// 同一字體分開載入預設與指定粗細：不支援該粗細時只有那一條失敗，不影響其他
const links = [...new Set(fam.flatMap(f => { const [n, w] = f.split('|'), q = n.replace(/ /g, '+'); return [`family=${q}`, `family=${q}:wght@${w}`]; }))].map(q => `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${q}&display=swap">`).join('\n');
const letter = i => ids.length <= 26 ? String.fromCharCode(65 + i) : i + 1;
const game = arg('surface') === 'game', phone = arg('surface') === 'mobile', scope = (css, id) => css.replaceAll('.S', `#s-${id}`);
const sec = ids.map((id, i) => {
  ART.now = ART[id]; const s = all.find(x => x.id === id), t = s.tokens, L = game ? 'game' : phone ? 'phone' : s.layout; if (game && ART.now && !/preserveAspectRatio/.test(ART.now)) ART.now = ART.now.replace(/<svg\b/, '<svg preserveAspectRatio="xMidYMid slice"');;
  return `<section><header><span class="k">${letter(i)}</span><div><h1>${s.zh}</h1><p>${s.line}</p></div></header>
<div class="S L-${L}" id="s-${id}" style="--bg:${t.bg};--sf:${t.surface};--tx:${t.text};--mu:${t.muted};--accent:${t.accent};--oa:${t.onAccent};--bd:${t.border};--surface:${t.surface};--text:${t.text};--muted:${t.muted};--on-accent:${t.onAccent};--border:${t.border};--r:${t.radius};--bw:${t.borderWidth};--sh:${t.shadow};--fd:'${s.fonts.display}','${s.fonts.zhDisplay}',sans-serif;--fb:'${s.fonts.body}','${s.fonts.zhBody}',sans-serif;--w:${s.fonts.weight}">${ART.now ? `<div class="art" aria-hidden="true">${ART.now}</div>` : ''}${layouts[L]()}</div>
<dl><div><dt>記憶點</dt><dd>${own(s) || (slides && s.signatureStatic || s.signature)}</dd></div>${slides ? '' : `<div><dt>動態</dt><dd>${C.motions?.[id] ? e(C.motions[id]) : s.motion}</dd></div>`}${own(s) ? '' : `<div><dt>適合</dt><dd>${s.fits.join('、')}</dd></div>`}<div class="sw" aria-label="配色">${[t.bg, t.surface, t.text, t.accent].map(c => `<i style="background:${c}" title="${c}"></i>`).join('')}</div></dl></section>`;
}).join('\n');
const html = `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(C.name)} 風格樣張</title>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${links}
<style>
*{box-sizing:border-box;margin:0}body{background:#fff;color:#1c1f22;font:16px/1.7 system-ui,"Microsoft JhengHei","PingFang TC",sans-serif;padding:32px clamp(16px,4vw,56px) 64px}
section{max-width:1120px;margin:0 auto 64px}section>header{display:flex;gap:14px;align-items:center;margin-bottom:12px}.k{flex:none;width:44px;height:44px;border-radius:50%;background:#1c1f22;color:#fff;display:grid;place-items:center;font-weight:700;font-size:20px}h1{font-size:20px;line-height:1.35}header p,dd{color:#50565c;font-size:15px;text-wrap:pretty}
dl{display:grid;grid-template-columns:2fr 1.4fr 1.4fr auto;gap:8px 28px;margin-top:12px;align-items:start}dt{font-weight:700;font-size:13px}.sw{display:flex}.sw i{width:28px;height:28px;border:1px solid #0002;margin-left:-1px}
.S{container-type:inline-size;position:relative;overflow:hidden;min-height:440px;padding:clamp(20px,4vw,48px);background:var(--bg);color:var(--tx);font-family:var(--fb);border:1px solid #0000001a;line-height:1.7}
.S .hd{font-family:var(--fd);font-weight:var(--w);font-size:clamp(28px,5.4cqw,58px);line-height:1.22;text-wrap:balance;line-break:strict;margin:.35em 0 .45em}.S .hd span{display:inline-block}.S .sub{max-width:34em;color:var(--mu)}.S b{font-weight:700}.S p{color:var(--mu)}.S .brand,.S .mast b{font-family:var(--fd);font-weight:var(--w)}
.btn{display:inline-block;margin-top:22px;padding:11px 22px;background:var(--accent);color:var(--oa);border:var(--bw) solid var(--bd);border-radius:min(var(--r),40px);text-decoration:none;font-weight:700}.btn:focus-visible,.tasks a:focus-visible{outline:3px solid var(--tx);outline-offset:3px}
.panel,.cell,.win{background:var(--sf);border:var(--bw) solid var(--bd);border-radius:var(--r);box-shadow:var(--sh)}.row{display:flex;justify-content:space-between;gap:16px;padding:14px 18px;border-bottom:1px solid color-mix(in srgb,var(--bd) 45%,transparent)}.row:last-child{border:0}.S .row :is(b,span),.S .cell b,.S .cols b{word-break:keep-all;overflow-wrap:anywhere}.S p{text-wrap:pretty}.row span{color:var(--mu);text-align:right}
.two{display:grid;grid-template-columns:1.1fr .9fr;gap:clamp(20px,5cqw,56px);align-items:center;min-height:340px}.two.low{min-height:0;align-items:end;margin-top:28px}.end{text-align:right}
.mast{border-bottom:3px solid var(--tx);padding-bottom:8px;font-size:22px}.cols{display:grid;grid-template-columns:1.5fr repeat(${I.length},1fr);gap:28px}.L-masthead .hd{font-size:clamp(32px,7cqw,76px);line-height:1.12}.drop::first-letter{font-family:var(--fd);font-size:3.1em;float:left;line-height:.95;padding-right:.1em;color:var(--accent)}
.g12{display:grid;grid-template-columns:1fr 4fr;gap:24px}.L-grid .hd{font-size:clamp(34px,8cqw,88px);line-height:1.08;margin-top:0}.tri{display:grid;grid-template-columns:repeat(${I.length},1fr);gap:20px;border-top:var(--bw) solid var(--bd);padding-top:12px}.foot{margin-top:44px}.L-grid .side{color:var(--accent)}
.L-calm{display:grid;grid-template-columns:1.25fr 1fr;gap:clamp(24px,6cqw,72px);align-items:end}.plate{align-self:stretch;min-height:340px;background:radial-gradient(80% 60% at 30% 20%,#ffffff66,transparent),linear-gradient(200deg,color-mix(in srgb,var(--accent) 35%,var(--sf)),var(--accent))}.L-calm .hd{font-size:clamp(24px,3.4cqw,36px);line-height:1.5}
.bento{display:grid;grid-template-columns:repeat(${Math.max(3, I.length)},1fr);gap:14px}.cell{padding:22px}.big{grid-column:span ${Math.max(2, I.length - 1)}}.tint{background:var(--accent);display:flex;align-items:end}.tint .sub{color:var(--oa)}.L-bento .big .hd{font-size:clamp(26px,4.4cqw,46px)}
.L-poster{display:flex;flex-direction:column;justify-content:space-between}.L-poster .hd{font-size:clamp(38px,10.5cqw,116px);line-height:1.08}
.con{display:grid;grid-template-columns:190px 1fr;gap:28px}.con aside{display:flex;flex-direction:column;gap:4px;border-right:1px solid var(--bd);padding-right:16px;font-size:14px}.con aside b{margin-bottom:10px}.con aside span{padding:6px 8px;border-radius:var(--r);color:var(--mu)}.con aside .on{background:var(--sf);color:var(--tx);font-weight:700}.con .panel{margin-top:18px}.con .hd{margin-top:0}
.win{position:relative;box-shadow:var(--sh)}.w1{width:min(100%,620px)}.w2{width:min(92%,430px);margin:-56px 0 0 auto;z-index:1}.bar{display:flex;align-items:center;gap:8px;padding:5px 10px;background:var(--accent);color:var(--oa);font-weight:700}.bar i{width:13px;height:13px;background:var(--sf);border:1px solid var(--tx)}.in{padding:16px 20px 22px}.w2 .in{padding:4px 0}.L-windows .hd{font-size:clamp(24px,3.8cqw,38px);margin-top:.1em}.w1 .in{padding-bottom:70px}
.glow{position:absolute;inset:0}.stage{position:relative;max-width:620px;min-height:290px;display:flex;flex-direction:column;align-items:flex-start;justify-content:end}.dock{position:relative;display:flex;flex-wrap:wrap;gap:6px 22px;margin-top:30px;padding:12px 20px;border:1px solid var(--bd);border-radius:var(--r);width:fit-content;font-weight:600}
.vert{writing-mode:vertical-rl;height:360px;margin-left:auto;display:flex;flex-direction:column;gap:20px}.vert .hd{margin:0;font-size:max(22px,min(clamp(26px,4.4cqw,44px),350px/(var(--n)*1.14)));letter-spacing:.12em;line-height:1.6;text-wrap:wrap}.vert .sub{letter-spacing:.06em;line-height:2;max-height:300px}.L-vertical{display:grid;grid-template-columns:auto 1fr;align-items:end}.L-vertical .vert{grid-column:2;grid-row:1/3;justify-self:end}.seal{writing-mode:vertical-rl;background:var(--accent);color:var(--oa);padding:10px 7px;width:fit-content;font-family:var(--fd);letter-spacing:.1em;line-height:1.2}
.vert .vi{letter-spacing:.06em;line-height:2;margin-right:12px}@container(max-width:640px){.vert .vi{display:none}}
.art{position:relative;height:clamp(190px,32cqw,380px);margin-bottom:clamp(18px,3cqw,32px)}.art>svg,.art>img{display:block;width:100%;height:100%;object-fit:contain}.S.L-phone .art{height:230px;margin:0 0 18px}
.S.L-game{aspect-ratio:16/9;min-height:0;padding:clamp(14px,3cqw,32px);display:flex;flex-direction:column;justify-content:flex-end}.L-game .art{position:absolute;inset:0;height:auto;margin:0}.L-game .art>img{object-fit:cover}.gm{position:relative;width:min(42%,400px);margin-block:auto;padding:clamp(14px,2.6cqw,28px);background:var(--bg);border:var(--bw) solid var(--bd);border-radius:min(var(--r),28px)}.L-game .hd{font-size:clamp(24px,4.6cqw,50px);margin:0 0 .3em}.menu{display:grid;gap:4px;margin-top:16px}.menu a{padding:8px 12px;color:var(--tx);text-decoration:none;font-weight:700;border-radius:min(var(--r),20px)}.menu .on{background:var(--accent);color:var(--oa);outline:2px solid var(--tx);outline-offset:2px}.menu .on::before{content:"▶\\FE0E";margin-right:.5em;font-size:.8em}.hud{position:absolute;top:5%;right:5%;display:flex;flex-wrap:wrap;gap:8px;z-index:1}.hud span{padding:4px 12px;background:var(--bg);color:var(--tx);border:var(--bw) solid var(--bd);border-radius:min(var(--r),20px);font-variant-numeric:tabular-nums}.hud b{color:var(--mu);margin-right:.6em}@media(max-width:720px){.S.L-game{aspect-ratio:auto;min-height:520px}.gm{width:100%;margin-block:auto 0}}
.phones{display:flex;flex-wrap:wrap;gap:40px 48px;justify-content:center}.phones section{width:360px;margin:0}.phones dl{grid-template-columns:1fr}.S.L-phone{min-height:700px;padding:44px 22px 26px;border-radius:38px;border:8px solid #1c1f22;display:flex;flex-direction:column}.S.L-phone .hd{font-size:30px;margin:.9em 0 .4em}.S.L-phone .panel{margin:26px 0 18px}.S.L-phone .row{flex-direction:row;gap:12px}.S.L-phone .btn{margin-top:auto;padding:14px;text-align:center}.S.L-phone .row span{text-align:right}
.sbar{margin:calc(clamp(20px,4vw,48px)*-1) calc(clamp(20px,4vw,48px)*-1) 24px;padding:14px clamp(20px,4vw,48px);background:var(--accent);color:var(--oa)}.L-service .hd{font-size:clamp(24px,3.8cqw,40px)}.tasks{display:grid;grid-template-columns:repeat(${I.length},1fr);gap:14px;margin-top:22px}.tasks a{display:block;padding:16px 18px;background:var(--sf);border:1px solid var(--bd);border-left:5px solid var(--accent);border-radius:var(--r);color:var(--tx);text-decoration:none}.tasks b{color:var(--accent);text-decoration:underline;text-underline-offset:3px;display:block}.tasks span{color:var(--mu)}
.L-scraps{display:grid;grid-template-columns:repeat(6,1fr);gap:16px;align-items:start}.scrap{background:var(--sf);border:var(--bw) solid var(--bd);box-shadow:var(--sh);padding:18px 20px}.s0{grid-column:span 4;transform:rotate(-1.5deg)}.s1{grid-column:span 2;transform:rotate(2deg);margin-top:36px}.scrap:is(.t0,.t1,.t2,.t3){grid-column:span 2}.t0{transform:rotate(1.2deg)}.t1{transform:rotate(-2deg);background:var(--accent)!important}.t1 *{color:var(--oa)!important}.t2{transform:rotate(.6deg)}
@media(max-width:720px){dl{grid-template-columns:1fr}.two,.cols,.g12,.tri,.L-calm,.con,.tasks,.bento,.L-scraps{grid-template-columns:1fr}.bento>*,.L-scraps>*{grid-column:auto!important}.con aside{border:0;padding:0}.end{text-align:left}.two{min-height:0}.S .row{flex-direction:column;gap:0}.S .row span{text-align:left}.w2{margin-top:-30px}.plate{min-height:200px}}
${ids.map(i => extra[i] ? scope(extra[i], i) : '').join('\n')}
</style></head><body>
${phone ? `<main class="phones">${sec}</main>` : sec}
</body></html>`;
const out = path.resolve(arg('out') || 'styleboard.html'); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, html);
console.log(`已產生 ${ids.length} 種風格樣張：${out}\n選項：${ids.map((id, i) => `${letter(i)} ${all.find(s => s.id === id).zh}`).join('、')}`);
