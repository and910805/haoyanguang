# 把一頁用到的字從 Google Fonts 取下來，每種粗細併成一個小檔放在那一頁旁邊。
# 用法：python fonts.py <作品資料夾> …   需要 pip install fonttools brotli
# 頁面第一次執行時要有 Google Fonts 的 <link>；之後改文字，再跑一次就會補上新的字。
import hashlib, html, io, os, re, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from fontTools.merge import Merger, Options as MergeOptions
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

CACHE = os.environ.get('FONT_CACHE') or os.path.join(os.path.expanduser('~'), '.cache', 'haoyanguang-fonts')
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36'
# 程式算出來、不一定寫在原始碼裡的字：日期、時間、數字、標點
EXTRA = ''.join(map(chr, range(0x20, 0x7f))) + '×÷·°–—‘’“”…′″→←↑↓−上下午早晚中年月日時分秒星期週一二三四五六七八九十百千萬零〇今明昨後前天點元個件人剩餘，。、；：！？（）「」『』〈〉《》～％＋－／０１２３４５６７８９'

def get(url):
    f = os.path.join(CACHE, hashlib.sha1(url.encode()).hexdigest())
    if os.path.exists(f): return open(f, 'rb').read()
    os.makedirs(CACHE, exist_ok=True)
    for i in range(25):
        try:
            b = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=8).read(); open(f, 'wb').write(b); return b
        except Exception as e: err = e; time.sleep(.6)
    raise SystemExit(f'抓不到 {url[:90]}：{err}')

def chars(src):
    src = re.sub(r'data:[\w/+.-]+;base64,[A-Za-z0-9+/=]+', '', src); s = set(html.unescape(src)) | set(EXTRA)
    s |= {chr(int(m, 16)) for m in re.findall(r'\\u\{?([0-9a-fA-F]{4,5})\}?', src)} | {chr(int(m, 16)) for m in re.findall(r'\\([0-9a-fA-F]{4,5})(?![0-9a-fA-F])', src)}
    return {ord(c) for c in s if ord(c) >= 0x20}

def ranges(txt):
    out = set()
    for a in re.findall(r'U\+([0-9A-Fa-f]+)(?:-([0-9A-Fa-f]+))?', txt): out.update(range(int(a[0], 16), int(a[1] or a[0], 16) + 1))
    return out

def span(cp):
    out = []
    for c in cp:
        if out and c == out[-1][1] + 1: out[-1][1] = c
        else: out.append([c, c])
    return ','.join(f'U+{a:X}' + (f'-{b:X}' if b > a else '') for a, b in out)

def face(url, want, weight):
    f = TTFont(io.BytesIO(get(url))); o = Options(); o.layout_features = ['*']; o.notdef_outline = True; o.hinting = False; o.name_IDs = [0, 13, 14]; o.drop_tables += ['DSIG', 'BASE', 'STAT'] if weight else ['DSIG', 'BASE']
    s = Subsetter(o); s.populate(unicodes=want); s.subset(f)
    if 'fvar' in f and weight and [a.axisTag for a in f['fvar'].axes] == ['wght']: f = instancer.instantiateVariableFont(f, {'wght': float(weight)})
    if 'fvar' not in f and 'GDEF' in f and getattr(f['GDEF'].table, 'VarStore', None): del f['GDEF'].table.VarStore; f['GDEF'].table.Version = 0x00010002 if getattr(f['GDEF'].table, 'MarkGlyphSetsDef', None) else 0x00010000
    f.flavor = None; b = io.BytesIO(); f.save(b); b.seek(0); return b

# 個別頁面的標題要高一點或低一點，在這裡調字的上下位置（行高不變）
ADJUST = {('labor-lawyer', 'Noto Serif TC'): ';ascent-override:101.95%;descent-override:41.75%;line-gap-override:0%'}


