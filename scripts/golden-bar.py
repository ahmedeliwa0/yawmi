#!/usr/bin/env python3
"""Golden capture for the command bar's execution path.

The bar turns a sentence into a plan and then carries the plan out, writing into the
day and handing back the sentence he reads plus an undo. The screen comparison cannot
see any of that, so this script drives the real page with a set of plans and records
two things per plan: what the bar says, and a hash of the data it wrote.

Run it before and after a change to that path:

    python3 scripts/golden-bar.py            # check against tests/golden/bar-baseline.json
    python3 scripts/golden-bar.py --record   # rewrite the baseline (only when the change is intended)

Digits are masked before comparing, so a date or a count changing does not fail the
check; wording and data shape do.
"""
import json, os, re, subprocess, sys, tempfile, hashlib, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
RECORD = '--record' in sys.argv
plans = json.loads((ROOT / 'tests/golden/plans.json').read_text())
baseline_path = ROOT / 'tests/golden/bar-baseline.json'

src = (ROOT / 'index.html').read_text()
freeze = (ROOT / 'scripts/golden-freeze.js').read_text()
seed = (ROOT / 'scripts/golden-seed.js').read_text()
bundle = (ROOT / 'app.js').read_text()
hook = ("window.__plan=function(j){ var r; try{ r=cmdDoOne(JSON.parse(j)); }catch(e){ return {err:String(e)} } "
        "return {say:(r&&r.say)||'', close:!!(r&&r.close)} };"
        "window.__barHtml=function(){ cmdOpen(); var b=document.getElementById('cmdPage'); return b?b.outerHTML:'NO BAR' };"
        "window.__act=function(n,a){ try{ A_[n](a); return 'ok' }catch(e){ return 'ERR '+e.message } };")
hooked = bundle.rstrip()[:-len('})();')] + hook + '})();'

work = pathlib.Path(tempfile.mkdtemp(prefix='yawmi-golden-'))
(work / 'app.golden.js').write_text(hooked)
page = src.replace('<script src="app.js', '<script src="app.golden.js', 1)
page = page.replace('<script src="app.golden.js', '<script>' + freeze + '</script>\n<script>' + seed + '</script>\n<script src="app.golden.js', 1)

def run(text, idx):
    call = ('<script>setTimeout(function(){ try{ window.__say=JSON.stringify(window.__plan(%s)); }'
            'catch(e){ document.title="ERR "+e } },700);\n'
            'setTimeout(function(){ try{ var out={say:window.__say||"", data:localStorage.getItem("yawmi.v1")||""};'
            ' var p=document.createElement("pre"); p.id="gold"; p.textContent=JSON.stringify(out);'
            ' document.body.appendChild(p); }catch(e){ document.title="ERR2 "+e } },2600);</script>\n') % json.dumps(text)
    f = work / ('p%d.html' % idx)
    f.write_text(page.replace('</body>', call + '</body>', 1))
    dom = subprocess.run(['google-chrome', '--headless', '--no-sandbox', '--disable-gpu',
                          '--virtual-time-budget=6000', '--dump-dom', 'file://' + str(f)],
                         capture_output=True, text=True).stdout
    m = re.search(r'<pre id="gold">(.*?)</pre>', dom, re.S)
    if not m:
        return {'text': text, 'say': 'NO OUTPUT', 'data': ''}
    raw = m.group(1).replace('&quot;', '"').replace('&amp;', '&').replace('&lt;', '<').replace('&gt;', '>')
    out = json.loads(raw)
    try:
        said = json.loads(out['say'])
    except Exception:
        said = {'say': out['say']}
    try:
        d = json.loads(out['data'])
        days = {k: {kk: vv for kk, vv in v.items() if kk in ('tasks', 'evs', 'expenses', 'notes')} for k, v in d.get('days', {}).items()}
        for v in days.values():
            for arr in v.values():
                for it in arr:
                    for f2 in ('id', 'c', 's', 'e'):
                        if f2 in it:
                            it[f2] = '#'
        shape = json.dumps(days, ensure_ascii=False, sort_keys=True)
    except Exception as e:
        shape = 'DATAERR ' + str(e)
    return {
        'text': text,
        'say': re.sub(r'\s+', ' ', re.sub(r'[0-9\u0660-\u0669\u06F0-\u06F9]+', '#', said.get('say', ''))).strip(),
        'close': bool(said.get('close')),
        'data': hashlib.md5(shape.encode()).hexdigest()[:12],
    }

got = [run(json.dumps(p, ensure_ascii=False), i) for i, p in enumerate(plans)]

