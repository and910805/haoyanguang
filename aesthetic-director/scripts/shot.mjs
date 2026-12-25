#!/usr/bin/env node
// 截桌面與手機圖，並列出看得見的版面問題。零依賴，需要 Node 22 以上與本機的 Chrome 或 Edge。
// 用法：node shot.mjs <網址或 HTML 檔> [--out 資料夾] [--widths 1280,390] [--height 800] [--dark] [--reduced] [--wait 600]
// 沒有指定 --widths 時，另外檢查 1024、768、320，有問題才存圖。--do "JS" 先操作頁面再截，例：--do "document.querySelector('form button').click()"，過場較長再加 --after 1500
// --widths 1366x650,1920x800 連高度一起指定，只存第一個畫面，看矮螢幕的首屏有沒有被切掉。--do 裡寫 return 會印出回傳值。本機檔案可以帶參數：index.html?now=2027-01-01、index.html#check
// --sheet 真的往下捲，每個畫面截一張再拼成總圖。畫面隨捲動變化、或有 canvas 時一定要用，整頁圖會停在還沒畫好的樣子。--scroll "選擇器" 捲到那裡截一個畫面
// 看動態：--at 0,120,240,480 把進場動畫停在這幾毫秒各截一張（CSS 與 JavaScript 動畫都可以）；--do 配 --at 看的是操作之後的過場；--hover "選擇器"、--focus "選擇器" 截互動狀態；--zoom "選擇器" 把一小塊放大三倍
import fs from 'node:fs';
import os from 'node:os';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
const args = process.argv.slice(2), opt = {}; let target = '';
const die = m => { console.error(m); process.exit(1); }, sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; i < args.length; i++) if (/^--(dark|reduced|sheet)$/.test(args[i])) opt[args[i].slice(2)] = true; else if (args[i].startsWith('--')) { if (!/^--(out|widths|height|wait|do|after|scroll|hover|focus|zoom|at)$/.test(args[i])) die(`沒有 ${args[i]} 這個選項。可用：--out --widths --height --wait --do --after --scroll --hover --focus --zoom --at --sheet --dark --reduced`); if (args[i + 1] === undefined || args[i + 1].startsWith('--')) die(`${args[i]} 後面要給值`); opt[args[i].slice(2)] = args[++i]; } else if (target) die(`一次只能截一個檔案：${target}、${args[i]}。路徑裡有空白時，前後加引號`); else target = args[i];
if (!target) die('用法：node shot.mjs <網址或 HTML 檔> [--out 資料夾] [--widths 1280,390]');
if (opt.widths && !opt.widths.split(',').every(w => /^\s*\d+(x\d+)?\s*$/.test(w))) die('--widths 要給數字，例：--widths 1280,390，或加高度 --widths 1366x650');
if (opt.at && !opt.at.split(',').every(t => /^\s*\d+\s*$/.test(t))) die('--at 要給毫秒，例：--at 0,120,240,480');
for (const k of ['height', 'wait', 'after']) if (opt[k] && !/^\d+$/.test(opt[k])) die(`--${k} 要給數字`);
let tail = ''; if (!/^https?:/.test(target) && !fs.existsSync(target)) { const m = target.match(/^([^?#]+)([?#].*)$/); if (m) [, target, tail] = m; } // index.html?now=2027-01-01、index.html#check
if (!/^https?:/.test(target) && fs.existsSync(target) && fs.statSync(target).isDirectory()) { target = path.join(target, 'index.html'); if (!fs.existsSync(target)) die(`資料夾裡沒有 index.html：${target}`); }
if (typeof WebSocket === 'undefined') die('需要 Node 22 以上。改用環境內建的瀏覽器工具截圖。');
if (!/^https?:/.test(target)) { if (!fs.existsSync(target)) die(`找不到檔案：${target}`); const f = path.resolve(target); target = pathToFileURL(f).href;
  if (process.platform === 'win32' && f.length > 240) { // 瀏覽器打不開過長的檔案路徑，改由本機伺服器提供
    let root = path.dirname(f); { const up = [root]; while (up.length < 5 && path.dirname(up.at(-1)) !== up.at(-1)) up.push(path.dirname(up.at(-1))); root = up.find(d => ['package.json', '.git'].some(n => fs.existsSync(path.join(d, n)))) || up[Math.min(2, up.length - 1)]; } const T = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json' };
    const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!p.startsWith(root + path.sep) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); target = `http://127.0.0.1:${srv.address().port}/${path.relative(root, f).split(path.sep).map(encodeURIComponent).join('/')}`;
    console.log(`檔案路徑有 ${f.length} 個字元，直接點開可能失敗，交給使用者時放到較淺的資料夾。`);
  } target += tail; }
const E = process.env, bin = [E.CHROME_PATH, ...[E.PROGRAMFILES, E['PROGRAMFILES(X86)'], E.LOCALAPPDATA].filter(Boolean).flatMap(p => [`${p}/Google/Chrome/Application/chrome.exe`, `${p}/Microsoft/Edge/Application/msedge.exe`]),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge'].find(p => p && fs.existsSync(p));
if (!bin) die('找不到 Chrome 或 Edge。設定環境變數 CHROME_PATH，或改用環境內建的瀏覽器工具。');
const out = path.resolve(opt.out || 'shots'); fs.mkdirSync(out, { recursive: true });
for (const d of fs.readdirSync(os.tmpdir())) if (/^aes-shot-\w{6}$/.test(d)) try { const p = path.join(os.tmpdir(), d); if (Date.now() - fs.statSync(p).mtimeMs > 36e5) fs.rmSync(p, { recursive: true, force: true }); } catch {} // 上次被強制結束留下的
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'aes-shot-'));
const proc = spawn(bin, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', 'about:blank'], { stdio: 'ignore', env: { ...process.env, TEMP: profile, TMP: profile, TMPDIR: profile } }); // 瀏覽器的暫存檔也放進來，結束時一起刪
const socks = [], quit = m => { if (m) console.error(m); proc.kill(); setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {} process.exit(1); }, 600); };
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => quit());
let kill, limit = 80; const start = Date.now(), more = s => { limit += s; clearTimeout(kill); kill = setTimeout(() => quit(`超過 ${limit} 秒，停止。${opt.sheet ? '先一次只截一個寬度：--sheet --widths 1280，再 --sheet --widths 390。還是太久，' : '先用 --widths 1280 只截一個寬度。還是太久，'}多半是頁面太重：大面積的 SVG 濾鏡（feTurbulence）、模糊或 WebGL，材質先存成小張圖片再重複鋪`), Math.max(1, limit * 1000 - (Date.now() - start))); }; more(0); // 逐屏截圖會依畫面數放寬

