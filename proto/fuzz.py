# Random use of every widget, against an independent calculation: wishes are read from the page's own words, beams are traced here.
# Usage: python proto/fuzz.py <url> [seeds] [steps] [browsers]
import sys, re, random, itertools
from playwright.sync_api import sync_playwright
URL = sys.argv[1]; SEEDS = int(sys.argv[2]) if len(sys.argv) > 2 else 2; STEPS = int(sys.argv[3]) if len(sys.argv) > 3 else 120
BR = (sys.argv[4] if len(sys.argv) > 4 else 'chromium,firefox,webkit').split(',')
T = ['olives', 'onion', 'chilli', 'corn']; fails = []
def lits(t): return [((w[3:], False) if w.startswith('no ') else (w, True)) for w in re.split(r', | or ', t.strip())]
def flits(t): return [((w[1:], False) if w[0] == '¬' else (w, True)) for w in t.strip().split(' ∨ ')]
def joined(a): return a[0] if len(a) == 1 else ', '.join(a[:-1]) + ' and ' + a[-1]
def pizza(v): return joined([t for t in T if v[t]]) if any(v.values()) else 'no toppings'
def happy(c, v): return any(v[n] is s for n, s in c)
def dead(c, v): return all(v[n] is (not s) for n, s in c)
def bad(*a): fails.append(a); print('FAIL', *a, flush=True)
READ = '''w => ({sw:[...w.querySelectorAll('.sw')].map(b=>[b.getAttribute('aria-label'),b.querySelector('.val').textContent]),
 g:[...w.querySelectorAll('.guests li')].map(l=>[l.querySelector('b')?.textContent||'',l.querySelector('span').textContent,l.className]),
 say:w.querySelector('.say').textContent,
 lamp:(()=>{const c=w.querySelector('canvas'),x=c.getContext('2d'),n=w.querySelectorAll('.sw').length,q=c.width/(3*n+1+1.6);
  return [...w.querySelectorAll('.guests li')].map((_,j)=>{const d=x.getImageData(Math.round((3*n+.5+.7+.12)*q),Math.round((3+4*j+.5+.5+.12)*q),1,1).data;return d[0]>200&&d[1]>150})})(),
 at:(()=>{const c=w.querySelector('canvas'),r=c.getBoundingClientRect();return [r.left,r.top,r.width]})()})'''
def state(r, words):
    v = {}
    for lab, val in r['sw']:
        n, w = lab.split(': '); v[n] = {words[0]: True, words[1]: False, 'undecided': None}[w]
        if val != ('?' if w == 'undecided' else w): bad('switch word', lab, val)
    return v
