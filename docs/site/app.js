(() => {
  const { styles: S, skills: K } = window.HYG, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const NS = 'xmlns="http://www.w3.org/2000/svg"';

  /* 圓框加把手。真的試片箱慣例：紅框減度數，黑框加度數 */
  let uid = 0;
  const frame = (minus, inner = '', turn = 0) => {
    const id = 'f' + (++uid), c = minus ? ['#E0544B', '#BF261E', '#7C120D'] : ['#5C6163', '#24282A', '#0B0D0E'];
    return `<svg ${NS} viewBox="-130 -150 260 280" aria-hidden="true"><defs>
      <linearGradient id="${id}a" x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".35" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient>
      <linearGradient id="${id}b" x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#7E827D"/><stop offset=".45" stop-color="#F6F7F4"/><stop offset="1" stop-color="#9A9D98"/></linearGradient></defs><g class="hd" style="--t:${turn}deg">
      <path d="M-17 -108V-138a9 9 0 0 1 9 -9H8a9 9 0 0 1 9 9V-108z" fill="url(#${id}a)"/>
      <path d="M-8 -129H8${minus ? '' : 'M0 -137V-121'}" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/></g>
      <circle r="107" fill="none" stroke="url(#${id}a)" stroke-width="13"/><circle r="99" fill="none" stroke="url(#${id}b)" stroke-width="4.5"/>
      <path d="M-107 0h10M97 0h10" stroke="#fff" stroke-opacity=".75" stroke-width="2.4" stroke-linecap="round"/>${inner}</svg>`;
  };
  const glass = `<circle r="97" fill="url(#gl)"/><path d="M-78 -44A90 90 0 0 1 -30 -84" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="5" stroke-linecap="round"/><circle class="focus" r="119" fill="none" stroke="#16181A" stroke-width="4"/>`;
  document.body.insertAdjacentHTML('beforeend', `<svg ${NS} width="0" height="0" style="position:absolute" aria-hidden="true"><defs><radialGradient id="gl"><stop offset=".86" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></radialGradient></defs></svg>`);

  /* 小鏡片裡的縮圖：同一頁縮小後的樣子 */
  const mini = (s, i) => {
    const t = s.t, id = 'm' + i, r = (x, y, w, h, f, q = 5) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}"/>`;
    const L = [r(-62, -40, 112, 20, t.text) + r(-62, -10, 78, 20, t.text) + r(-62, 28, 52, 26, t.accent, 8) + r(4, 36, 48, 9, t.muted),
      r(-60, -36, 60, 18, t.text) + r(-60, -8, 48, 18, t.text) + r(-60, 24, 44, 24, t.accent, 12) + r(14, -40, 52, 88, t.surface) + r(24, -26, 32, 8, t.muted) + r(24, -8, 32, 8, t.muted),
      r(-52, -48, 104, 50, t.surface, 8) + r(-38, -32, 72, 17, t.text) + r(-52, 14, 49, 36, t.accent, 8) + r(4, 14, 48, 36, t.surface, 8)][i % 3];
    return `<clipPath id="${id}"><circle r="98"/></clipPath><g clip-path="url(#${id})"><rect x="-100" y="-100" width="200" height="200" fill="${t.bg}"/>${L}</g><path d="M-74 -42A86 86 0 0 1 -28 -80" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="7" stroke-linecap="round"/>`;
  };

  /* 把風格套到整頁 */
  const specText = $('#spec').textContent.replace(/\s/g, ''), chars = encodeURIComponent([...new Set(specText)].sort().join('')), loaded = new Set();
  const font = (f, w) => { const k = f + w; if (loaded.has(k)) return; loaded.add(k); const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?family=${f.replace(/ /g, '+')}${/^Noto|WenKai TC/.test(f) ? ':wght@' + w : ''}&text=${chars}&display=swap`; document.head.append(l); };
  const weight = (s) => /^Noto/.test(s.zd) ? s.w : /WenKai TC/.test(s.zd) ? 700 : 400;
  const fetchFonts = (s) => { font(s.zd, weight(s)); font(s.zb, 400); };
  const dress = (el, s, on) => {
    const V = s ? { bg: s.t.bg, sf: s.t.surface, tx: s.t.text, mu: s.t.muted, ac: s.t.accent, oa: s.t.onAccent, bd: s.t.border, rad: s.t.radius, bw: s.t.borderWidth, sh: s.t.shadow, fz: `"${s.zd}"`, fb: `"${s.zb}"`, wt: weight(s) } : {};
    for (const k of ['bg', 'sf', 'tx', 'mu', 'ac', 'oa', 'bd', 'rad', 'bw', 'sh', 'fz', 'fb', 'wt']) k in V ? el.style.setProperty('--' + k, V[k]) : el.style.removeProperty('--' + k);
    delete el.dataset.style; delete el.dataset.worn; if (s) el.dataset[on ? 'worn' : 'style'] = s.id;
  };

  /* 首屏 */
  const hero = $('.hero'), spec = $('#spec'), slots = $('#slots'), wearBtn = $('#wear'), h1 = $('h1', spec);
  const lensed = spec.cloneNode(true); lensed.removeAttribute('id'); lensed.classList.add('lensed'); lensed.setAttribute('aria-hidden', 'true'); lensed.inert = true;
  $$('a', lensed).forEach(a => a.removeAttribute('href')); const h = $('h1', lensed), d = document.createElement('div'); d.className = 'h1'; d.innerHTML = h.innerHTML; h.replaceWith(d);
  spec.after(lensed);
  const loupe = document.createElement('button'); loupe.type = 'button'; loupe.className = 'loupe'; loupe.id = 'loupe'; loupe.setAttribute('aria-label', '鏡片。拖著走，或用方向鍵移動'); lensed.after(loupe);
  slots.innerHTML = S.map((s, i) => `<label class="slot" title="${s.zh}"><input type="radio" name="lens" value="${i}"><span class="well">${frame(s.minus, mini(s, i))}<span class="name" aria-hidden="true"><span>${s.zh.replace(/^(高密度|便當格|千禧)/, '$1<wbr>')}</span></span></span><span class="sr">${s.zh}</span></label>`).join('');
  slots.setAttribute('role', 'radiogroup'); slots.setAttribute('aria-label', '22 種風格的鏡片，紅框內斂，黑框大膽');

  let cur, worn = false, moved = null, P = { x: 0, y: 0, r: 0 }, raf = 0, after = null;
  const rest = () => { const b = hero.getBoundingClientRect(), g = $$('.g', h1).map(e => e.getBoundingClientRect()), fs = parseFloat(getComputedStyle(h1).fontSize), both = g[1].top - g[0].top < fs * 1.5, z = both ? g[1] : g[0], y = (g[0].top + z.bottom) / 2 - b.top; return { x: g[0].left + g[0].width / 2 - b.left + fs * (both ? .07 : .3), y, r: fs * (both ? 1.12 : .94), oy: both ? y : y + fs * .56 }; };
  const place = (p) => { P = p; for (const e of [lensed, loupe]) { e.style.setProperty('--x', p.x + 'px'); e.style.setProperty('--y', p.y + 'px'); } lensed.style.setProperty('--r', Math.max(0, p.r * .985) + 'px'); loupe.style.setProperty('--k', p.r / 98); };
  const orn = () => { const r = rest(); for (const e of [spec, lensed]) { e.style.setProperty('--ox', r.x + 'px'); e.style.setProperty('--oy', r.oy + 'px'); } return r; };
  const home = () => { const r = orn(); return moved ? { x: moved.x * hero.clientWidth, y: moved.y * spec.clientHeight, r: r.r } : r; };
  const ease = (t) => 1 - Math.pow(1 - t, 4);
  const land = () => { cancelAnimationFrame(raf); const f = after; after = null; f?.(); }; // 動畫被打斷時，收尾還是要做
  const fly = (to, ms, done) => { cancelAnimationFrame(raf); after = done || null; if (calm.matches) { place(to); land(); return; } const a = { ...P }, t0 = performance.now(); const step = (t) => { const e = ease(Math.min(1, (t - t0) / ms)); place({ x: a.x + (to.x - a.x) * e, y: a.y + (to.y - a.y) * e, r: a.r + (to.r - a.r) * e }); t - t0 < ms ? raf = requestAnimationFrame(step) : land(); }; raf = requestAnimationFrame(step); };
  const slotAt = (i) => { const b = hero.getBoundingClientRect(), w = $$('.well', slots)[i].getBoundingClientRect(); return { x: w.left - b.left + w.width / 2, y: w.top - b.top + w.height / 2, r: w.width / 2 * .92 }; };
  const full = () => { const w = hero.clientWidth, h = spec.clientHeight; return { x: w / 2, y: h / 2, r: Math.hypot(w / 2, hero.clientHeight - h / 2) / .86 }; };
  const say = (s) => { $('#nowName').textContent = s.zh; $('#nowLine').textContent = s.line; };
  /* 戴上：鏡片放大蓋滿首屏，再把那個版面換到頁面上。高度先記住，試片箱才不會跳 */
  const keep = () => { if (!spec.dataset.worn) hero.style.setProperty('--mh', spec.clientHeight + 'px'); };
  const seat = () => { dress(spec, S[cur], true); loupe.hidden = true; lensed.style.visibility = 'hidden'; }; // 複本要藏起來，不然會蓋住真正那一頁的焦點框
  const unseat = () => { loupe.hidden = false; lensed.style.visibility = ''; };
  const pick = (i, animate) => {
    const old = cur, s = S[i]; cur = i; fetchFonts(s); say(s);
    if (animate && !calm.matches && old != null && !worn) { const g = loupe.cloneNode(true); g.removeAttribute('id'); g.classList.add('ghost'); g.tabIndex = -1; g.setAttribute('aria-hidden', 'true'); hero.append(g); const a = { ...P }, b = slotAt(old); g.animate([{ transform: `translate(${a.x}px,${a.y}px) scale(${a.r / 98})` }, { transform: `translate(${b.x}px,${b.y}px) scale(${b.r / 98})`, opacity: 1, offset: .85 }, { transform: `translate(${b.x}px,${b.y}px) scale(${b.r / 98})`, opacity: 0 }], { duration: 380, easing: 'cubic-bezier(.77,0,.175,1)' }).onfinish = () => g.remove(); }
    dress(lensed, s, worn); loupe.innerHTML = frame(s.minus, glass, 26);
    if (!animate) { place(home()); return; }
    place(slotAt(i)); if (worn) { unseat(); fly(full(), 620, seat); } else fly(home(), 520);
  };
  const setWorn = (on) => { worn = on; wearBtn.textContent = on ? '拿下來' : '戴上這片'; keep(); loupe.classList.toggle('busy', on); unseat(); if (on) { dress(lensed, S[cur], true); fly(full(), 620, seat); } else { dress(spec, null); place(full()); fly(home(), 520, () => dress(lensed, S[cur], false)); } };
  slots.addEventListener('change', (e) => pick(+e.target.value, true));
  slots.addEventListener('pointerover', (e) => { const i = e.target.closest('.slot')?.querySelector('input'); if (i) fetchFonts(S[i.value]); });
  wearBtn.addEventListener('click', () => setWorn(!worn));

  /* 拖曳與方向鍵。沒有移動就當成點底下的連結 */
  const drags = (el, get, move) => {
    let d = null;
    el.addEventListener('pointerdown', (e) => { if (d || e.button) return; const p = get(); d = { id: e.pointerId, dx: e.clientX - p.x, dy: e.clientY - p.y, sx: e.clientX, sy: e.clientY, far: false }; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', (e) => { if (!d || e.pointerId !== d.id) return; if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 5) d.far = true; if (d.far) move(e.clientX - d.dx, e.clientY - d.dy); });
    const drop = (e) => { if (!d || e.pointerId !== d.id) return; const far = d.far; d = null; if (far || e.type === 'pointercancel') return; el.classList.add('through'); const t = document.elementFromPoint(e.clientX, e.clientY)?.closest('a,button,label'); el.classList.remove('through'); t?.click(); };
    el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
    el.addEventListener('keydown', (e) => { const v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!v) return; e.preventDefault(); const p = get(); move(p.x + v[0] * 24, p.y + v[1] * 24); });
  };
  drags(loupe, () => P, (x, y) => { if (worn) return; land(); place({ x: Math.min(hero.clientWidth, Math.max(0, x)), y: Math.min(spec.clientHeight, Math.max(40, y)), r: rest().r }); moved = { x: P.x / hero.clientWidth, y: P.y / spec.clientHeight }; });

  const first = Math.max(0, S.findIndex(s => s.id === (new URLSearchParams(location.search).get('lens') || 'retro-pixel')));
  $$('input', slots)[first].checked = true; pick(first, false); { const s = $$('.slot', slots)[first]; slots.scrollLeft = s.offsetLeft - slots.offsetLeft - slots.clientWidth / 2 + 40; }
  /* 高密度資料那片：164 個 skill 的真實星數，對數座標，10 顆星以上才看得到長條 */
  { const bars = K.map((k, i) => { const h = Math.max(1, Math.log10(Math.max(1, k.stars)) * 20); return `<rect x='${i * 7}' y='${(110 - h).toFixed(1)}' width='5' height='${h.toFixed(1)}'/>`; }).join(''), svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${K.length * 7} 110' preserveAspectRatio='none' fill='${S.find(s => s.id === 'data-dense').t.accent}'>${bars}</svg>`;
    document.documentElement.style.setProperty('--stars', `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}")`); }
  const settle = () => { land(); if (worn) { hero.style.removeProperty('--mh'); place(full()); } else place(home()); };
  addEventListener('resize', settle); document.fonts.ready.then(settle);
  if (new URLSearchParams(location.search).has('wear')) { keep(); worn = true; wearBtn.textContent = '拿下來'; loupe.classList.add('busy'); dress(lensed, S[cur], true); seat(); place(full()); }

  /* 絨布：畫一小塊雜點重複鋪 */
  { const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'); let z = 7; const rnd = () => (z = z * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '0,0,0'},${rnd() * .055})`; g.fillRect(rnd() * 160, rnd() * 160, 1, 1 + rnd() * 2); } document.documentElement.style.setProperty('--felt', `url(${c.toDataURL()})`); }

  /* 盲選。a 是有裝好眼光的那份，at 是它放在第幾片 */
  const Q = [
    { k: 'run', at: 0, ask: '高雄的夜跑團要一頁網站，讓怕自己跑太慢的人也敢來。', name: '夜跑活動網站', v: [1, 1, 1], why: '有裝的那份，往下捲可以拉自己的配速，直接算出會晚幾分鐘到、有誰陪。' },
    { k: 'piano', at: 1, ask: '台中的鋼琴調音師要一頁網站，讓人約時間來看琴。', name: '鋼琴調音網站', v: [1, 0, 1], why: '有裝的那份，價格、時間、到府範圍第一個畫面就有。藝術指導選了另一份，因為把鋼琴畫成堆滿雜物的置物架，觀察更準。' },
    { k: 'guesthouse', at: 0, ask: '台東長濱的民宿要一頁網站，讓想放空的人來問房間。', name: '民宿網站', v: [0, 0, 1], why: '這題好眼光輸了。房價和人數第一個畫面就有，但另一份更讓人想去住。' },
    { k: 'vinyl', at: 1, ask: '台南的黑膠聆聽會要一頁網站，每週五在客廳，一次八張椅子。', name: '黑膠聆聽會網站', v: [1, 1, 1], why: '有裝的那份，椅子就是訂位表。不過有兩位評審嫌它沒問客人的聯絡方式。' }];
  const test = $('#test'), verdict = $('#verdict'), phone = matchMedia('(max-width: 640px)'), src = (q, side, m) => `site/img/${q.k}-${side === q.at ? 'a' : 'b'}${m ? '-m' : ''}.webp`; let qi = 0, mine = 0;
  const show = () => { const q = Q[qi]; test.classList.remove('done'); $('#qNo').textContent = `第 ${qi + 1} 題，共 ${Q.length} 題`; $('#qText').textContent = q.ask; [1, 2].forEach(n => { const im = $('#img' + n); im.src = src(q, n - 1); $('#src' + n).srcset = src(q, n - 1, true); im.alt = `第${'一二'[n - 1]}片：${q.name}的第一個畫面`; im.closest('.open').setAttribute('aria-label', '放大：' + im.alt); }); $$('.choose').forEach((b, i) => { b.removeAttribute('aria-disabled'); b.classList.remove('yours'); b.textContent = `第${'一二'[i]}片`; }); verdict.innerHTML = ''; if (Q[qi + 1]) [0, 1].forEach(s => { new Image().src = src(Q[qi + 1], s, phone.matches); }); };
  $$('.choose').forEach((b) => b.addEventListener('click', () => {
    if (test.classList.contains('done')) return; const q = Q[qi], side = +b.dataset.side, hit = side === q.at, n = q.v.reduce((a, c) => a + c, 0); mine += hit; test.classList.add('done');
    $$('.choose').forEach((c, i) => { c.setAttribute('aria-disabled', 'true'); c.classList.toggle('yours', i === side); c.textContent = i === q.at ? '這片有裝好眼光' : '這片沒裝'; });
    const last = qi === Q.length - 1;
    verdict.innerHTML = `<div><b class="head"><span>你選了${hit ? '有裝' : '沒裝'}的那片，</span><span>跟${n % 3 ? '多數' : '三位'} AI 評審${hit === n > 1 ? '一樣' : '不同'}</span></b><p>${q.why}</p></div><div><ul class="judges">${['一般使用者', '藝術指導', '前端審查'].map((j, i) => `<li><i class="dot ${q.v[i] ? 'on' : ''}"></i>${j}的角度：選${q.v[i] ? '有裝' : '沒裝'}的</li>`).join('')}</ul></div><p style="grid-column:1/-1">${last ? `<b class="head">四題裡，你有 ${mine} 次選了有裝的。</b>` : ''}<button type="button" class="btn" id="next">${last ? '從頭再選一次' : '換下一題'}</button></p>`;
    $('#next').addEventListener('click', () => { if (last) { qi = 0; mine = 0; } else qi++; show(); $('.choose').focus({ preventScroll: true }); if (test.getBoundingClientRect().top < 60) test.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); });
  }));
  $('#votes').innerHTML = [['夜市攤位記帳 App', 3], ['夜跑活動', 3], ['黑膠聆聽會', 3], ['鋼琴調音', 2], ['動物醫院看診畫面', 2], ['麵包店廚房看板', 2], ['民宿', 1]].map(([t, n]) => `<tr><th>${t}</th><td>${[0, 1, 2].map(i => `<i class="dot ${i < n ? 'on' : ''}"></i>`).join('')}</td><td>${n} 比 ${3 - n}</td></tr>`).join('');
  $('.votes').insertAdjacentHTML('beforebegin', '<p class="key" aria-hidden="true"><span><i class="dot on"></i>投給有裝的</span><span><i class="dot"></i>投給沒裝的</span></p>');

  /* 點圖放大 */
  { const z = $('#zoom'), im = $('img', z); $$('.open').forEach(b => { b.setAttribute('aria-label', '放大：' + $('img', b).alt); b.addEventListener('click', () => { const s = $('img', b); im.src = s.currentSrc || s.src; im.alt = s.alt; im.classList.toggle('wide', s.clientWidth > s.clientHeight); z.showModal(); }); }); z.addEventListener('click', () => z.close()); }

  /* 配鏡：依場景亮起要拿的那幾片。對照表在 references/picks.md、mobile.md、game.md、slides-video.md */
  const job = { 主導: '主導：定整體方向', 工藝: '工藝：做好一件事', 檢查: '檢查：做完挑毛病', 文案: '文案：改文字' }, note = { 'frontend-design': '定下整體的設計方向，避開一看就是 AI 做的樣子。', 'speak-human-tw': '檢查文案有沒有 AI 腔、中國用語和半形標點。' };
  const sc = [['這個網站', ['frontend-design', 'speak-human-tw']], ['沒有官網的小店', ['gmap-landing-page', 'emil-design-eng', 'web-design-guidelines']], ['後台與報表', ['interface-design', 'dashboard-design', 'impeccable']], ['Expo 手機 App', ['mobile-design', 'expo-native-ui', 'animate-expo']], ['比賽簡報', ['slides-tw']], ['產品發表影片', ['cinetic']], ['瀏覽器小遊戲', ['indie-game-art', 'game-feel', 'web-game-playtest']]];
  const by = Object.fromEntries(K.map(k => [k.id, k])), star = (n) => n >= 10000 ? (n / 10000).toFixed(n >= 100000 ? 0 : 1).replace('.0', '') + ' 萬' : n.toLocaleString('en-US');
  const deal = K.map((k, i) => ({ k, o: (i * 61 + 40) % K.length })).sort((a, b) => a.o - b.o).map(x => x.k);
  $('#field').innerHTML = deal.map(k => `<i title="${k.id}" data-id="${k.id}"></i>`).join('');
  $('#scenes').innerHTML = sc.map(([t], i) => `<label><input type="radio" name="scene" value="${i}" ${i ? '' : 'checked'}><span>${t}</span></label>`).join('');
  const light = (i) => { const ids = sc[i][1]; $$('#field i').forEach(e => { const at = ids.indexOf(e.dataset.id); e.classList.toggle('on', at >= 0); e.textContent = at >= 0 ? at + 1 : ''; }); $('#picked').innerHTML = ids.map(id => { const k = by[id]; return `<li><span>${job[id === 'speak-human-tw' ? '文案' : k.role]}</span><b>${id}</b><span class="meta"><span>${k.lang}</span><span>★ ${star(k.stars)}${k.mixed ? '（整個倉庫）' : ''}</span></span><p>${note[id] || k.when.split('。')[0] + '。'}</p></li>`; }).join(''); };
  $('#scenes').addEventListener('change', e => light(+e.target.value)); light(0);
  $('#all').addEventListener('toggle', () => { const l = $('#list'); if (!l.children.length) l.innerHTML = K.map(k => `<li><a href="https://github.com/${k.repo}">${k.id}</a><span class="meta">${[k.role, k.lang, '★ ' + star(k.stars)].filter(Boolean).map(t => `<span>${t}</span>`).join('')}</span></li>`).join(''); });

  /* 試戴：鏡片裡是修好之後的截圖 */
  { const box = $('#peek'), after = $('.after', box), l = document.createElement('button'); l.type = 'button'; l.className = 'loupe'; l.setAttribute('aria-label', '鏡片。拖著走，或用方向鍵移動，看修好之後的樣子'); l.innerHTML = frame(false, glass, 26); box.append(l); const cap = document.createElement('span'); cap.className = 'tag good'; cap.textContent = '修好之後'; cap.setAttribute('aria-hidden', 'true'); box.append(cap); let p = { x: .4, y: .29 };
    const put = () => { const w = box.clientWidth, h = box.clientHeight, r = w * .18; cap.style.setProperty('--rr', r * 1.22 + 'px'); cap.classList.toggle('flip', p.x > .7); for (const e of [after, l, cap]) { e.style.setProperty('--x', p.x * w + 'px'); e.style.setProperty('--y', p.y * h + 'px'); } after.style.setProperty('--r', r * .985 + 'px'); l.style.setProperty('--k', r / 98); };
    drags(l, () => ({ x: p.x * box.clientWidth, y: p.y * box.clientHeight }), (x, y) => { p = { x: Math.min(1, Math.max(0, x / box.clientWidth)), y: Math.min(1, Math.max(0, y / box.clientHeight)) }; put(); }); put(); addEventListener('resize', put); }

  /* 處方 */
  const G = 'https://github.com/and910805/haoyanguang.git', val = (n) => $(`input[name=${n}]:checked`).value;
  const write = () => { const t = val('tool'), win = val('os') === 'win', d = t === 'codex' ? '.agents' : '.claude'; $('#cmd').hidden = $('#osSet').hidden = t === 'app'; $('#file').hidden = t !== 'app'; $('#cmdHow').textContent = win ? '在 PowerShell 貼上：' : '在終端機貼上：';
    $('#code').textContent = win ? `git clone ${G}\nmkdir -Force "$HOME\\${d}\\skills"\ncp -r -Force haoyanguang\\aesthetic-director "$HOME\\${d}\\skills"` : `git clone ${G}\nmkdir -p ~/${d}/skills\ncp -R haoyanguang/aesthetic-director ~/${d}/skills/`; $('#copy').textContent = '複製指令'; };
  if (!/Win/.test(navigator.userAgent)) $('input[name=os][value=mac]').checked = true;
  $('.order').addEventListener('change', write); write();
  $('#copy').addEventListener('click', async () => { const b = $('#copy'); try { await navigator.clipboard.writeText($('#code').textContent); b.textContent = '已複製'; } catch { getSelection().selectAllChildren($('#code')); b.textContent = '已選取，按 Ctrl+C 複製'; } setTimeout(() => { b.textContent = '複製指令'; }, 2400); });

  /* 首屏的按鈕離開畫面後，固定列才出現；看得到處方時收起來 */
  { const seen = { cta: true, rx: false }, io = new IntersectionObserver((es) => { es.forEach(e => { seen[e.target.id === 'install' ? 'rx' : 'cta'] = e.isIntersecting || (e.target.id !== 'install' && e.boundingClientRect.top > 0); }); $('#dock').classList.toggle('show', !seen.cta && !seen.rx); }); io.observe($('.cta', spec)); io.observe($('#install')); }
})();
