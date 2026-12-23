#!/usr/bin/env node
// 檢查畫面文字的繁體中文：半形標點、簡體字、中國用語、AI 套話、未填的空位。只報告，不改檔。
// 用法：node zhcheck.mjs <檔案或資料夾> [...] [--strict]　--strict 時有「必改」項目會以代碼 1 結束，可放進 CI
import fs from 'node:fs';
import path from 'node:path';
const args = process.argv.slice(2), strict = args.includes('--strict'), targets = args.filter(a => !a.startsWith('--'));
if (!targets.length) { console.error('用法：node zhcheck.mjs <檔案或資料夾>'); process.exit(1); }
const EXT = /\.(html?|jsx?|tsx?|mjs|vue|svelte|astro|mdx?|json|ya?ml|txt|strings|xml|dart|swift|kt)$/i, SKIP = /^(node_modules|dist|build|out|coverage|\.git|\.next|\.nuxt|\.svelte-kit|\.claude|\.agents)$|(package-lock\.json|\.min\.js)$/;
const TERMS = { 視頻: '影片', 音頻: '音訊', 信息: '資訊、訊息', 網絡: '網路', 默認: '預設', 加載: '載入', 屏幕: '螢幕', 鼠標: '滑鼠', 軟件: '軟體', 硬件: '硬體', 服務器: '伺服器', 數據庫: '資料庫', 文件夾: '資料夾', 賬號: '帳號', 搜索: '搜尋', 鏈接: '連結', 粘貼: '貼上', 剪貼板: '剪貼簿', 激活: '啟用', 組件: '元件', 反饋: '回饋', 點贊: '按讚', 圖標: '圖示', 光標: '游標', 移動端: '行動版', 短信: '簡訊', 短視頻: '短影音', 快捷鍵: '快速鍵', 插件: '外掛', 包郵: '免運', 發貨: '出貨', 分辨率: '解析度', 性價比: 'CP 值', 打印: '列印', 二維碼: 'QR Code' };
const CTX = { 登錄: '登入', 撤銷: '復原', 兼容: '相容', 界面: '介面', 窗口: '視窗', 代碼: '程式碼', 用戶: '使用者', 設置: '設定', 保存: '儲存', 刷新: '重新整理', 導入: '匯入', 導出: '匯出', 質量: '品質', 智能: '智慧', 菜單: '選單', '在線(?![尾上下段索])': '線上', 算法: '演算法', 優化: '最佳化、改善' };
const SAFE = /電視頻道|監視頻率|零組件|[地插附配]圖標|圖標題|觀光標|增加載|加載[入具]|簡短信|主打印|服務器材|界面活性|實價登錄|兼容並蓄/g; // 詞的一部分剛好長得像中國用語
const SLOP = ['在當今', '快速變化的時代', '隨著科技', '不僅僅是', '不只是.{1,14}更是', '不是.{1,14}而是', '賦能', '一站式', '全方位', '無縫', '助力', '未來可期', '拭目以待', '讓我們一起', '釋放.{0,6}潛力', '重塑', '無限可能', '扮演.{0,8}角色', '值得注意的是', '總的來說', '開啟.{0,8}(新篇章|旅程)', '哎呀', '太棒了', '您確定要', '空空如也', '極致', '匠心'];
// 簡體字：GB2312 常用字裡，Big5 常用字沒有的那些（下一行排除台灣也在用的字）
const block = (enc, hi, lo) => { const s = new Set(); for (let h = hi[0]; h <= hi[1]; h++) for (const [a, b] of lo) for (let l = a; l <= b; l++) { const c = new TextDecoder(enc).decode(new Uint8Array([h, l])); if (/^[\u4e00-\u9fff]$/.test(c)) s.add(c); } return s; };
const TW = block('big5', [0xa4, 0xc6], [[0x40, 0x7e], [0xa1, 0xfe]]), SI = new Set([...block('gb18030', [0xb0, 0xd7], [[0xa1, 0xfe]])].filter(c => !TW.has(c)));
for (const c of '啰咚咱嗨嘿噢菇箍夯憨蹭捅掂瞅茬碴沏坯砒蔫撂酚厘叁侗邯垛掇秸胺稗蓖毖憋斌搐椽椿哆枷靳撅醚淖掐氰醛炔啥酮烷硒忻熏蜒') SI.delete(c);
const files = [], walk = p => { const s = fs.statSync(p); if (s.isDirectory()) { for (const e of fs.readdirSync(p)) if (!SKIP.test(e)) walk(path.join(p, e)); } else if (EXT.test(p) && s.size < 3e6) files.push(p); };
for (const t of targets) { if (!fs.existsSync(t)) { console.error(`找不到：${t}`); process.exit(1); } if (fs.statSync(t).isFile()) { if (fs.readFileSync(t).includes(0)) { console.error(`不是 UTF-8 純文字，無法檢查：${t}（.pptx、.docx 是壓縮檔，先解壓縮，再檢查裡面的 xml）`); process.exit(1); } files.push(t); } else walk(t); }
if (!files.length) { console.error('沒有可檢查的文字檔'); process.exit(1); }
const other = [], blank = (s, re) => s.replace(re, m => m.replace(/[^\n]/g, ' ')), H = '\\u4e00-\\u9fff', must = [], look = [];
for (const f of files) {
  const raw = fs.readFileSync(f, 'utf8');
  if (/(^|[\\/._-])(ja|jp|ko|ja[-_]jp|ko[-_]kr|zh[-_]?(cn|hans|sg))[\\/.]/i.test(path.relative(process.cwd(), f)) || /<html[^>]*\slang=["']?(ja|ko|zh-(cn|hans|sg))/i.test(raw)) { other.push(f); continue; } // 其他語言版本不照台灣用語檢查
  const code = /\.(jsx?|tsx?|mjs|vue|svelte|astro|dart|swift|kt|html?)$/i.test(f), md = /\.mdx?$/i.test(f); let x = raw;
  x = blank(blank(x, /<style[\s\S]*?<\/style>/gi), /<!--[\s\S]*?-->/g); if (code) { const strip = t => blank(blank(t, /(?<![\w*.@\/"'`])\/\*[\s\S]*?\*\//g), /(^|[^:"'`])\/\/[^\n]*/gm); x = /\.(html?|vue|svelte)$/i.test(f) ? x.replace(/<script[\s\S]*?<\/script>/gi, strip) : strip(x); } if (md) x = blank(blank(x, /```[\s\S]*?```/g), /`[^`\n]+`/g);
  x = blank(x, /https?:\/\/[^\s"'<>)]+/g);
  if (/\.html?$/i.test(f) && /[\u4e00-\u9fff]/.test(x) && /<html/i.test(x) && !/<html[^>]*lang=["']?zh-(Hant|TW)/i.test(x)) must.push([f, 1, '<html> 的 lang 應為 zh-Hant']);
  x.split('\n').forEach((line, i) => {
    if (!/[\u4e00-\u9fff]/.test(line)) return; const hit = (a, m) => a.push([f, i + 1, m]), near = k => { const j = line.search(new RegExp(k)); return line.slice(Math.max(0, j - 6), j + 14).trim(); };
    const simp = [...new Set([...line].filter(c => SI.has(c)))]; if (simp.length) hit(must, `簡體字「${simp.slice(0, 8).join('')}」`);
    const words = line.replace(SAFE, m => '　'.repeat(m.length)); for (const [k, v] of Object.entries(TERMS)) if (words.includes(k)) hit(must, `「${k}」改「${v}」`);
    for (const [k, v] of Object.entries(CTX)) if (new RegExp(k).test(words)) hit(look, `「${k.replace(/\(.*/, '')}」若指 ${v} 就改掉：…${near(k)}…`);
    for (const k of SLOP) { const m = line.match(new RegExp(k)); if (m) hit(look, `AI 常見句型「${m[0]}」`); }
    const pick = l => { l = l.replace(/\$\{[^{}'\"`]*\}|[A-Za-z_$][\w$]*\.[\u4e00-\u9fff\w$]+(?=\s*[;,)])/g, m => ' '.repeat(m.length)); const m = (l.match(/(?<![=\-]|[^\"'\s]\s)>(?!=)[^<>{}]*|(["'`])(?:(?!\1).)*\1/g) || []).filter(t => /[\u4e00-\u9fff]/.test(t)); return m.length || /[<>{}=;]/.test(l) ? m : [l]; };
    const text = code ? [...new Set([...pick(line), ...pick(line.replace(/\{\{?[^{}]*\}?\}|&#?\w+;/g, m => ' '.repeat(m.length)))])].join('\n') : line; // 程式檔只看標籤內文與字串
    const half = text.match(new RegExp(`[${H}」』）][,;!?](?=[\\s\\d${H}「『（<"'\`]|$)|[${H}]:(?=[${H}「])|[${H}]\\s?\\((?=[^)]*[${H}])|[${H}]\\.(?=[\\s<"'\`]|$)`)) || (md ? line : text.split('\n').filter(l => l[0] === '>').join('\n')).match(new RegExp(`[${H}]:(?=[\\s\\d])`)); // 冒號後接數字只看內文，避開物件的中文鍵
    if (half) hit(must, `中文旁的半形標點：…${half.input.slice(Math.max(0, half.index - 6), half.index + 8).trim()}…`);
    if (/[。，]{2,}|\.{3}(?=[\u4e00-\u9fff])|[\u4e00-\u9fff]\.{3}/.test(text)) hit(must, '重複標點，或刪節號應為「……」');
    if (/lorem ipsum|某某公司|XX\s?公司/i.test(text) || /\bTODO\b/.test(text) || /［[^］]*補[^］]*］/.test(text)) hit(look, '還有沒填的空位'); else if (/待補(?![貨件票考課位充助眠上滿])|草稿[：:]/.test(text)) hit(look, '畫面上看得到施工痕跡（待補、草稿），缺的資料改寫在回報裡');
  });
}
const show = (t, a) => { if (!a.length) return; console.log(`\n${t}（${a.length}）`); for (const [f, l, m] of a.slice(0, 60)) console.log(`  ${path.relative(process.cwd(), f).replaceAll('\\', '/')}:${l}　${m}`); if (a.length > 60) console.log(`  還有 ${a.length - 60} 筆`); };
console.log(`檢查 ${files.length - other.length} 個檔案`); if (other.length) console.log(`略過 ${other.length} 個日文、韓文或簡體中文的檔案：${other.slice(0, 5).map(f => path.relative(process.cwd(), f).replaceAll('\\', '/')).join('、')}`); show('必改', must); show('看語境決定', look); if (!must.length && !look.length) console.log('沒有發現問題'); process.exit(strict && must.length ? 1 : 0);
