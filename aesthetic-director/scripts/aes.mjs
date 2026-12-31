#!/usr/bin/env node
// 美感總監查詢工具。零依賴，Node 18+。用法：node aes.mjs help
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const load = f => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
const tryLoad = (f, d) => { try { return load(f); } catch { return d; } };

const [cmd = 'help', ...rest] = process.argv.slice(2);
const opt = {}, words = [];
for (let i = 0; i < rest.length; i++) {
  if (rest[i].startsWith('--')) {
    const k = rest[i].slice(2); if (!/^(surface|fw|lib|style|kind|not|n|role|topic|lang|brief|all)$/.test(k)) { console.error(`沒有 --${k} 這個選項。執行 help 看每個指令可用的選項`); process.exit(1); }
    opt[k] = rest[i + 1] && !rest[i + 1].startsWith('--') ? rest[++i] : true;
  } else words.push(rest[i]);
}
const query = words.join(' ').trim();
const die = m => { console.error(m); process.exit(1); };

// 中文描述 → 元件庫實際使用的英文詞
const SYN = {
  '液態金屬': 'metal metallic chrome', '液態': 'liquid', '金屬': 'metal chrome metallic', '粒子': 'particle particles', '果凍': 'gooey jelly squish', '融合': 'gooey morph',
  '打字': 'typing typewriter type', '跑馬燈': 'marquee ticker', '背景': 'background', '游標': 'cursor', '滑鼠': 'cursor pointer mouse', '文字': 'text',
  '標題': 'heading headline text', '磁吸': 'magnetic magnet', '玻璃': 'glass', '捲動': 'scroll', '滾動': 'scroll', '數字': 'number counter', '圖表': 'chart',
  '按鈕': 'button', '質感': 'texture material', '木紋': 'wood grain', '發光': 'glow', '懸停': 'hover', '卡片': 'card', '光束': 'beam', '邊框': 'border', '極光': 'aurora', '星空': 'stars', '漸層': 'gradient', '波浪': 'wave waves', '翻轉': 'flip',
  '輪播': 'carousel', '導覽': 'navbar navigation nav', '選單': 'menu dropdown nav', '側欄': 'sidebar', '表格': 'table', '看板': 'kanban', '甘特': 'gantt', '行事曆': 'calendar',
  '時間軸': 'timeline', '上傳': 'upload', '載入': 'loader loading', '骨架': 'skeleton', '首屏': 'hero', '主視覺': 'hero', '定價': 'pricing', '頁尾': 'footer', '見證': 'testimonial',
  '地球': 'globe', '地圖': 'map', '像素': 'pixel 8-bit', '故障': 'glitch', '模糊': 'blur', '視差': 'parallax', '拖曳': 'drag draggable', '抽屜': 'drawer sheet', '彈窗': 'dialog modal',
  '通知': 'toast notification', '開關': 'switch toggle', '分頁': 'tabs', '便當': 'bento', '聊天': 'chat message', '語音': 'voice audio', '思考': 'thinking reasoning', '熱圖': 'heatmap',
  '手繪': 'doodle scribble hand-drawn', '螢光筆': 'highlighter highlight', '印章': 'stamp', '噪點': 'noise grain', '半色調': 'halftone', '立體': '3d', '流體': 'fluid liquid', '問答': 'faq accordion',
  '泡泡': 'bubble bubbles', '選擇器': 'picker select', '評論': 'comment review testimonial', '樹狀': 'tree', '圓餅圖': 'pie donut', '折線圖': 'line-chart chart', '長條圖': 'bar-chart chart', '雨滴': 'rain', '煙火': 'fireworks firework', '輸入框': 'input', '對話框': 'dialog modal', '手風琴': 'accordion', '頁籤': 'tabs', '日期': 'date calendar', '評分': 'rating star', '搜尋': 'search command', '標籤': 'badge tag label', '進度條': 'progress', '進度': 'progress', '日期選擇': 'date-picker calendar', '選擇': 'select picker', '絲綢': 'silk', '布料': 'cloth fabric silk', '倒數': 'countdown timer', '提示': 'tooltip', '下拉': 'select dropdown combobox', '清單': 'list', '列表': 'list', '麵包屑': 'breadcrumb', '折線': 'line-chart line', '長條': 'bar-chart bar', '圓餅': 'pie-chart pie donut', '彩帶': 'confetti', '水波': 'ripple', '霓虹': 'neon glow', '光暈': 'glow', '陰影': 'shadow', '燈箱': 'lightbox', '滑桿': 'slider', '輸入': 'input', '驗證碼': 'otp', '對比': 'compare comparison', '比較': 'compare comparison', '跟隨': 'follow cursor', '旋轉': 'rotate spin', '雪': 'snow', '火': 'fire flame', '煙': 'smoke', '紙': 'paper', '碎': 'shatter dissolve', '溶解': 'dissolve', '掃描': 'scan', '網格': 'grid', '點陣': 'dot dither', '客戶商標': 'logo logos', '品牌牆': 'logo logos', '程式碼': 'code', '終端機': 'terminal', '手機': 'phone iphone mockup', '瀏覽器': 'browser safari mockup',
  '步驟': 'stepper steps', '圖示': 'icon', '頭像': 'avatar', '圖片': 'image', '影片': 'video', '展開': 'expand reveal', '揭露': 'reveal', '變形': 'morph', '表單': 'form', '登入': 'login sign-in auth'
};
function terms(q) {
  let s = q.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase(); const out = []; // GradualBlur 也要找得到
  for (const [zh, en] of Object.entries(SYN).sort((a, b) => b[0].length - a[0].length))
    if (s.includes(zh)) { out.push(Object.assign(en.split(' '), { zh })); s = s.replaceAll(zh, ' '); }
  for (const w of s.split(/[^a-z0-9-]+/).filter(w => w.length > 1)) out.push([w]);
  // 對照表沒有的中文，只要元件庫的中文說明裡有，就直接比對說明
  const goods = load('libraries.json').libraries.map(l => l.good).join('\n'); let unknown = '';
  for (const w of s.match(/[\u4e00-\u9fff]+/g) || []) if (w.length > 1 && goods.includes(w)) out.push(Object.assign([], { zh: w })); else unknown += w;
  return { groups: out, unknown };
}
const split = n => n.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[-_/]/g, ' ').toLowerCase();
const hasWord = (text, w) => new RegExp(`(^|[^a-z0-9])${w.replace(/[^a-z0-9-]/g, '')}(s|es|ed|ing)?($|[^a-z0-9])`).test(text);
function score(name, desc, groups, partial) {
  let total = 0, hit = 0; const n = split(name), d = (desc || '').toLowerCase();
  for (const g of groups) {
    let best = 0;
    g.forEach((w, i) => { const v = hasWord(n, w) ? 6 : new RegExp(`(^|\\s)${w.replace(/[^a-z0-9 -]/g, '')}`).test(n) ? 4 : w.length > 3 && new RegExp(`[^s\\s]${w.replace(/[^a-z0-9 -]/g, '')}`).test(n) ? 2.5 : hasWord(d, w) ? 2 : 0; best = Math.max(best, v ? v - i * 0.2 : 0); }); if (!best && g.zh && d.includes(g.zh)) best = 2;
    if (best) hit++; total += best;
  }
  return hit === groups.length ? total : hit && partial ? total * 0.1 : 0;
}