def build(d):
    p = os.path.join(d, 'index.html'); src = open(p, encoding='utf8', newline='').read(); keep = re.search(r'<!-- 字型來源 (.*?) -->', src, re.S)
    urls = keep.group(1).split() if keep else list(dict.fromkeys(re.sub(r'&text=[^&]*', '', u.replace('&amp;', '&')) for u in re.findall(r'https://fonts\.googleapis\.com/css2\?[^"\' )]+', src)))
    if not urls: return print(d, '沒有用 Google Fonts')
    # 同一套字、同樣粗細寫了兩次的，只留涵蓋比較多的那一條
    spec = lambda u: (re.search(r'family=([^:&]+)', u)[1], set((re.search(r'wght@([^&]+)', u) or [0, '400'])[1].split(';')))
    urls = [u for i, u in enumerate(urls) if not any(spec(v)[0] == spec(u)[0] and spec(u)[1] <= spec(v)[1] and (spec(u)[1] < spec(v)[1] or j < i) for j, v in enumerate(urls) if j != i)]
    use, css, pre, total = chars(src + ''.join(open(j, encoding='utf8').read() for j in (os.path.join(d, x) for x in re.findall(r'<script[^>]+src="([^":?]+)"', src)) if os.path.exists(j))), [], [], 0; os.makedirs(os.path.join(d, 'font'), exist_ok=True)
    for old in os.listdir(os.path.join(d, 'font')): os.remove(os.path.join(d, 'font', old))
    groups = {}
    for u in urls:
        for b in re.findall(r'@font-face\s*\{(.*?)\}', get(u).decode(), re.S):
            g = lambda k: (re.search(k + r':\s*([^;]+);', b) or [0, ''])[1].strip()
            groups.setdefault((g('font-family').strip('\'"'), g('font-weight'), g('font-style')), []).append((re.search(r'url\(([^)]+)\)', b)[1], ranges(g('unicode-range')) or None))
    for (fam, w, style), faces in groups.items():
        # 後面的宣告優先；一個字只留一份
        left, jobs = set(use), []
        for url, r in reversed(faces):
            hit = left if r is None else left & r
            if hit: jobs.append((url, set(hit))); left -= hit
        with ThreadPoolExecutor(8) as ex: parts = list(ex.map(lambda j: face(j[0], j[1], w if ' ' not in w else None), jobs))
        parts = [x for x in parts if len(TTFont(io.BytesIO(x.getvalue())).getBestCmap() or {})]
        name = re.sub(r'\W+', '-', fam).lower() + '-' + w.replace(' ', '-')
        if len(parts) > 1 and ' ' not in w:
            f = Merger(MergeOptions(drop_tables=['vmtx', 'vhea', 'VORG', 'meta'] if any('vhea' not in TTFont(x) for x in parts) else [])).merge([(x.seek(0), x)[1] for x in parts]); out = [(name, f)]
        else: out = [(name + (f'-{i}' if len(parts) > 1 else ''), TTFont((x.seek(0), x)[1])) for i, x in enumerate(parts)]
        for n, f in out:
            cp = sorted(f.getBestCmap()); f.flavor = 'woff2'; q = os.path.join(d, 'font', n + '.woff2'); f.save(q); total += os.path.getsize(q)
            css.append(f"@font-face{{font-family:'{fam}';font-style:{style or 'normal'};font-weight:{w};font-display:swap;src:url(font/{n}.woff2) format('woff2')" + ADJUST.get((os.path.basename(d), fam), '') + ';unicode-range:' + span(cp) + '}')
            pre.append(f'<link rel="preload" as="font" type="font/woff2" href="font/{n}.woff2" crossorigin>')
    # 有讓人打字的欄位：頁面沒寫過的字（地址、人名）等真的打了，才向 Google 補；排在自己的字型前面，自己有的字不會重抓
    typed = any(not re.search(r'\breadonly\b|type="?(?:range|checkbox|radio|date|number|tel|email|hidden|button|submit|time|month)\b|inputmode="?(?:numeric|decimal|tel)', t) for t in re.findall(r'<(?:input|textarea)\b[^>]*>', re.sub(r'<!-- 字型來源 .*?<!-- 字型結束 -->', '', src, flags=re.S)))
    if typed: pre.append("<script>(s=>{const f=e=>{if(!/[^\\x00-\\xff]/.test(e.target.value||''))return;removeEventListener('input',f,true);for(const u of " + repr(urls) + "){const l=document.createElement('link');l.rel='stylesheet';l.href=u;s.before(l)}};addEventListener('input',f,true)})(document.currentScript)</script>")
    block = '\n'.join(pre) + '\n<style>\n' + '\n'.join(css) + '\n</style>'
    if keep: src = re.sub(r'(<!-- 字型來源 .*? -->\n).*?(\n<!-- 字型結束 -->)', lambda m: m[1] + block + m[2], src, flags=re.S)
    else:
        src = re.sub(r'<link[^>]*rel="preconnect"[^>]*fonts\.(?:googleapis|gstatic)[^>]*>\s*|<link[^>]*fonts\.(?:googleapis|gstatic)\.com[^>]*rel="preconnect"[^>]*>\s*', '', src)
        src = re.sub(r'<noscript>\s*(?:<link[^>]*fonts\.googleapis[^>]*>\s*)+</noscript>\s*', '', src); links = list(re.finditer(r'<link[^>]*fonts\.googleapis[^>]*>\s*', src)); a = links[0].start()
        src = re.sub(r'<link[^>]*fonts\.googleapis[^>]*>\s*', '', src); src = src[:a] + '<!-- 字型來源 ' + ' '.join(urls) + ' -->\n' + block + '\n<!-- 字型結束 -->\n' + src[a:]
    open(p, 'w', encoding='utf8', newline='').write(src); print(f'{d:20}{len(use)} 字 {len(pre)} 檔 {total / 1024:.0f} KB')

if __name__ == '__main__':
    for d in sys.argv[1:]: build(d.rstrip('/\\'))
