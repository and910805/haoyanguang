// 視力表換鏡片。滑鼠：滑過就換、點下去開網站。觸控：點一下捲到那一件
const D = JSON.parse(document.getElementById('data').textContent), $ = (s) => document.querySelector(s), chart = $('#chart'), lens = $('#lens'), glass = lens.querySelector('.glass');
const hover = matchMedia('(hover: hover) and (min-width: 901px)'), still = matchMedia('(prefers-reduced-motion: reduce)');
let now = lens.getAttribute('href').replace('/', ''), turn = 0, timer = 0, loaded = false;
const load = () => { if (loaded) return; loaded = true; for (const k in D) new Image().src = `img/${k}.webp`; };
async function put(k) {
  if (k === now) return; now = k; const d = D[k], img = new Image(); img.alt = ''; img.src = `img/${k}.webp`; img.style.objectPosition = d.x + '% 50%';
  chart.querySelectorAll('a').forEach((a) => a.classList.toggle('on', a.dataset.k === k));
  $('#kind').textContent = d.k; $('#name').textContent = d.n; $('#made').textContent = d.m; lens.href = $('#go').href = k + '/'; lens.setAttribute('aria-label', '打開' + d.n);
  await img.decode().catch(() => {}); if (now !== k) return;
  if (still.matches) { glass.replaceChildren(img); return; }
  // 舊的那片轉開，新的從模糊對到清楚
  img.className = 'in'; glass.append(img); turn += 30; lens.style.setProperty('--turn', turn + 'deg');
  clearTimeout(timer); timer = setTimeout(() => { glass.replaceChildren(img); img.className = ''; }, 460);
}
chart.addEventListener('pointerenter', load, { once: true });
for (const e of ['pointerover', 'focusin']) chart.addEventListener(e, (ev) => { const a = ev.target.closest('a'); if (a && hover.matches && ev.pointerType !== 'touch') put(a.dataset.k); });
chart.addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a || hover.matches || e.metaKey || e.ctrlKey) return; const t = document.getElementById(a.dataset.k); if (!t) return; e.preventDefault(); history.pushState(null, '', '#' + a.dataset.k); t.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' }); t.querySelector('h3 a').focus({ preventScroll: true }); });
