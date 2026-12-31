// 每一件示範作品左邊緣的小籤：一開始展開說明「店家是虛構的」，四秒後縮成一條細籤。
// 放在自己的 shadow root，不影響那一頁的樣式；碰到、按 Tab 選到時會再展開。
// 停在哪個高度由它自己找：量左邊緣哪一段壓到的按鈕和文字最少，就停在那裡。
(() => {
  const H = 44, W = 190, h = document.createElement('div'), r = h.attachShadow({ mode: 'open' });
  h.style.cssText = 'all:initial;position:fixed;left:0;z-index:2147483000;visibility:hidden';
  r.innerHTML = `<style>
    a { position: relative; display: flex; align-items: center; height: ${H}px; max-width: 22px; box-sizing: border-box; overflow: hidden; white-space: nowrap; text-decoration: none; touch-action: manipulation;
      font: 14px/20px "PingFang TC", "Microsoft JhengHei", system-ui, sans-serif; color: #E9EAE6; background: #16181A; border-radius: 0 6px 6px 0; box-shadow: 0 0 0 1px rgba(233,234,230,.32); transition: max-width .32s cubic-bezier(.2,.8,.2,1) }
    i { flex: none; width: 22px; text-align: center; font-style: normal } b { font-weight: 700; margin: 0 10px 0 4px } span { color: #C3C6C0; margin-right: 14px }
    @media (max-width: 700px) { a:not(.open):not(:focus-visible) { max-width: 12px } a:not(.open):not(:focus-visible) i { width: 12px; font-size: 12px } }
    @media (hover: hover) { a:hover { max-width: 260px !important; background: #17352F } a:hover i { width: 22px !important } }
    a:focus-visible, a.open { max-width: 260px } a:focus-visible { outline: 2px solid #E9EAE6; outline-offset: -4px }
    @media (prefers-reduced-motion: reduce) { a { transition: none } } @media print { a { display: none } }
  </style><a class="open" href="../" aria-label="回示範頁。這家店是虛構的"><i>←</i><b>回示範頁</b><span>店家是虛構的</span></a>`;
  // 位置由瀏覽器排好版之後交過來（IntersectionObserver），不自己去量，免得逼整頁重排；只有真的靠左的字才再細量
  const place = then => {
    const tap = new Set(document.querySelectorAll('a,button,input,select,textarea,summary,label,[role=button],[role=slider],[tabindex]')), words = new Map();
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), g = document.createRange(); let n = 0;
    while (w.nextNode() && n++ < 4000) { const d = w.currentNode, p = d.parentElement; if (d.data.trim()) words.has(p) ? words.get(p).push(d) : words.set(p, [d]); }
    const io = new IntersectionObserver(list => {
      io.disconnect();
      const vh = innerHeight, hard = [], soft = [], near = b => b.width > 0 && b.height > 0 && b.left < W + 6 && b.right > 0 && b.bottom > 0 && b.top < vh;
      for (const { target: e, boundingClientRect: b } of list) {
        if (!near(b)) continue;
        if (tap.has(e) && b.width * b.height < innerWidth * vh * .4 && getComputedStyle(e).visibility !== 'hidden') hard.push(b);
        for (const d of words.get(e) || []) { g.selectNodeContents(d); for (const c of g.getClientRects()) if (near(c)) soft.push(c); }
      }
      let best = 0, low = Infinity; const hit = (L, y, x) => L.reduce((s, b) => s + Math.max(0, Math.min(b.right, x) - Math.max(b.left, 0)) * Math.max(0, Math.min(b.bottom, y + H + 3) - Math.max(b.top, y - 3)), 0);
      // 按鈕最不能壓，再來是縮起後會一直壓著的字，最後才是展開那四秒的字；差不多時偏下方
      for (let y = vh - H - 8; y >= 8; y -= 6) { const s = hit(hard, y, W) * 6 + hit(soft, y, 24) * 8 + hit(soft, y, W) + (vh - y) * .6; if (s < low) { low = s; best = y; } }
      h.style.top = best + 'px'; h.style.visibility = 'visible'; then?.();
    });
    for (const e of new Set([...tap, ...words.keys()])) io.observe(e);
  };
  let t = 0, last = '';
  const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 1500 }) : setTimeout;
  const go = () => { document.body.append(h); setTimeout(() => idle(() => { last = innerWidth + 'x' + innerHeight; place(() => setTimeout(() => r.querySelector('a').classList.remove('open'), 4000)); }), 700); };
  document.readyState === 'complete' ? go() : addEventListener('load', go);
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { const k = innerWidth + 'x' + innerHeight; if (k !== last && scrollY < 40) place(); else h.style.top = Math.min(parseFloat(h.style.top) || 0, innerHeight - H - 8) + 'px'; last = k; }, 200); });
})();