class Bent:  # the unbolted board, in screen coordinates: [row][col]
    def __init__(s, n, cl):
        s.h = 4 * len(cl) + 2; s.w = 3 * n + 1; s.c = {}
        for i in range(n): s.c[(0, 3*i+1)] = 'L'; s.c[(1, 3*i+1)] = ['m', '/']; s.c[(1, 3*i)] = ['m', '/']; s.c[(1, 3*i+2)] = ['m', '\\']
        for j, c in enumerate(cl):
            for k, (v, pos) in enumerate(c): s.c[(2+4*j+k, 3*v + (0 if pos else 2))] = ['s', '\\']
            s.c[(3+4*j, s.w-1)] = 'T'; s.c[(2+4*j, s.w-1)] = ['m', '\\']; s.c[(5+4*j, s.w-1)] = 'W'
            if len(c) > 2: s.c[(4+4*j, s.w-1)] = ['m', '/']
        s.start = {k: x[1] for k, x in s.c.items() if isinstance(x, list)}
    def lit(s):
        todo = [(r, c, 1, 0) for (r, c), x in s.c.items() if x == 'L']; seen = set(); out = set()
        while todo:
            r, c, dr, dc = todo.pop(); r += dr; c += dc
            if not (0 <= r < s.h and 0 <= c < s.w) or (r, c, dr, dc) in seen: continue
            seen.add((r, c, dr, dc)); x = s.c.get((r, c))
            if x is None: todo.append((r, c, dr, dc))
            elif x == 'T': out.add((r - 3) // 4)
            elif isinstance(x, list):
                todo.append((r, c, -dc, -dr) if x[1] == '/' else (r, c, dc, dr))
                if x[0] == 's': todo.append((r, c, dr, dc))
        return out
def run(p, br, seed):
    R = random.Random(seed); b = getattr(p, br).launch(); w = R.choice([1280, 820, 390, 340])
    g = b.new_page(viewport=dict(width=w, height=900), reduced_motion='reduce'); errs = []
    g.on('pageerror', lambda e: errs.append(str(e))); g.goto(URL); g.wait_for_selector('[data-widget=scaling] svg'); g.wait_for_timeout(300)
    W = {k: g.query_selector_all(f'[data-widget={k}]') for k in ('evening', 'machine', 'searcher', 'gadget', 'taste')}
    day = {k: dict(done=None, v=[False]*4) for k in ('Friday', 'Saturday', 'Sunday')}; cur = ['Friday']; sday = ['Saturday']; sim = [None]; bent = [None]
    def evening(full=True):
        el = W['evening'][0]; r = el.evaluate(READ); v = state(r, ('yes', 'no')); cl = [(n, lits(t)) for n, t, _ in r['g']]; d = day[cur[0]]
        if [v[t] for t in T] != d['v']: bad(br, seed, 'evening state', v, d)
        out = [n for n, c in cl if not happy(c, v)]
        for (n, c), (_, _, k), l in zip(cl, r['g'], r['lamp']):
            if (k == 'lit') != happy(c, v) or l != happy(c, v): bad(br, seed, 'guest', cur, n, k, l, v)
        if not out: d['done'] = 'won'
        name = pizza(v); name = name[0].upper() + name[1:]
        if name + '.' not in r['say']: bad(br, seed, 'say name', r['say'])
        want = 'Everyone gets a wish.' if not out else joined(out) + (' get nothing' if len(out) > 1 else ' gets nothing')
        if want not in r['say']: bad(br, seed, 'say', want, r['say'])
        if el.query_selector('.plate').get_attribute('aria-label') != 'The pizza: ' + pizza(v): bad(br, seed, 'plate')
        if len(el.query_selector_all('.plate svg > g')) != 1 + sum(v.values()): bad(br, seed, 'plate drawing')
        for t in el.query_selector_all('.tabs button'):
            s = t.inner_text(); n = s.split()[0]; m = {'won': '✓', 'cannot': '✗', None: ''}[day[n]['done']]
            if s.replace(n, '').strip() != m or (t.get_attribute('aria-pressed') == 'true') != (n == cur[0]): bad(br, seed, 'tab', s, day[n])
        g.wait_for_timeout(30)
        if el.evaluate("e=>e.classList.contains('won')") != (not out): bad(br, seed, 'glow')
        bs = [x.inner_text() for x in el.query_selector_all('.left .controls button')]
        left = any(x['done'] is None for k, x in day.items() if k != cur[0])
        if (any('On to' in x for x in bs)) != (bool(d['done']) and left): bad(br, seed, 'next button', bs)
        if d['done'] and 'It can’t be done' in bs: bad(br, seed, 'claim still there')
        for i, x in enumerate(el.query_selector_all('.all16 button')):
            vv = dict(zip(T, [bool(i >> (3-k) & 1) for k in range(4)]))
            o = [n for n, c in cl if not happy(c, vv)]; t = x.inner_text().strip()
            if t != ('without ' + joined(o) if o else 'everyone') or (x.get_attribute('aria-pressed') == 'true') != (vv == v): bad(br, seed, 'grid', i, t, o)
        return cl
    def searcher():
        el = W['searcher'][0]; r = el.evaluate(READ); v = state(r, ('yes', 'no')); cl = [(n, lits(t)) for n, t, _ in r['g']]
        for (n, c), (_, _, k), l in zip(cl, r['g'], r['lamp']):
            want = 'lit' if happy(c, v) else 'lost' if dead(c, v) else ''
            if k != want or l != happy(c, v): bad(br, seed, 'search guest', n, k, want, l, v)
        return el, r, v, cl
    def simulate(cl):  # the positions, in order
        out = []
        def go(d):
            v = {t: (d[i] if i < len(d) else None) for i, t in enumerate(T)}; lost = [n for n, c in cl if dead(c, v)]; won = not lost and len(d) == 4
            out.append((tuple(d), lost, won))
            if won: return True
            return not lost and any(go(d + [x]) for x in (True, False))
        out.append(('end', go([]), None)); return out
    def machine(i):
        el = W['machine'][i]; r = el.evaluate(READ); v = state(r, ('true', 'false')); cl = [flits(t) for _, t, _ in r['g']]
        if i == 2:
            names = list(v); bent[0] = bent[0] or Bent(len(v), [[(names.index(n), s) for n, s in c] for c in cl]); B = bent[0]
            for k, n in enumerate(names):
                if (B.c[(1, 3*k+1)][1] == '/') != v[n]: bad(br, seed, 'bent switch')
            L = B.lit(); lit = [j in L for j in range(len(cl))]; nb = sum(x[1] != B.start[k] for k, x in B.c.items() if isinstance(x, list) and not (k[0] == 1 and k[1] % 3 == 1))
            if (f'{nb} piece' in r['say']) != (nb > 0): bad(br, seed, 'bent count', nb, r['say'])
            if all(lit): bad(br, seed, 'cheated!')
        else: lit = [happy(c, v) for c in cl]
        for j, (c, (_, _, k), l) in enumerate(zip(cl, r['g'], r['lamp'])):
            if (k == 'lit') != lit[j] or l != lit[j]: bad(br, seed, 'machine', i, c, k, l, v)
        if r['say'].startswith('Yes') or r['say'].startswith('No.'):
            sat = any(all(happy(c, dict(zip(v, x))) for c in cl) for x in itertools.product([True, False], repeat=len(v)))
            if r['say'].startswith('Yes') != sat: bad(br, seed, 'answer', r['say'])
            if sat:
                m = {a: b == 'true' for a, b in re.findall(r'(\w+) = (true|false)', r['say'])}
                if not all(happy(c, m) for c in cl): bad(br, seed, 'model', m)
        elif len(cl) == 1: 
            if ('is lit' in r['say']) != lit[0]: bad(br, seed, 'one', r['say'])
        elif f'{sum(lit)} of {len(cl)} lanterns lit' not in r['say'] or ('Every lantern' in r['say']) != all(lit): bad(br, seed, 'machine say', r['say'])
        return r, v
    evening(); searcher(); [machine(i) for i in range(3)]
    for _ in range(STEPS):
        a = R.random(); el = W['evening'][0]
        if a < .4:
            q = R.random()
            if q < .55: i = R.randrange(4); el.query_selector_all('.sw')[i].evaluate('b=>b.click()'); day[cur[0]]['v'][i] ^= True
            elif q < .65: # on the drawing: a switch mirror
                i = R.randrange(4); c = el.query_selector('canvas'); c.scroll_into_view_if_needed(); box = c.bounding_box(); q2 = box['width'] / 14.6; n0 = day[cur[0]]['v']
                c.click(position=dict(x=(3*i+1.5+.7)*q2, y=(1.5+.5)*q2)); n0[i] ^= True
            elif q < .8:
                cl = evening(); bs = el.query_selector_all('.left .controls button'); x = R.choice(bs) if bs else None
                if x:
                    t = x.inner_text(); x.evaluate('b=>b.click()'); d = day[cur[0]]
                    if t.startswith('On to'): cur[0] = t.split()[-1]
                    if 'can’t' in t:
                        ok = any(all(happy(c, dict(zip(T, z))) for _, c in cl) for z in itertools.product([True, False], repeat=4))
                        say = el.query_selector('.say').inner_text()
                        if not ok: d['done'] = 'cannot'
                        if ok != ('It can be done' in say) : bad(br, seed, 'claim', ok, say)
            elif q < .9:
                t = R.choice(el.query_selector_all('.tabs button')); cur[0] = t.inner_text().split()[0]; t.evaluate('b=>b.click()')
            else:
                bs = el.query_selector_all('.all16 button')
                if bs: i = R.randrange(16); bs[i].evaluate('b=>b.click()'); day[cur[0]]['v'] = [bool(i >> (3-k) & 1) for k in range(4)]
            evening()
        elif a < .7:
            el = W['searcher'][0]; q = R.random(); _, r, v, cl = searcher()
            if q < .6:
                for _ in range(R.choice([1, 1, 3, 9])):
                    if not sim[0]: sim[0] = simulate(cl)[:]; sim.append(len(sim[0])); pos = 0; sim[1:] = [0]
                    el.query_selector('text=One step').evaluate('b=>b.click()'); _, r, v, cl = searcher(); d, x, y = sim[0][sim[1]]; sim[1] += 1
                    n = sim[1]
                    crosses = sum(1 for s in sim[0][:n] if s[0] != 'end' and s[1]); been = sum(1 for s in sim[0][:n] if s[0] != 'end' and not s[1] and not s[2])
                    if [len(el.query_selector_all('.tree .' + k)) for k in ('cross', 'been', 'un')] != [crosses, been, 31 - sum(1 for s in sim[0][:n] if s[0] != 'end')]: bad(br, seed, 'tree', crosses, been)
                    if d == 'end':
                        if 'No pizza works' not in r['say'] or f'at {n - 1} of' not in r['say'] or x: bad(br, seed, 'end', r['say'], n)
                        sim[0] = None
                    else:
                        if [v[t] for t in T] != list(d) + [None] * (4 - len(d)): bad(br, seed, 'search pos', v, d)
                        if x and x[0] + ' can’t be pleased' not in r['say']: bad(br, seed, 'lost who', r['say'], x)
                        if y:
                            if 'Found one' not in r['say'] or f'at {n} of' not in r['say']: bad(br, seed, 'found', r['say'])
                            sim[0] = None
                        elif not x and 'Everyone can still' not in r['say']: bad(br, seed, 'open', r['say'])
            elif q < .8:
                i = R.randrange(4); el.query_selector_all('.sw')[i].evaluate('b=>b.click()'); sim[0] = None; _, r, v2, cl = searcher()
                if v2[T[i]] is not {None: True, True: False, False: None}[v[T[i]]]: bad(br, seed, 'cycle')
                lost = [n for n, c in cl if dead(c, v2)]; won = all(happy(c, v2) for _, c in cl)
                if ('can’t be pleased' in r['say']) != bool(lost) or ('Everyone is pleased' in r['say']) != won or (lost and ' and '.join(lost) not in r['say']): bad(br, seed, 'hand say', r['say'], lost)
                if ('whatever the rest' in r['say']) != (None in v2.values() and (bool(lost) or won)): bad(br, seed, 'rest', r['say'])
                if el.query_selector('.tree .been'): bad(br, seed, 'stale tree')
            elif q < .9: el.query_selector('text=Start again').evaluate('b=>b.click()'); sim[0] = None; _, _, v, _ = searcher(); (any(x is not None for x in v.values())) and bad(br, seed, 'restart')
            else: R.choice(el.query_selector_all('.tabs button')).evaluate('b=>b.click()'); sim[0] = None; searcher()
        elif a < .92:
            i = R.randrange(3); el = W['machine'][i]; r, v = machine(i); q = R.random()
            if i == 1 and q < .3:
                k = R.randrange(1, 9); ns = 'abcdefgh'[:k]; f = [' ∨ '.join(R.choice(['', '¬']) + n for n in R.sample(ns, R.randint(1, min(3, k)))) for _ in range(R.randint(1, 10))]
                el.query_selector('input').fill(' ∧ '.join(f'({c})' for c in f)); el.query_selector('text=Build it').evaluate('b=>b.click()')
                got = [t for _, t, _ in el.evaluate(READ)['g']]
                if got != f: bad(br, seed, 'built', f, got)
                g.wait_for_timeout(60)
                if g.evaluate('document.documentElement.scrollWidth>innerWidth'): bad(br, seed, 'overflow', w, f)
            elif i == 1 and q < .5: R.choice(el.query_selector_all('.controls button:not(.primary)')).evaluate('b=>b.click()')
            elif i == 1 and q < .55: 
                el.query_selector('input').fill('x | | 3 ('); el.query_selector('text=Build it').evaluate('b=>b.click()')
                if 'understand' not in el.query_selector('.err').inner_text(): bad(br, seed, 'err')
            elif i == 2 and q < .7:
                k = R.choice(list(bent[0].start)); c = el.query_selector('canvas'); c.scroll_into_view_if_needed(); q2 = c.bounding_box()['width'] / (bent[0].w + 1.6)
                c.click(position=dict(x=(k[1]+.5+.7)*q2, y=(k[0]+.5+.5)*q2)); x = bent[0].c[k]; x[1] = '/' if x[1] == '\\' else '\\'
            elif i == 2 and q < .8:
                el.query_selector('text=Put the plumbing back').evaluate('b=>b.click()')
                for k, x in bent[0].c.items():
                    if isinstance(x, list) and not (k[0] == 1 and k[1] % 3 == 1): x[1] = bent[0].start[k]
            else:
                s = R.randrange(len(v)); el.query_selector_all('.sw')[s].evaluate('b=>b.click()')
                if i == 2: x = bent[0].c[(1, 3*s+1)]; x[1] = '/' if x[1] == '\\' else '\\'
            machine(i)
        elif a < .96:
            el = R.choice(W['gadget']); c = el.query_selector('canvas'); b0 = el.query_selector('.say').inner_text(); c.focus(); c.press('Enter'); s = el.query_selector('.say').inner_text()
            two = 'A and B' in (b0 + s)
            if two: ok = {b0.split('Lit: ')[1], s.split('Lit: ')[1]} == {'A and B.', 'nothing.'}
            else: ok = {b0.split('Lit: ')[1], s.split('Lit: ')[1]} == {'the TRUE lantern.', 'the FALSE lantern.'}
            if not ok: bad(br, seed, 'gadget', b0, s)
        else:
            n = R.randint(4, 60); el = W['taste'][0]; el.query_selector('input').evaluate('(i,n)=>{i.value=n;i.dispatchEvent(new Event("input"))}', n)
            if f'{n} toppings make {2**n:,} pizzas.' != el.query_selector('.bigline').inner_text(): bad(br, seed, 'taste', n)
        if R.random() < .03: g.set_viewport_size(dict(width=R.choice([1280, 820, 390, 340]), height=900)); g.wait_for_timeout(120); w = g.viewport_size['width']; g.evaluate('document.documentElement.scrollWidth>innerWidth') and bad(br, seed, 'overflow', w)
    if errs: bad(br, seed, 'errors', errs)
    b.close()
with sync_playwright() as p:
    for br in BR:
        for s in range(SEEDS): run(p, br, s + 1)
        print(br, 'done', len(fails), flush=True)
sys.exit(bool(fails))