def bar_html():
    call = ('<script>setTimeout(function(){ try{ var h=window.__barHtml(); var p=document.createElement("pre");'
            ' p.id="gold"; p.textContent=h; document.body.appendChild(p); }catch(e){ document.title="ERR "+e } },900);</script>\n')
    f = work / 'bar.html'
    f.write_text(page.replace('</body>', call + '</body>', 1))
    dom = subprocess.run(['google-chrome', '--headless', '--no-sandbox', '--disable-gpu',
                          '--virtual-time-budget=6000', '--dump-dom', 'file://' + str(f)],
                         capture_output=True, text=True).stdout
    m = re.search(r'<pre id="gold">(.*?)</pre>', dom, re.S)
    if not m:
        return {'text': 'bar render', 'say': 'NO OUTPUT', 'close': False, 'data': ''}
    html = m.group(1).replace('&quot;', '"').replace('&amp;', '&').replace('&lt;', '<').replace('&gt;', '>')
    html = re.sub(r'[0-9\u0660-\u0669\u06F0-\u06F9]+', '#', html)
    html = re.sub(r'\s+', ' ', html).strip()
    return {'text': 'bar render', 'say': hashlib.md5(html.encode()).hexdigest()[:12], 'close': False, 'data': str(len(html))}

got.append(bar_html())

# The action handlers: the buttons on every screen. The screen comparison cannot see
# them, so each one is called with a fixed argument and the data it leaves behind is
# hashed. A handler that throws or writes the wrong thing shows up here.
ACTIONS = [
    ('dnext', None), ('dprev', None), ('dtoday', None), ('togglehab', 'h1'), ('hlevel', 'h1:2'),
    ('evlog', 'eat'), ('sleepgo', None), ('rvset', 'e:4'), ('campgt', 'g1'), ('cgt', 'g1'),
    ('addhab', None), ('cmgadd', None), ('campgadd', None),
    ('campp', '10'), ('campgx', 'g1'), ('delhab', 'h2'), ('hfaddlv', None), ('campend', None),
]

def act_state(name, arg):
    call = ('<script>setTimeout(function(){ var r=window.__act(%s,%s);'
            ' var p=document.createElement("pre"); p.id="gold";'
            ' p.textContent=JSON.stringify({r:r,data:localStorage.getItem("yawmi.v1")||""});'
            ' document.body.appendChild(p); },900);</script>\n') % (json.dumps(name), json.dumps(arg))
    f = work / ('a_%s.html' % name)
    f.write_text(page.replace('</body>', call + '</body>', 1))
    dom = subprocess.run(['google-chrome', '--headless', '--no-sandbox', '--disable-gpu',
                          '--virtual-time-budget=6000', '--dump-dom', 'file://' + str(f)],
                         capture_output=True, text=True).stdout
    m = re.search(r'<pre id="gold">(.*?)</pre>', dom, re.S)
    if not m:
        return {'text': 'action ' + name, 'say': 'NO OUTPUT', 'close': False, 'data': ''}
    raw = m.group(1).replace('&quot;', '"').replace('&amp;', '&').replace('&lt;', '<').replace('&gt;', '>')
    out = json.loads(raw)
    try:
        d = json.loads(out['data'])
        days = {k: {kk: vv for kk, vv in v.items() if kk in ('tasks', 'evs', 'expenses', 'notes', 'hb', 'cg', 'rv')} for k, v in d.get('days', {}).items()}
        for v in days.values():
            for arr in v.values():
                if isinstance(arr, list):
                    for it in arr:
                        for f2 in ('id', 'c', 's', 'e', 'at'):
                            if f2 in it:
                                it[f2] = '#'
        shape = json.dumps({'days': days, 'goals': d.get('goals', {})}, ensure_ascii=False, sort_keys=True)
    except Exception as e:
        shape = 'DATAERR ' + str(e)
    return {'text': 'action ' + name, 'say': out['r'], 'close': False, 'data': hashlib.md5(shape.encode()).hexdigest()[:12]}

got.extend([act_state(n, a) for n, a in ACTIONS])

if RECORD:
    baseline_path.write_text(json.dumps(got, ensure_ascii=False, indent=1) + '\n')
    print('recorded %d plans in %s' % (len(got), baseline_path.relative_to(ROOT)))
    sys.exit(0)

want = json.loads(baseline_path.read_text())
bad = 0
for w, g in zip(want, got):
    if w != g:
        bad += 1
        print('DIFF for %s' % g['text'][:60])
        for f in ('say', 'close', 'data'):
            if w.get(f) != g.get(f):
                print('   %s: was %r now %r' % (f, w.get(f), g.get(f)))
print('golden: %d/%d plans match' % (len(got) - bad, len(got)))
sys.exit(1 if bad else 0)