const meta = tryLoad('meta.json', { repos: {}, registries: {} });
const starText = r => { const m = meta.repos?.[r]; return m ? `★${m.stars >= 1000 ? (m.stars / 1000).toFixed(m.stars < 10000 ? 1 : 0) + 'k' : m.stars}，更新 ${m.pushed}，${m.license || '授權未標示'}` : ''; };
const installSkill = s => s.install || (s.skill ? `npx skills add ${s.repo} --skill ${s.skill}` : `npx skills add ${s.repo} --list`);
const FW = { rn: 'react-native', expo: 'react-native', next: 'react', nextjs: 'react', nuxt: 'vue', sveltekit: 'svelte', astro: 'html', 'html/js': 'html', 'swiftui/uikit': 'swiftui', ios: 'swiftui', android: 'compose', kmp: 'compose', phaser: 'html', threejs: 'html', three: 'html', wpf: 'windows', winui: 'windows', avalonia: 'windows', tui: 'terminal', cli: 'terminal' };
const FWS = ['react', 'vue', 'svelte', 'solid', 'angular', 'html', 'react-native', 'flutter', 'swiftui', 'remotion', 'compose', 'windows', 'rust', 'terminal', 'godot', 'unity', 'unreal'];
const onFw = (l, fw, kind) => l.fw.includes(fw) || (l.fw.includes('any') && (kind || ['godot', 'unity', 'unreal'].includes(fw))); // 素材、字型、圖庫不分框架，指定類別時才列
const fwOf = v => { const f = FW[String(v).toLowerCase()] || String(v).toLowerCase(); if (!FWS.includes(f)) die(`元件目錄沒有「${v}」。--fw 可用：${FWS.join(' ')}`); return f; };

