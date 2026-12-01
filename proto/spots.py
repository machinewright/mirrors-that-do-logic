# Aimed checks for what random use rarely meets. Usage: python proto/spots.py <url> [browsers]
import sys
from playwright.sync_api import sync_playwright
bad = []
def ok(c, what): (not c) and (bad.append(what), print('FAIL', what))
with sync_playwright() as p:
  for br in (sys.argv[2] if len(sys.argv) > 2 else 'chromium,firefox,webkit').split(','):
    g = getattr(p, br).launch().new_page(viewport=dict(width=1280, height=900), reduced_motion='reduce'); g.goto(sys.argv[1]); g.wait_for_selector('[data-widget=scaling] svg'); g.wait_for_timeout(300)
    e = g.query_selector('[data-widget=evening]'); sw = lambda *i: [e.query_selector_all('.sw')[k].click() for k in i]; say = lambda: e.query_selector('.say').inner_text()
    c = e.query_selector('canvas'); b = c.bounding_box(); ok(abs(b['width'] / 14.6 - b['height'] / 30.5) < .02, 'board squares are square')
    t = e.query_selector_all('.sw')[0].bounding_box(); ok(abs((t['x'] + t['width'] / 2) - (b['x'] + (1.5 + .7) * b['width'] / 14.6)) < 2, 'switch above its lamp')
    for j, li in enumerate(e.query_selector_all('.guests li')):
        x = li.bounding_box(); u = b['height'] / 30.5; ok(abs((x['y'] + x['height'] / 2 - u / 2) - (b['y'] + (3.5 + 4 * j + .5) * u)) < 4, f'guest {j} beside the lantern')
    e.query_selector('text=It can’t be done').click(); ok('It can be done' in say(), 'wrong claim'); sw(0, 1); ok('is saved' in say(), 'saved'); sw(0); ok('It can be done' not in say(), 'claim forgotten after a win'); sw(0)
    g.wait_for_timeout(50); g.evaluate("window.n=0;new MutationObserver(m=>n+=m.length).observe(document.querySelector('[data-widget=evening]'),{attributeFilter:['class']})")
    e.query_selector('text=Show all 16').click(); g.wait_for_timeout(50); ok(g.evaluate('n') == 0, 'glow does not flicker'); one = e.query_selector('.all16').inner_text()
    e.query_selector('text=Saturday').click(); ok(not e.query_selector('.all16 button'), 'grid hidden'); e.query_selector('text=It can’t be done').click(); two = e.query_selector('.all16').inner_text()
    ok('every one of them leaves' in two and one != two, 'own grid'); e.query_selector('text=Friday').click(); ok(e.query_selector('.all16').inner_text() == one, 'grid follows the tab')
    M = g.query_selector_all('[data-widget=machine]'); ms = lambda i: M[i].query_selector('.say').inner_text()
    M[1].query_selector('text=Can it be solved').click(); ok(ms(1).startswith('Yes'), 'answer'); M[1].query_selector_all('.sw')[0].click(); ok('lanterns lit' in ms(1), 'answer gone after a flip')
    M[1].query_selector('input').fill('((('); M[1].query_selector('text=Build it').click(); M[1].query_selector('input').fill('p or q and not p'); M[1].query_selector('text=Build it').click(); ok(M[1].query_selector('.err').inner_text() == '', 'error cleared')
    k = M[2].query_selector('canvas'); k.focus(); g.keyboard.press('Enter'); ok('flipped' not in ms(2) and k.get_attribute('aria-label').endswith('as built'), 'first key only names'); g.keyboard.press('Enter'); ok('1 piece of plumbing flipped' in ms(2), 'second key flips')
    ok(k.get_attribute('aria-label').endswith('flipped'), 'says flipped'); M[2].query_selector('text=Put the plumbing back').click(); ok('flipped' not in ms(2), 'straightened')
    G = g.query_selector_all('[data-widget=gadget]'); ok('Lit: the TRUE' in G[0].query_selector('.say').inner_text() and 'A and B' in G[1].query_selector('.say').inner_text(), 'gadgets start true')
    s = g.query_selector('[data-widget=searcher]'); s.query_selector('text=Let it search').click(); g.wait_for_timeout(1100); s.query_selector('text=Sunday').click(); was = s.inner_text(); g.wait_for_timeout(1300); ok(s.inner_text() == was and 'Nothing decided' in was and 'Let it search' in was, 'tab stops the search')
    s.query_selector('text=Let it search').click(); g.wait_for_timeout(300); s.query_selector_all('.sw')[1].click(); was = s.inner_text(); g.wait_for_timeout(1300); ok(s.inner_text() == was, 'a hand on a switch stops the search')
    s.query_selector('text=Start again').click(); s.query_selector('text=Let it search').click(); g.wait_for_timeout(27500); ok('Found one' in s.inner_text() and 'Pause' not in s.inner_text(), 'search runs to the end: ' + s.query_selector('.say').inner_text())
    print(br, 'done')
sys.exit(bool(bad))