// 在頁面內執行：只回報使用者看得到的問題
const audit = () => {
  const W = document.documentElement.clientWidth, name = e => { const t = (e.innerText || e.alt || (e.ownerSVGElement && e.textContent) || '').trim().replace(/\s+/g, ' ').slice(0, 24); return `<${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/)[0] : ''}>${t ? `「${t}」` : ''}`; };
  const heads = [], hidden = [], clip = [], over = [], orphan = [], small = [], noalt = [], tap = [], out = [];
  const inScroller = e => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX)) return true; return false; };
  for (const e of document.body.querySelectorAll('*')) {
    const s = getComputedStyle(e), r = e.getBoundingClientRect(); if (s.display === 'none' || s.visibility === 'hidden' || !r.width || !r.height) continue;
    const own = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (own && s.pointerEvents !== 'none' && (+s.opacity < .05 || (e.checkVisibility() && !e.checkVisibility({ opacityProperty: true }))) && !e.closest('[aria-hidden="true"],[inert]')) hidden.push(name(e));
    if (r.right > W + 1 && s.position !== 'fixed' && !e.ownerSVGElement && !inScroller(e)) over.push(`${name(e)} 超出 ${Math.round(r.right - W)}px`);
    if (own && /hidden|clip/.test(s.overflow) && (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 4) && s.textOverflow !== 'ellipsis' && r.width > 4 && s.webkitLineClamp === 'none') clip.push(name(e));
    if (own && r.width > 4 && (!e.closest('[aria-hidden="true"]') || e.closest('h1,h2,h3'))) { // 標題裡的大字常標 aria-hidden 再另附文字，也要看。被外層 overflow:hidden 切掉；輪播、跑馬燈、省略號不算
      let p = e, t; do { t = getComputedStyle(p); if (t.transform !== 'none' || p.getAnimations().length || (p !== e && /auto|scroll/.test(t.overflowX))) p = null; else if (p !== e && /hidden|clip/.test(t.overflowX)) break; else p = p.parentElement; } while (p && p !== document.body);
      if (p && p !== document.body && t.textOverflow !== 'ellipsis' && t.webkitLineClamp === 'none') { const q = p.getBoundingClientRect(), g = document.createRange(); if (q.width > 4) for (const n of e.childNodes) if (n.nodeType === 3 && n.data.trim()) { g.selectNodeContents(n); const b = g.getBoundingClientRect(); if (b.left < q.right && b.right > q.left && (b.right > q.right + 2 || b.left < q.left - 2)) { clip.push(name(e)); break; } } }
    }
    const px = parseFloat(s.fontSize) * (e.ownerSVGElement ? Math.hypot(e.getScreenCTM()?.a ?? 1, e.getScreenCTM()?.b ?? 0) : 1); if (own && px < 11.9 && !e.closest('[aria-hidden="true"]')) small.push(`${name(e)} ${+px.toFixed(1)}px`); // 插圖裡的字會跟著圖一起縮小
    if (e.tagName === 'IMG') { if (!e.hasAttribute('alt')) noalt.push(e.src.slice(-40)); if (e.complete && !e.naturalWidth) out.push(`圖片載入失敗：${e.src.slice(-60)}`); }
    if (/^(A|BUTTON|INPUT|SELECT)$/.test(e.tagName) && s.display !== 'inline' && (r.width < 24 || r.height < 24) && r.width > 2 && r.height > 2 && e.type !== 'hidden') tap.push(`${name(e)} ${Math.round(r.width)}×${Math.round(r.height)}`);
    // 標題、短段落，以及自成一塊的短文字（按鈕、選項、表格格子）的最後一行只剩一個字。行內元素後面還有字，不算
    const para = /^(H[1-3]|P)$/.test(e.tagName); if ((para || (own && !/^(inline|contents)$/.test(s.display) && !e.ownerSVGElement && !/^(SELECT|OPTION|TEXTAREA|SCRIPT|STYLE)$/.test(e.tagName) && !e.closest('[aria-hidden="true"],p,h1,h2,h3') && [...e.children].every(c => c.tagName !== 'BR' && /^(inline|none)/.test(getComputedStyle(c).display)))) && r.width > 4 && r.height > 4 && (e.innerText || '').length < 90 && /[\u4e00-\u9fff]/.test(e.innerText)) {
      const vert = s.writingMode.startsWith('vertical');
      const lines = [], w = document.createTreeWalker(e, 4); for (let n; (n = w.nextNode());) for (let i = 0; i < n.length; i++) { if (!n.data[i].trim()) continue; const g = document.createRange(); g.setStart(n, i); g.setEnd(n, i + 1); const b = g.getBoundingClientRect(); if (!b.width) continue; const [p, q] = vert ? [b.left, b.right] : [b.top, b.bottom], at = lines.find(k => Math.min(k.q, q) - Math.max(k.p, p) > Math.min(k.q - k.p, q - p) * .5); if (at) { at.s += n.data[i]; at.p = Math.min(at.p, p); at.q = Math.max(at.q, q); } else lines.push({ p, q, s: n.data[i] }); } // 大數字配小單位也算同一行
      const L = lines.map(k => k.s); if (/^H[12]$/.test(e.tagName) && L.length > 1) heads.push(L.join('／')); if (L.length > 1 && L.at(-1).replace(/[，。！？、]/g, '').length < 2 && (para || L.some(k => k.length > 1))) orphan.push(L.join('／')); // 每行都只有一個字的，是刻意直著排
    }
  }
  // 文字或按鈕互相重疊：用實際字形的範圍比，扣掉被捲動容器裁掉的部分；完全被不透明的東西蓋住視為刻意
  const boxes = [], cut = (e, b) => { let [l, t, R, B] = b; for (let p = e; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (s.overflow === 'visible') continue; const q = p.getBoundingClientRect(); l = Math.max(l, q.left); t = Math.max(t, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom); } return R - l > 3 && B - t > 3 ? [l, t, R, B] : null; };
  for (const e of document.body.querySelectorAll('*')) {
    if (e.closest('[aria-hidden="true"],[inert],script,style,noscript,option') || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    let fixed = false; for (let p = e; p && p !== document.body; p = p.parentElement) if (/fixed|sticky/.test(getComputedStyle(p).position)) { fixed = true; break; } if (fixed) continue; const m = e.ownerSVGElement && e.getScreenCTM?.(); if (m && Math.abs(m.b) + Math.abs(m.c) > .02) continue; // 歪斜的 SVG 字，外框比字大，比不準
    const s = getComputedStyle(e), solid = /^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(e.tagName) && !/, 0\)$|transparent/.test(s.backgroundColor);
    if (solid) { const q = e.getBoundingClientRect(), b = cut(e, [q.left, q.top, q.right, q.bottom]); if (b) boxes.push([e, b, true]); continue; }
    const fs = parseFloat(s.fontSize) * .4 * (m ? Math.abs(m.a) : 1); for (const n of e.childNodes) if (n.nodeType === 3 && n.data.trim()) { const g = document.createRange(); g.selectNodeContents(n); for (const q of g.getClientRects()) { const v = s.writingMode.startsWith('vertical'), m = v ? (q.left + q.right) / 2 : (q.top + q.bottom) / 2, b = q.width && cut(e, v ? [m - fs, q.top, m + fs, q.bottom] : [q.left, m - fs, q.right, m + fs]); if (b) boxes.push([e, b, false]); } }
  }
  const covers = (b, a, q) => { for (let p = b; p && !p.contains(a); p = p.parentElement) { const c = getComputedStyle(p).backgroundColor, k = p.getBoundingClientRect(); if (!/, 0(\.\d+)?\)$|transparent|\/ 0/.test(c) && k.left <= q[0] + 1 && k.top <= q[1] + 1 && k.right >= q[2] - 1 && k.bottom >= q[3] - 1) return true; } return false; };
  const hit = []; for (let i = 0; i < boxes.length && hit.length < 12; i++) for (let j = i + 1; j < boxes.length; j++) { const [a, p, sa] = boxes[i], [b, q, sb] = boxes[j], w = Math.min(p[2], q[2]) - Math.max(p[0], q[0]), h = Math.min(p[3], q[3]) - Math.max(p[1], q[1]); if (w < 3 || h < 3 || a.contains(b) || b.contains(a)) continue; const part = w * h / Math.min((p[2] - p[0]) * (p[3] - p[1]), (q[2] - q[0]) * (q[3] - q[1])); if (part < .08 || covers(b, a, p) || covers(a, b, q)) continue; hit.push(`${name(a)} 與 ${name(b)}`); }
  // 對比：捲到每一段，看文字底下實際疊著什麼顏色。底下有圖片、漸層、偽元素或混合模式就跳過，量不準
  const faint = [], seen = new Set(), cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), memo = new Map(), rgba = c => { if (!memo.has(c)) { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; memo.set(c, [d[0], d[1], d[2], d[3] / 255]); } return memo.get(c); };
  const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; }, mix = (t, b) => [0, 1, 2].map(i => t[i] * t[3] + b[i] * (1 - t[3]));
  const st = document.head.appendChild(Object.assign(document.createElement('style'), { textContent: '*{pointer-events:auto!important}' })), texts = [...document.body.querySelectorAll('*')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && !e.closest('[aria-hidden="true"],[inert],:disabled,[aria-disabled="true"],script,style,noscript,option') && e.checkVisibility({ opacityProperty: true, visibilityProperty: true })), y0 = scrollY, vh = innerHeight;
  for (let y = 0, k = 0; k < 40 && (k === 0 || y < document.documentElement.scrollHeight); y += vh * .8, k++) {
    scrollTo({ top: y, behavior: 'instant' });
    for (const e of texts) { if (seen.has(e)) continue; const n = [...e.childNodes].find(n => n.nodeType === 3 && n.data.trim()), g = document.createRange(); g.selectNodeContents(n); const b = [...g.getClientRects()].find(q => q.width > 2 && q.height > 2); if (!b) continue; const x = b.left + b.width / 2, c = b.top + b.height / 2; if (c < 0 || c > innerHeight || x < 0 || x > W) continue;
      const stack = document.elementsFromPoint(x, c), i = stack.indexOf(e); if (i < 0) continue; seen.add(e); const s = getComputedStyle(e), svg = !!e.ownerSVGElement, fg = [...rgba(svg ? s.fill : s.color)]; if (svg && !/^(rgb|#|color|okl|lab|lch|hsl)/.test(s.fill)) continue; if (/transparent|, 0\)$/.test(s.webkitTextFillColor) || s.textShadow !== 'none') continue;
      let ok = true, alpha = 1; for (let p = e; p; p = p.parentElement) { const t = getComputedStyle(p); alpha *= +t.opacity; if (t.mixBlendMode !== 'normal' || t.filter !== 'none') ok = false; } const layers = []; let solid = false;
      for (const q of i ? [...stack.slice(0, i).filter(q => !e.contains(q)), ...stack.slice(i)] : stack) { if (stack.indexOf(q) < i) { if (rgba(getComputedStyle(q).backgroundColor)[3] > 0 || /^(IMG|VIDEO|CANVAS)$/.test(q.tagName) || q.ownerSVGElement) ok = false; continue; } const t = getComputedStyle(q); if (/^(IMG|VIDEO|CANVAS|IFRAME)$/.test(q.tagName) || t.backgroundImage !== 'none' || ['::before', '::after'].some(z => { const v = getComputedStyle(q, z); return v.content !== 'none' && v.content !== 'normal' && v.position === 'absolute' && (v.backgroundImage !== 'none' || rgba(v.backgroundColor)[3] > 0); })) { ok = false; break; }
        if (q.ownerSVGElement) { if (q === e || q.tagName === 'g' || /^(text|tspan)$/.test(q.tagName)) continue; if (!/^rgb/.test(t.fill) || t.stroke !== 'none' || +t.opacity < 1 || +t.fillOpacity < 1) { ok = false; break; } layers.push(rgba(t.fill)); if (rgba(t.fill)[3] === 1) { solid = true; break; } continue; }
        const v = rgba(t.backgroundColor); if (v[3] > 0) { if (+t.opacity < 1 && q !== e && !q.contains(e)) { ok = false; break; } layers.push(v); if (v[3] === 1) { solid = true; break; } } }
      if (!ok || (!solid && getComputedStyle(document.documentElement).colorScheme.includes('dark'))) continue;
      const bg = layers.reverse().reduce((b, l) => mix(l, b), [255, 255, 255]); fg[3] *= alpha; const A = lum(mix(fg, bg)), B = lum(bg), v = (Math.max(A, B) + .05) / (Math.min(A, B) + .05), size = parseFloat(s.fontSize) * (svg ? Math.abs(e.getScreenCTM()?.a ?? 1) : 1), need = size >= 24 || (size >= 18.6 && +s.fontWeight >= 700) ? 3 : 4.5; if (v < need - .05) faint.push(`${name(e)} ${v.toFixed(1)}:1（要 ${need}:1）`); }
  }
  st.remove();
  // 按得到嗎：每個可以按的東西取五個點，多半被不相干的東西蓋住就回報。固定在畫面上的橫條捲一下就讓開，不算
  const blocked = [], done = new Set(), press = [...document.body.querySelectorAll('a[href],button,input,select,textarea,summary,[role=button],[role=tab],[role=radio],[role=checkbox],[role=option],[onclick]')].filter(e => !e.matches(':disabled,[type=hidden]') && !e.closest('[inert],[aria-hidden="true"]') && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && getComputedStyle(e).pointerEvents !== 'none');
  for (let y = 0, k = 0; k < 40 && (k === 0 || y < document.documentElement.scrollHeight); y += vh * .5, k++) {
    scrollTo({ top: y, behavior: 'instant' });
    for (const e of press) { if (done.has(e)) continue; const r = [...e.getClientRects()].find(q => q.width > 4 && q.height > 4); if (!r || r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > W + 1) continue; let away = false; for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflow)) { const q = p.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; if (cx < q.left || cx > q.right || cy < q.top || cy > q.bottom) away = true; } if (away) continue; let n = 0, by = null, stuck = false;
      for (const [a, b] of [[.5, .5], [.25, .3], [.75, .3], [.25, .7], [.75, .7]]) { const t = document.elementFromPoint(r.left + r.width * a, r.top + r.height * b); if (!t || e.contains(t) || t.contains(e) || t.closest('label')?.contains(e) || (t.closest('label')?.control === e)) continue; for (let p = t; p && p !== document.body; p = p.parentElement) if (/fixed|sticky/.test(getComputedStyle(p).position)) stuck = true; n++; by = t; }
      if (stuck) continue; done.add(e); if (n >= 3) blocked.push(`${name(e)} 被 ${name(by)} 蓋住`); }
  }
  scrollTo({ top: y0, behavior: 'instant' });
  const add = (t, a) => { const u = [...new Set(a)]; if (u.length) out.push(`${t}（${u.length}）：${u.slice(0, 5).join('、')}`); };
  if (document.documentElement.scrollWidth > W + 1) out.push(`整頁可以左右捲動，內容寬 ${document.documentElement.scrollWidth}px`);
  add('超出畫面右側', over); add('文字或按鈕互相重疊', hit); add('按不到的按鈕', blocked); add('文字被裁切', clip); add('捲完整頁仍是透明的文字', hidden); add('最後一行只剩一個字', orphan); add('文字與底色對比不足，停用的項目可略過', faint); add('小於 12px 的文字', small); add('圖片沒有 alt', noalt); add('點擊範圍小於 24px', tap);
  if (!document.body.innerText.trim() && !document.querySelector('img,svg,canvas,video,iframe')) out.push('整頁沒有任何內容，多半是程式或樣式沒載入。打包後的網站要用本機伺服器開，例如 npm run preview');
  if (!document.documentElement.lang) out.push('<html> 沒有 lang'); if (!document.title) out.push('沒有頁面標題'); if (!document.querySelector('meta[name=viewport]')) out.push('沒有 viewport 設定，手機會縮成一小塊'); return { out, heads: [...new Set(heads)].slice(0, 8) };
};
// 整頁不捲、由裡面某一塊自己捲的版型（後台很常見）：找出那一塊
const inner = () => { if (document.documentElement.scrollHeight > innerHeight + 40) return null; let best = null; for (const e of document.body.querySelectorAll('*')) { if (e.scrollHeight < e.clientHeight + 40 || !/auto|scroll/.test(getComputedStyle(e).overflowY)) continue; const a = e.clientWidth * e.clientHeight; if (a > innerWidth * innerHeight * .4 && (!best || a > best.clientWidth * best.clientHeight)) best = e; } return best; };
// 在頁面自己的程式之前執行：接管時間，讓計時器與 requestAnimationFrame 只在撥動時前進。live 表示先照常走，要停時再 freeze
const clock = live => { const D = Date, st = setTimeout.bind(window), raf = requestAnimationFrame.bind(window), now = performance.now.bind(performance), base = D.now(), q = new Map(), fr = new Map(), born = new Map(); let T = 0, id = 1e6, used = 0, zero = 0, froze = !live;
  performance.now = () => T; window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(base + T); } static now() { return base + T; } };
  window.setTimeout = (f, d, ...a) => { q.set(++id, { f, a, at: T + Math.max(0, +d || 0) }); return id; }; window.setInterval = (f, d, ...a) => { const e = Math.max(4, +d || 0); q.set(++id, { f, a, at: T + e, e }); return id; }; window.clearTimeout = window.clearInterval = i => { q.delete(i); };
  window.requestAnimationFrame = f => { fr.set(++id, f); return id; }; window.cancelAnimationFrame = i => { fr.delete(i); }; const call = (f, a) => { try { typeof f === 'function' ? f(...a) : (0, eval)(f); } catch (e) { console.error(e); } };
  const step = to => { T = to; for (let k = 0; k < 500; k++) { const n = [...q].filter(([, v]) => v.at <= T).sort((a, b) => a[1].at - b[1].at)[0]; if (!n) break; n[1].e ? n[1].at += n[1].e : q.delete(n[0]); if (froze) used++; call(n[1].f, n[1].a); } const g = [...fr.values()]; fr.clear(); for (const f of g) { if (froze) used++; call(f, [T]); } };
  const collect = () => { for (const a of document.getAnimations()) if (a.timeline === document.timeline && !born.has(a)) born.set(a, T); };
  if (live) { let p = now(); const go = () => { if (froze) return; const n = now(); step(T + n - p); p = n; raf(go); }; raf(go); }
  window.__clock = { real: st, freeze() { froze = true; for (const a of document.getAnimations()) born.set(a, null); zero = T; }, async to(t) { const end = zero + t; collect(); while (T < end) { step(Math.min(end, T + 1000 / 60)); await new Promise(r => st(r, 0)); collect(); for (const [a, b] of born) if (b !== null) a.currentTime = T - b; } for (const [a, b] of born) if (b !== null) a.currentTime = T - b; return used + [...born.values()].filter(b => b !== null).length; } }; };