const commands = {
  help() {
    console.log(`美感總監查詢工具
  detect [資料夾]                      偵測專案技術棧、既有設計檔、已安裝的 skill
  styles [--surface website]           列出風格（website app mobile game slides video graphics）
  style <id> [id…] [--surface mobile]  看風格的完整規格，可以一次列幾個來比
  find <關鍵字> [--fw react] [--lib id] [--style id] [--kind effects] [--not blur,glow] [--n 12]
                                       跨元件庫找元件，中英文皆可，例：find "液態金屬 按鈕"
  libs [--fw vue] [--kind charts]      列出元件庫
  skills [--surface mobile] [--role lead] [--topic motion] [--lang 繁中] [--fw expo] [--brief] [--all]
                                       列出第三方 skill 與安裝指令，星數高的在前；--lang 篩選 skill 本身用哪種語言寫
  skill <名稱> [名稱…]                 看 skill 的作者、授權、注意事項與指令，可以一次看幾個
  wide <關鍵字> [--n 8]                連網查更大的公開索引（內建目錄找不到時才用）`);
  },

  detect() {
    let dir = path.resolve(words[0] || '.'); if (!fs.existsSync(dir)) die(`找不到資料夾：${dir}`); if (!fs.statSync(dir).isDirectory()) dir = path.dirname(dir); // 給了檔案就看它所在的資料夾
    const has = f => fs.existsSync(path.join(dir, f)); const files = fs.readdirSync(dir);
    const out = { framework: null, styling: [], motion: [], base: [], designFiles: [] };
    if (has('package.json')) {
      let p = {}; try { p = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8').replace(/^\uFEFF/, '')) || {}; } catch { console.log('package.json 無法解析'); }
      const d = { ...p.dependencies, ...p.devDependencies };
      out.framework = [['expo', 'react-native (Expo)'], ['react-native', 'react-native'], ['remotion', 'remotion'], ['next', 'react (Next.js)'], ['nuxt', 'vue (Nuxt)'], ['@sveltejs/kit', 'svelte (SvelteKit)'], ['@angular/core', 'angular'], ['solid-js', 'solid'], ['vue', 'vue'], ['svelte', 'svelte'], ['astro', 'astro'], ['react', 'react']].find(([k]) => d[k])?.[1] || 'html/js';
      out.styling = ['tailwindcss', 'nativewind', 'styled-components', '@emotion/react', 'sass', 'daisyui'].filter(k => d[k]).map(k => `${k}@${d[k]}`);
      out.motion = ['motion', 'framer-motion', 'gsap', 'animejs', 'lenis', 'three', '@react-three/fiber', 'phaser', 'pixi.js', 'react-native-reanimated', 'lottie-web'].filter(k => d[k]);
      out.base = ['@mui/material', 'antd', '@chakra-ui/react', '@heroui/react', '@mantine/core', 'element-plus', 'vuetify', '@radix-ui/react-slot', '@base-ui-components/react', '@base-ui/react'].filter(k => d[k]);
    } else if (has('pubspec.yaml')) out.framework = 'flutter';
    else if (files.some(f => /\.(xcodeproj|xcworkspace)$/.test(f)) || has('Package.swift')) out.framework = 'swiftui/uikit';
    else if (has('build.gradle') || has('build.gradle.kts')) out.framework = 'android';
    else if (files.some(f => f.endsWith('.html'))) out.framework = 'html';
    const engine = has('project.godot') ? 'godot' : has('ProjectSettings/ProjectVersion.txt') || (has('ProjectSettings') && has('Assets')) ? 'unity' : files.some(f => f.endsWith('.uproject')) ? 'unreal' : null; if (engine) out.framework = engine;
    if (has('components.json')) out.base.push('shadcn (components.json)');
    const real = new Set(fs.readdirSync(dir)); out.designFiles = [...['DESIGN.md', 'design.md'].filter(f => real.has(f)), ...['docs/DESIGN.md', 'PRODUCT.md', '.interface-design/system.md', 'tokens.json', 'tailwind.config.js', 'tailwind.config.ts', 'src/theme.ts'].filter(has)];
    const mono = out.framework === 'html/js' && (has('pnpm-workspace.yaml') || (() => { try { return !!JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8').replace(/^\uFEFF/, '')).workspaces; } catch { return false; } })());
    if (mono) { const subs = ['apps', 'packages'].flatMap(g => { try { return fs.readdirSync(path.join(dir, g)).filter(e => has(`${g}/${e}/package.json`)).map(e => `${g}/${e}`); } catch { return []; } }); console.log(`這是 monorepo 根目錄，下面的結果不準，請對子專案再執行一次 detect：${subs.join('、') || '（找不到 apps 或 packages）'}`); }
    console.log(`技術棧：${out.framework === 'astro' ? 'astro（查元件用 --fw html；有裝 React、Vue、Svelte 整合就改用該框架）' : out.framework || '未知（空資料夾或新專案）'}`);
    for (const [k, l] of [['styling', '樣式'], ['base', '基底元件'], ['motion', '動畫與遊戲引擎']]) if (out[k].length) console.log(`${l}：${out[k].join('、')}`);
    const css = ['app/globals.css', 'src/app/globals.css', 'src/index.css', 'src/style.css', 'src/app.css', 'src/styles/globals.css', 'src/styles/global.css', 'app/assets/css/main.css', 'assets/css/main.css', 'global.css'];
    try { const c = JSON.parse(fs.readFileSync(path.join(dir, 'components.json'), 'utf8')).tailwind?.css; if (c) css.unshift(c); } catch {}
    const vars = [...new Set(css.map(f => path.posix.normalize(f)))].filter(f => has(f) && /(@theme|:root)[^{]*\{[^}]*--[\w-]+\s*:/.test(fs.readFileSync(path.join(dir, f), 'utf8'))).concat(['constants/Colors.ts', 'constants/theme.ts', 'src/constants/theme.ts'].filter(has));
    console.log(`設計檔：${[...new Set(out.designFiles)].join('、') || '沒有找到常見檔名'}`);
    if (vars.length) console.log(`樣式變數：${vars.join('、')}（打開看，除非還是範本預設值，否則就是既有的設計）`);
    if (has('package.json') && !has('components.json') && /react|vue|svelte/.test(out.framework || '') && !/native/.test(out.framework)) console.log('shadcn：沒有 components.json，find 給的 npx shadcn add 不能直接用');
    const home = os.homedir(), names = new Map(), known = new Set(load('skills.json').skills.map(s => s.skill).filter(Boolean));
    for (const r of [path.join(dir, '.claude/skills'), path.join(dir, '.agents/skills'), path.join(home, '.claude/skills'), path.join(home, '.agents/skills'), path.join(home, '.codex/skills')])
      try { for (const e of fs.readdirSync(r)) if (fs.existsSync(path.join(r, e, 'SKILL.md'))) if (!names.has(e)) names.set(e, r.replace(home, '~').replaceAll('\\', '/')); } catch {}
    console.log(`已安裝且在目錄內的 skill：${[...names].filter(([n]) => known.has(n)).map(([n, r]) => `${n}（${r}）`).join('、') || '無'}（外掛形式安裝的不會列在這裡，以你可用的 skill 清單為準）`);
  },

  styles() {
    const all = load('styles.json').styles.filter(s => !opt.surface || s.surfaces.includes(opt.surface));
    if (!all.length) die('沒有符合的風格。surface 可用：website app mobile game slides video graphics。桌面軟體用 app，電子郵件與印刷用 graphics');
    let fam = ''; for (const s of [...all].sort((a, b) => a.family.localeCompare(b.family, 'zh-Hant'))) {
      if (s.family !== fam) console.log(`\n【${fam = s.family}】`);
      console.log(`${s.id}｜${s.zh}｜${s.line}\n    適合：${s.fits.join('、')}　避免：${s.avoid.join('、')}`);
    }
  },

  style() {
    const all = load('styles.json').styles, one = all.find(x => x.id === query || x.zh === query), ids = one ? [one.id] : words; if (!ids.length) die('要給風格 id，先執行 styles 看清單');
    ids.forEach((w, i) => { const s = all.find(x => x.id === w || x.zh === w); if (!s) die(`沒有「${w}」。先執行 styles 看清單`); if (i) console.log('\n────────\n'); commands.oneStyle(s); });
  },

  oneStyle(s) {
    const libs = load('libraries.json').libraries, t = s.tokens;
    console.log(`${s.zh}（${s.id}）— ${s.line}\n適合：${s.fits.join('、')}\n避免：${s.avoid.join('、')}
招牌記憶點：${s.signature}\n動態強度：${s.motion}\n陷阱：${s.traps}\n
:root {\n  --bg: ${t.bg}; --surface: ${t.surface}; --text: ${t.text}; --muted: ${t.muted};\n  --accent: ${t.accent}; --on-accent: ${t.onAccent}; --border: ${t.border};\n  --radius: ${t.radius}; --border-width: ${t.borderWidth}; --shadow: ${t.shadow};\n  --font-display: "${s.fonts.display}", "${s.fonts.zhDisplay}", sans-serif; /* 粗細 ${s.fonts.weight}；字體沒有這個粗細時用它有的，每款字分開一條 <link> */\n  --font-body: "${s.fonts.body}", "${s.fonts.zhBody}", sans-serif;\n}\n`);
    if (opt.surface === 'mobile') console.log('下列元件庫多為網頁用；手機 App 用 libs --fw expo（或 flutter、swiftui）查。');
    if (s.use.skill) console.log(`建議 skill：${s.use.skill}`);
    console.log('建議元件庫：'); for (const id of s.use.libs) { const l = libs.find(x => x.id === id); if (l) console.log(`  ${l.name}（${l.fw.join('/')}）— ${l.good}　${l.url}`); }
    console.log(`查元件：${s.use.find.map(f => `find "${f}"`).join('、')}`);
  },

  find() {
    if (!query) die('要給關鍵字，例：find "文字 揭露"');
    const { groups, unknown } = terms(query); if (!groups.length) die(`看不懂「${query}」，改用英文關鍵字試試`);
    const L = load('libraries.json').libraries, C = tryLoad('components.json', { items: {} }).items, fw = opt.lib && !opt.fw ? null : fwOf(opt.fw || 'react'), n = +opt.n || 12;
    const styleLibs = opt.style ? load('styles.json').styles.find(s => s.id === opt.style)?.use.libs || [] : [];
    if (opt.lib) { const k = v => String(v).toLowerCase().replace(/[^a-z0-9]/g, ''); opt.lib = L.find(l => k(l.id) === k(opt.lib) || k(l.name) === k(opt.lib))?.id || die(`沒有「${opt.lib}」這個元件庫，執行 libs 看清單`); }
    const pick = L.filter(l => (!fw || onFw(l, fw, opt.kind)) && (!opt.lib || l.id === opt.lib) && (!opt.kind || l.kind === opt.kind));
    if (!pick.length) die(`沒有符合條件的元件庫${opt.kind ? `。--kind 可用：${[...new Set(L.map(l => l.kind))].join(' ')}` : ''}`);
    const not = typeof opt.not === 'string' && new RegExp(opt.not.split(',').map(s => s.trim().replace(/[^\w\u4e00-\u9fff-]/g, '')).filter(Boolean).join('|'), 'i'), res = [], collect = partial => { for (const l of pick) {
      for (let [name, desc] of C[l.id] || []) { if (l.fwSuffix) { if (!name.endsWith('-react')) continue; name = name.replace(/react$/, fw || 'react'); desc = (desc || '').replace(/ \(React\)/, ''); } if (not && not.test(name + ' ' + desc)) continue; const v = score(name, desc, groups, partial); if (v) res.push({ l, name, desc, v: v + l.weight * 0.8 - (meta.registries?.[l.registry]?.status === 'degraded' ? 1 : 0) + (styleLibs.includes(l.id) || l.styles?.includes(opt.style) ? 3 : 0) }); }
      if (!C[l.id]) { const v = score(l.name, l.good + ' ' + (l.install || ''), groups); if (v) res.push({ l, name: null, desc: l.good, v: v + l.weight }); }
    } };
    collect(false); const full = res.length;
    if (full < 3 && groups.length > 1) { res.length = 0; collect(true); if (res.length) console.log(`（完全符合只有 ${full} 筆，以下包含部分符合）`); }
    res.sort((a, b) => b.v - a.v); const per = {}, top = [];
    for (const r of res) { per[r.l.id] = (per[r.l.id] || 0) + 1; if (per[r.l.id] <= (opt.lib ? 99 : 3)) top.push(r); if (top.length >= n) break; }
    if (!opt.fw && !opt.lib) console.log('（未指定 --fw，以 React 查詢）');
    if (unknown) console.log(`（「${unknown}」沒有對照到，下面只用其餘 ${groups.length} 個詞比對，可改用英文再查一次）`);
    if (!top.length) return console.log(`內建索引沒有「${query}」。減少關鍵字、換同義詞，或執行 wide "${query}" 連網查`);
    for (const r of top) {
      const h = meta.registries?.[r.l.registry]?.status, lic = r.l.license_note || meta.repos?.[r.l.repo]?.license, byFw = r.l.itemInstallBy?.[fw], by = byFw && (r.name || !byFw.includes('{name}')) ? byFw : null, cmd = by ? by.replace('{name}', r.name) : !r.name ? r.l.install || r.l.url : r.l.itemInstall ? r.l.itemInstall.replace('{name}', r.name) : `npx shadcn@latest add ${r.l.registry}/${r.name}`;
      const wrong = fw && !['react', 'remotion'].includes(fw) && !r.l.fwSuffix && !by && /react/i.test(cmd.replace('react-native', ''));
      console.log(`${r.l.name}（${r.l.url}）/ ${r.name || '整個套件'}${h && h !== 'healthy' ? `　⚠ ${h}` : ''}${lic ? `　授權：${lic}` : ''}\n    ${r.desc || '（無說明，安裝前先看官網示範）'}\n    ${wrong ? `目錄只有 React 版的安裝指令，${fw} 版的套件名稱到官網查：${r.l.url}` : cmd}`);
    }
    console.log(`\n共 ${res.length} 筆符合，顯示 ${top.length} 筆（每個庫最多 3 筆）。⚠ 表示 shadcn 官方健康檢查異常，可能裝不起來。安裝前先到官網看實際效果與授權。`);
  },

  libs() {
    const fw = opt.fw && fwOf(opt.fw), L = load('libraries.json'), C = tryLoad('components.json', { items: {} }).items;
    const show = L.libraries.filter(l => (!fw || onFw(l, fw, opt.kind)) && (!opt.kind || l.kind === opt.kind)).sort((x, y) => x.fw.includes('any') - y.fw.includes('any')); if (!show.length) die(`沒有符合的元件庫。--kind 可用：${[...new Set(L.libraries.filter(l => !fw || onFw(l, fw, true)).map(l => l.kind))].join(' ')}`);
    for (const l of show) console.log(`${l.name}（${l.id}，${l.kind}，${l.fw.join('/')}${C[l.id] ? `，${C[l.id].length} 個元件` : ''}）${l.good}\n    ${l.url}　${l.repo ? starText(l.repo) : ''}${l.license_note ? `\n    授權：${l.license_note}` : ''}`);
    if (!opt.fw && !opt.kind) { console.log('\n更大的索引：'); for (const h of L.hubs) console.log(`${h.name}　${h.url}\n    ${h.good}`); }
  },

  skills() {
    const LANG = { 'zh-hant': 'zh-Hant', 'zh-tw': 'zh-Hant', tw: 'zh-Hant', '繁中': 'zh-Hant', '繁體': 'zh-Hant', '繁體中文': 'zh-Hant', 'zh-hans': 'zh-Hans', 'zh-cn': 'zh-Hans', '簡中': 'zh-Hans', '簡體': 'zh-Hans', '簡體中文': 'zh-Hans', en: 'en', '英文': 'en', ja: 'ja', '日文': 'ja', zh: 'zh', '中文': 'zh' };
    const want = opt.lang && (LANG[String(opt.lang).toLowerCase()] || die('--lang 可用：zh-Hant（繁中）、zh-Hans（簡中）、zh（兩種中文）、en、ja'));
    const all = load('skills.json').skills, langOf = s => s.lang || meta.skills?.[s.id]?.lang || null, stars = s => meta.repos?.[s.repo]?.stars || 0;
    const ROLE = { '主導': 'lead', '工藝': 'craft', '檢查': 'review', '抽取參考': 'reference', '參考': 'reference' }; if (opt.role) { opt.role = ROLE[opt.role] || opt.role; if (!Object.values(ROLE).includes(opt.role)) die('--role 可用：lead（主導）、craft（工藝）、review（檢查）、reference（抽取參考）'); }
    const S = all.filter(s => (!opt.only || s.id === opt.only) && (!opt.surface || s.surfaces.includes(opt.surface)) && (!opt.role || s.role === opt.role) && (!opt.topic || s.topics?.includes(opt.topic)) && (!want || langOf(s) === want || (want === 'zh' && langOf(s)?.startsWith('zh'))) && (!query || opt.only || (s.id + s.when + s.repo).toLowerCase().includes(query.toLowerCase())));
    if (!S.length) die(`沒有符合的 skill${want ? '。這個組合沒有該語言的 skill，拿掉 --lang 再查；skill 用哪種語言寫，不影響它能做出繁體中文的成品' : ''}`);
    const fwk = opt.fw && String(opt.fw).toLowerCase(), NAT = { expo: /expo|react.native/i, 'react-native': /expo|react.native/i, flutter: /flutter/i, swiftui: /swiftui|ios|apple/i, android: /android|compose|material/i };
    if (fwk && NAT[fwk]) { const other = [['flutter', /flutter/i], ['swiftui', /swiftui|uikit/i], ['android', /compose/i], ['expo', /expo|react.native/i]].filter(([k]) => k !== fwk && !(k === 'expo' && fwk === 'react-native')).map(([, r]) => r); for (let i = S.length - 1; i >= 0; i--) { const t = S[i].id + ' ' + S[i].when; if (!NAT[fwk].test(t) && other.some(r => r.test(t)) && S[i].surfaces.length < 3) S.splice(i, 1); } }
    const role = { lead: '主導', craft: '工藝', review: '檢查', reference: '抽取參考' }, zh = { 'zh-Hant': '繁中', 'zh-Hans': '簡中', en: '英文', ja: '日文', ko: '韓文', other: '其他語言' }, max = opt.all || want || opt.topic || query ? 999 : +opt.n || 8; let hidden = 0;
    for (const r of Object.keys(role)) {
      const g = S.filter(s => s.role === r).sort((a, b) => stars(b) - stars(a)); if (!g.length) continue; hidden += Math.max(0, g.length - max);
      console.log(`\n【${role[r]}】${g.length} 個，依星數排列${g.length > max ? `，先列 ${max} 個` : ''}`);
      for (const s of g.slice(0, max)) {
        const m = meta.skills?.[s.id], tw = all.filter(x => x.zh_of === s.id), once = s.install?.match(/https:\/\/github\.com\/\S+\/tree\/\S+/)?.[0];
        if (opt.brief) { console.log(`${s.id}｜${zh[langOf(s)] || '多個'}｜${starText(s.repo).split('，')[0]}${s.mixed ? '（整個倉庫）' : ''}｜${s.when.split('。')[0]}${s.caution ? '｜⚠ 有注意事項' : ''}`); continue; }
        console.log(`${s.id}（${s.repo}）${zh[langOf(s)] || '多個 skill'}${m ? ` ${m.kb}KB` : ''}，${starText(s.repo)}${s.mixed ? '（星數屬於整個綜合倉庫）' : ''}\n    ${s.when}\n    安裝：${installSkill(s)}${s.skill && (!s.install || once) ? `\n    只用一次：npx skills use ${once || `${s.repo}@${s.skill}`}` : ''}${s.needs ? `\n    需要：${s.needs}` : ''}${s.license_note ? `\n    授權：${s.license_note}` : ''}${s.caution ? `\n    注意：${s.caution}` : ''}${tw.length ? `\n    繁中版：${tw.map(x => x.id).join('、')}` : ''}`);
      }
    }
    if (hidden) console.log(`\n還有 ${hidden} 個沒列出，加 --all 全部列出，或用 --role、--topic、--lang 縮小範圍。`);
    if (want === 'zh-Hant') console.log('\n繁中 skill 多半星數低、使用者少，採用前讀過內文再決定。');
  },

  skill() { if (!query) die('要給 skill 名稱，例：skill frontend-design'); const S = load('skills.json').skills, got = words.map(w => [w, S.find(x => [x.id, x.skill].includes(w.toLowerCase()))]); if (words.length > 1 && got.some(g => g[1])) { for (const [w, s] of got) if (s) { opt.only = s.id; commands.skills(); } else console.log(`\n目錄裡沒有「${w}」`); return; } if (got[0][1]) opt.only = got[0][1].id; commands.skills(); },

  async wide() {
    if (!query) die('要給關鍵字'); const { groups, unknown } = terms(query); if (!groups.length) die('請用英文關鍵字'); if (unknown) console.log(`（這些名錄是英文的，已略過：${unknown}。要找繁中 skill 用 skills --lang 繁中）`); const n = +opt.n || 8;
    const get = async (u, j) => { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return j ? r.json() : r.text(); };
    const src = [
      ['UI Skills（設計 skill 索引）', async () => (await get('https://www.ui-skills.com/skills/registry.txt')).split('\n').map(l => l.split('\t')).filter(a => a.length >= 3).map(([a, u, d]) => ({ name: a, desc: d, url: u }))],
      ['Skillry（需登入，部分付費）', async () => [...(await get('https://skillry.dev/llms.txt')).matchAll(/^- \[(.+?)\]\((https:\/\/skillry\.dev\/skills\/.+?)\): (.+)$/gm)].map(m => ({ name: m[1], desc: m[3], url: m[2] }))],
      ['shadcn 官方名錄（元件庫）', async () => (await get('https://ui.shadcn.com/r/registries.json', true)).filter(r => r.health?.status !== 'unavailable').map(r => ({ name: r.name, desc: r.description, url: r.homepage }))]
    ];
    const got = await Promise.allSettled(src.map(s => s[1]()));
    got.forEach((g, i) => {
      console.log(`\n== ${src[i][0]}`); if (g.status === 'rejected') return console.log(`  連線失敗：${g.reason.message}`);
      const r = g.value.map(x => ({ ...x, v: score(x.name, x.desc, groups) })).filter(x => x.v).sort((a, b) => b.v - a.v);
      console.log(`  收錄 ${g.value.length} 筆，符合 ${r.length} 筆`); for (const x of r.slice(0, n)) console.log(`  ${x.name}\n      ${(x.desc || '').replace(/\s+/g, ' ').slice(0, 160)}\n      ${x.url}`);
    });
    console.log('\n以上是網路上他人撰寫的內容，未經本目錄審查。安裝前先讀原始碼並取得使用者同意。');
  }
};
if (cmd === '--help' || cmd === '-h') { commands.help(); process.exit(0); }
if (!commands[cmd]) die(`沒有「${cmd}」這個指令，執行 help 看用法`);
await commands[cmd]();