try {
  const pf = path.join(profile, 'DevToolsActivePort'); for (let i = 0; i < 100 && !fs.existsSync(pf); i++) await sleep(100); if (!fs.existsSync(pf)) throw new Error('瀏覽器沒有啟動'); await sleep(100);
  const [port, wsPath] = fs.readFileSync(pf, 'utf8').trim().split(/\r?\n/), errors = new Set(), extraW = [], told = [], stale = []; let bad = 0;
  // 每個寬度各開一個視窗，同時進行。不能只開分頁：背景分頁不更新畫面，淡入的文字會被誤判成透明
  const shoot = async spec => { const [w, fixH] = String(spec).split('x').map(Number), tag = fixH ? `${w}x${fixH}` : w;
  const tid = await new Promise((a, b) => { const c = new WebSocket(`ws://127.0.0.1:${port}${wsPath}`); c.onopen = () => c.send(JSON.stringify({ id: 1, method: 'Target.createTarget', params: { url: 'about:blank', newWindow: true } })); c.onmessage = m => { const d = JSON.parse(m.data); if (d.id !== 1) return; c.close(); d.result ? a(d.result.targetId) : b(new Error(d.error.message)); }; c.onerror = () => b(new Error('連不上瀏覽器')); });
  const ws = new WebSocket(`ws://127.0.0.1:${port}/devtools/page/${tid}`); socks.push(ws); await new Promise((a, b) => { ws.onopen = a; ws.onerror = () => b(new Error('連不上瀏覽器')); });
  let id = 0; const wait = new Map(), on = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { const [a, b] = wait.get(d.id); wait.delete(d.id); d.error ? b(new Error(d.error.message)) : a(d.result); } else on[d.method]?.(d.params); };
  const send = (method, params = {}) => new Promise((a, b) => { wait.set(++id, [a, b]); ws.send(JSON.stringify({ id, method, params })); });
  const run = async (x, userGesture = false) => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true, userGesture }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  on['Runtime.exceptionThrown'] = p => errors.add((p.exceptionDetails.exception?.description || p.exceptionDetails.text).split('\n')[0].slice(0, 160));
  on['Runtime.consoleAPICalled'] = p => { if (p.type === 'error') errors.add(p.args.map(a => a.value ?? a.description ?? '').join(' ').slice(0, 160)); };
  on['Network.responseReceived'] = p => { if (p.response.status >= 400 && !/favicon/.test(p.response.url)) errors.add(`HTTP ${p.response.status} ${p.response.url.slice(0, 120)}`); };
  on['Log.entryAdded'] = ({ entry: e }) => { if (e.level === 'error' && !/favicon/.test(e.url || '') && !/status of \d/.test(e.text)) errors.add(`${e.text.slice(0, 120)} ${(e.url || '').slice(-80)}`); };
  on['Page.javascriptDialogOpening'] = p => { errors.add(`頁面跳出對話框：${p.message.slice(0, 80)}`); send('Page.handleJavaScriptDialog', { accept: p.type === 'beforeunload' }).catch(() => {}); };
  await Promise.all(['Page', 'Runtime', 'Network', 'Log'].map(d => send(d + '.enable')));
  if (opt.do) { await send('Emulation.setFocusEmulationEnabled', { enabled: true }).catch(() => {}); await send('Browser.grantPermissions', { permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'] }).catch(() => {}); } // 讓「複製」真的成功
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: opt.dark ? 'dark' : 'light' }, { name: 'prefers-reduced-motion', value: opt.reduced ? 'reduce' : 'no-preference' }] });
    const vh = fixH || +opt.height || (w < 600 ? 844 : 800), size = h => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: w < 600 ? 2 : 1, mobile: w < 600 }); await size(vh);
    const loaded = new Promise(r => { on['Page.loadEventFired'] = r; }), nav = await send('Page.navigate', { url: target }); if (nav.errorText) throw new Error(`打不開 ${target}：${nav.errorText}`);
    await Promise.race([loaded, sleep(20000)]); await run('Promise.race([document.fonts.ready.then(() => 1), new Promise(r => setTimeout(r, 6000))])'); await sleep(+opt.wait || 600);
    if (opt.do) { try { const v = await run(`(async () => { ${opt.do} })()`, true); if (v !== undefined && v !== null) told.push(`${w}px：${typeof v === 'string' ? v : JSON.stringify(v)}`); } catch (x) { errors.add(`--do 執行失敗，截到的是操作前的畫面：${x.message.split('\n')[0]}`); } await sleep(+opt.after || 900); }
    // 先捲過整頁，觸發捲動進場與延遲載入，再回到頂端
    await run(`(async () => { const H = () => document.documentElement.scrollHeight; for (let y = 0, n = 0; y < H() && n < 40; y += ${Math.round(vh * .7)}, n++) { scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => setTimeout(r, 90)); } await new Promise(r => setTimeout(r, 500)); scrollTo({ top: 0, behavior: 'instant' }); await new Promise(r => setTimeout(r, 250)); })()`);
    const first = await run(`(${audit})()`), issues = first.out, heads = first.heads, note = [], left = `(() => { const e = (${inner})(); return e ? e.scrollHeight - e.clientHeight : 0; })()`, deep = await run(left);
    if (deep) { // 把視窗拉高，讓裡面那一塊整個攤開，再檢查一次
      if (fixH) note.push(`裡面有一塊可以捲動，還有 ${deep}px 不在這張圖裡，不加高度再截一次就看得到`);
      else { await size(vh + Math.min(deep, 9000)); await sleep(350); const again = await run(`(${audit})()`); for (const t of again.out) if (!issues.includes(t) && !issues.some(k => k.split('（')[0] === t.split('（')[0] && k.length >= t.length)) { const k = issues.findIndex(k => k.split('（')[0] === t.split('（')[0]); if (k >= 0) issues[k] = t; else issues.push(t); } const rest = await run(left); note.push(rest ? `裡面有一塊可以捲動，還有 ${rest}px 截不到也沒檢查到，用 --sheet 或 --scroll "選擇器" 看` : '內容在裡面那一塊捲動，已經把視窗拉高截到全部'); } }
    await send('Emulation.setScrollbarsHidden', { hidden: true }); await sleep(60); // 檢查時留著捲軸，Windows 上它會吃掉 15px；截圖時才藏
    const H = await run('document.documentElement.scrollHeight'), step = w < 600 ? 1700 : 1600, n = fixH ? 1 : Math.min(8, Math.max(1, Math.ceil((H - 80) / step))), files = [], quiet = extraW.includes(w) && !issues.length; if (deep && !fixH) more(4);
    for (let i = 0; i < (quiet ? +(w === 768) : n); i++) { const r = await send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true, captureBeyondViewport: true, clip: { x: 0, y: i * step, width: w, height: fixH || Math.min(step, H - i * step), scale: w < 600 ? .75 : 1 } }); const f = path.join(out, `${tag}-${i + 1}.png`); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); files.push(path.relative(process.cwd(), f).replaceAll('\\', '/')); }
    const old = fs.readdirSync(out).filter(f => { const m = f.match(/^(.+)-(\d+)\.png$/); return m && m[1] === String(tag) && +m[2] > files.length; }); if (old.length) stale.push(...old); const breaks = heads.length && (!extraW.includes(w) || w === 320) ? `標題斷行，自己看有沒有拆開詞：${heads.join('｜')}` : '', extra = [...(breaks ? [breaks] : []), ...(extraW.includes(w) ? [] : note)]; if (deep && !fixH) { await size(vh); await sleep(200); }
    const live = !quiet && !opt.sheet && await run(`[...document.querySelectorAll('canvas')].some(e => e.offsetHeight > 60) || [...document.querySelectorAll('body *')].some(e => /sticky|fixed/.test(getComputedStyle(e).position) && e.offsetHeight > innerHeight * .6 && document.documentElement.scrollHeight > innerHeight * 1.5)`);
    if (live && H > vh * 1.5 && !fixH && !extraW.includes(w)) extra.push('有 canvas 或跟著捲動的場景，整頁圖可能停在還沒畫好的樣子，加 --sheet 逐屏截');
    const looks = async () => { if (extraW.includes(w)) return; // 動畫與互動狀態要在前景才會更新畫面，所以逐一進行
    if (opt.hover || opt.focus || opt.zoom || opt.at || opt.sheet || opt.scroll) await send('Page.bringToFront');
    const rel = f => path.relative(process.cwd(), f).replaceAll('\\', '/'), snap = async f => { const r = await send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true }); fs.writeFileSync(path.join(out, f), Buffer.from(r.data, 'base64')); return r.data; };
    if (typeof opt.scroll === 'string') { const ok = await run(`(() => { let e; try { e = document.querySelector(${JSON.stringify(opt.scroll)}); } catch {} if (e) e.scrollIntoView({ block: 'start', behavior: 'instant' }); return !!e; })()`); if (ok) { await sleep(+opt.after || 900); await snap(`${tag}-scroll.png`); const late = (await run(`(${audit})()`)).out.filter(t => !issues.includes(t)); extra.push(`捲到 ${opt.scroll}：${rel(path.join(out, `${tag}-scroll.png`))}${late.length ? `\n    捲到這裡才有的問題：${late.join('；')}` : ''}`); bad += late.length; } else extra.push(`--scroll 找不到元素或選擇器寫錯：${opt.scroll}`); }
    for (const [k, label] of [['focus', '焦點'], ['zoom', '放大'], ['hover', '懸停']]) if (typeof opt[k] === 'string' && !(k === 'hover' && w < 600)) { // 手機沒有懸停
      const b = await run(`(() => { let e; try { e = document.querySelector(${JSON.stringify(opt[k])}); } catch {} if (!e) return null; e.scrollIntoView({ block: 'center', behavior: 'instant' }); if (${k === 'focus'}) e.focus({ focusVisible: true }); const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, sx: scrollX, sy: scrollY }; })()`);
      if (!b) { extra.push(`--${k} 找不到元素或選擇器寫錯：${opt[k]}`); continue; } if (k === 'hover') await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: b.x + b.w / 2, y: b.y + b.h / 2 }); await sleep(120); if (k !== 'zoom') await run('document.getAnimations().forEach(a => { try { a.finish(); } catch {} })'); await sleep(80); // 直接跳到過場的終點
      const m = 32, r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: Math.max(0, b.x + b.sx - m), y: Math.max(0, b.y + b.sy - m), width: Math.min(w, b.w + m * 2), height: Math.min(b.h + m * 2, 1600), scale: k === 'zoom' ? 3 : 2 } }), f = path.join(out, `${tag}-${k}-${opt[k].replaceAll('#', ' id-').replace(/[^\w\u4e00-\u9fff]+/g, '-').replace(/^-|-$/g, '').slice(0, 24)}.png`); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); extra.push(`${label}：${path.relative(process.cwd(), f).replaceAll('\\', '/')}`); if (k === 'hover') await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 });
    }
    const pics = [], tw = w < 600 ? 300 : 620; let all = 0; if (opt.sheet) { // 一次捲 85% 個畫面，等進場播完再截。總圖最後才拼，因為要換掉頁面
      await run(`window.__box = (${inner})() || document.scrollingElement; __box.scrollTo({ top: 0, behavior: 'instant' })`); const [ch, sh] = await run('[__box.clientHeight, __box.scrollHeight]'), pace = Math.round(ch * .85); all = Math.ceil(Math.max(0, sh - ch) / pace) + 1; more(Math.min(all, 14) * 4); await sleep(400);
      for (let i = 0; i < Math.min(all, 14); i++) { await run(`(async () => { const a = __box.scrollTop, b = Math.min(${i * pace}, __box.scrollHeight - __box.clientHeight); for (let k = 1; k <= 8; k++) { __box.scrollTo({ top: a + (b - a) * k / 8, behavior: 'instant' }); await new Promise(r => setTimeout(r, 40)); } })()`); await sleep(i ? 700 : 100); pics.push(await snap(`${tag}-s${i + 1}.png`)); }
    }
    if (typeof opt.at === 'string') { // 換上可以手動撥的時鐘再重新載入，CSS 與 JavaScript 動畫都停在指定的毫秒
      const add = await send('Page.addScriptToEvaluateOnNewDocument', { source: `(${clock})(${!!opt.do})` }); await send('Animation.enable'); if (!opt.do) await send('Animation.setPlaybackRate', { playbackRate: 0 });
      await run('try { localStorage.clear(); sessionStorage.clear(); } catch {}'); // 第一次操作留下的紀錄先清掉
      const again = new Promise(r => { on['Page.loadEventFired'] = r; }); await send('Page.reload'); await Promise.race([again, sleep(15000)]); await run('Promise.race([document.fonts.ready.then(() => 1), new Promise(r => __clock.real(r, 4000))])'); await sleep(200); await run(typeof opt.scroll === 'string' ? `(() => { try { document.querySelector(${JSON.stringify(opt.scroll)})?.scrollIntoView({ block: 'center', behavior: 'instant' }); } catch {} })()` : `scrollTo({ top: 0, behavior: 'instant' })`); await sleep(100);
      if (opt.do) { await sleep(+opt.wait || 1500); await run('__clock.freeze()'); await send('Animation.setPlaybackRate', { playbackRate: 0 }); await Promise.race([run(`(async () => { ${opt.do} })()`, true).catch(e => errors.add(`--do 執行失敗：${e.message.split('\n')[0]}`)), sleep(600)]); } // 進場播完才操作，只看操作引發的過場
      const shots = [], seen = new Set(); let n = 0; for (const t of opt.at.split(',').map(Number).filter(t => t >= 0).sort((a, b) => a - b)) { n = Math.max(n, await run(`__clock.to(${t})`)); await sleep(60); const r = await send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true }), f = path.join(out, `${tag}-at-${t}.png`); seen.add(r.data); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); shots.push(path.relative(process.cwd(), f).replaceAll('\\', '/')); }
      extra.push(`${n ? '逐格' : '逐格（沒有偵測到動畫）'}：${shots.join('、')}${shots.length > 1 && seen.size === 1 ? `\n    每一格都一樣。${opt.scroll ? '確認動畫真的有觸發' : '變化如果不在第一個畫面，加 --scroll "選擇器" 捲過去看'}` : ''}`); await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: add.identifier });
    }
    if (pics.length) { const cols = Math.min(w < 600 ? 6 : 3, pics.length), th = Math.round(tw * vh / w), rows = Math.ceil(pics.length / cols), W2 = cols * (tw + 12) + 12, H2 = rows * (th + 12) + 12;
      await send('Page.navigate', { url: 'about:blank' }); await sleep(100); await send('Emulation.setDeviceMetricsOverride', { width: W2, height: H2, deviceScaleFactor: 1, mobile: false }); if (opt.at) await send('Animation.setPlaybackRate', { playbackRate: 1 });
      await run(`document.body.style.cssText = 'margin:0;padding:12px 0 0 12px;background:#777;display:flex;flex-wrap:wrap;gap:12px;align-content:start'`); for (const d of pics) await run(`new Promise(r => { const i = new Image(${tw}, ${th}); i.onload = i.onerror = () => r(1); i.src = 'data:image/png;base64,${d}'; document.body.append(i); })`); await sleep(150); await snap(`${tag}-sheet.png`);
      extra.push(`逐屏總圖：${rel(path.join(out, `${tag}-sheet.png`))}（單張是 ${tag}-s1.png 到 ${tag}-s${pics.length}.png${all > 14 ? '，頁面太長，只截前 14 個畫面' : ''}）`);
    }
    };
    bad += issues.length; return async () => { await looks(); if (quiet) return `${tag}px：沒有發現問題${files.length ? `，第一段：${files[0]}` : '，沒有存圖'}${breaks ? `\n  ${breaks}` : ''}`; return `${tag}px（全長 ${H}px）：${files.join('、')}${H > step * 8 && !fixH ? '　頁面太長，只截前段' : ''}\n  ${issues.length ? issues.join('\n  ') : '沒有發現溢出、重疊、裁切、對比不足等問題'}${extra.map(x => `\n  ${x}`).join('')}`; };
  };
  const main = String(opt.widths || '1280,390').split(',').map(s => s.trim()).filter(s => /^\d+(x\d+)?$/.test(s)); if (!opt.widths) extraW.push(1024, 768, 320);
  for (const f of await Promise.all([...main, ...extraW].map(shoot))) console.log(await f());
  if (stale.length) console.log(`資料夾裡有上一輪的舊圖，不要看錯：${stale.slice(0, 8).join('、')}${stale.length > 8 ? '…' : ''}`);
  if (told.length) console.log(`--do 回傳：\n  ${told.join('\n  ')}`);
  if (errors.size) console.log(`瀏覽器錯誤（${errors.size}）：\n  ${[...errors].slice(0, 8).join('\n  ')}`);
  console.log(`\n${bad || errors.size ? '修正後再截一次。' : ''}程式只查得出版面錯誤，好不好看要打開圖片自己看。`);
} catch (e) { console.error(`截圖失敗：${e.message}`); process.exitCode = 1; } finally {
  clearTimeout(kill); for (const s of socks) try { s.close(); } catch {} proc.kill(); await sleep(400); try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
  process.exit(process.exitCode || 0); // 不等沒用到的逾時計時器
}
