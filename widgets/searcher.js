// Ghost light, and the search it belongs to: switches start undecided; the machine can decide them one at a time and back up. The tree shows where it has been.
import { TOPPINGS, EVENINGS, wishes, search, pizzaName } from '../src/party.js';
import { makeMachine } from '../src/bench.js';
import { h, button } from '../src/dom.js';
import { icon } from './evening.js';
const NS = 'http://www.w3.org/2000/svg', N = TOPPINGS.length;
const path = (v) => v.slice(0, v.findIndex((x) => x === null) < 0 ? N : v.findIndex((x) => x === null)).map((x) => (x ? 'y' : 'n')).join('');

export function mount(el) {
  const tabs = h('div', 'tabs'), top = h('div', 'searcher'), left = h('div', 'left'), stage = h('div', 'stage'), acts = h('div', 'controls'), say = h('p', 'say'), tree = h('div', 'tree');
  tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Evening');
  say.setAttribute('role', 'status');
  let k = 1, m, it = null, timer = 0, seen = new Map(), count = 0, over = '';
  const btn = EVENINGS.map((e, i) => button(e.name, () => { k = i; build(); })); tabs.append(...btn);
  const play = button('Let it search', toggle, 'primary'), one = button('One step', () => { stop(); if (over) clear(); step(); }), reset = button('Start again', () => { stop(); clear(); m.set(Array(N).fill(null)); });
  acts.append(play, one, reset); left.append(tabs, tree, acts, say); top.append(left, stage); el.append(top);
  const e = () => EVENINGS[k];
  function clear() { it = null; seen = new Map(); count = 0; over = ''; }
  function stop() { clearInterval(timer); timer = 0; play.textContent = 'Let it search'; }
  function toggle() { if (timer) { stop(); return; } if (over) clear(); play.textContent = 'Pause'; step(); if (!over) timer = setInterval(step, 900); }
  function step() {
    if (!it) { seen = new Map(); count = 0; over = ''; it = search(N, e().clauses); }
    const r = it.next();
    if (r.done) { over = r.value ? 'found' : 'none'; it = null; stop(); say.innerHTML = end(); drawTree(null); return; }
    count++; const s = r.value; seen.set(path(s.vals), s); m.set(s.vals, true);
    if (s.found) { over = 'found'; it = null; stop(); }
    say.innerHTML = s.found ? end() : s.lost >= 0 ? `${where(s.vals)} <b class="bad">${e().guests[s.lost]} can’t be pleased any more</b>${s.vals.includes(null) ? ', whatever the rest' : ''}. Back up.` : `${where(s.vals)} Everyone can still get light.`;
    drawTree(path(s.vals));
  }
  const where = (v) => { const d = TOPPINGS.map((t, i) => (v[i] === null ? '' : `${t} ${v[i] ? 'yes' : 'no'}`)).filter(Boolean); return d.length ? `${d.join(', ').replace(/^./, (c) => c.toUpperCase())}.` : 'Nothing decided.'; };
  const end = () => (over === 'found' ? `<b>Found one:</b> ${pizzaName(TOPPINGS, m.vals())}. It looked at ${count} of the tree’s 31 positions.`
    : `<b>No pizza works on ${e().name}.</b> It has looked at ${count} of the tree’s 31 positions; below every red cross, the rest didn’t need looking at.`);
  function build() {
    stop(); clear(); btn.forEach((b, i) => b.setAttribute('aria-pressed', i === k));
    m = makeMachine({ f: { names: TOPPINGS, clauses: e().clauses }, cell: 18, ghosts: true, start: Array(N).fill(null), tag: (i) => `<i>${icon[TOPPINGS[i]]}</i>${TOPPINGS[i]}`,
      guest: (j) => `<b>${e().guests[j]}</b> <span>${wishes(TOPPINGS, e().clauses[j])}</span>`,
      onTouch: () => { stop(); if (it || over || seen.size) clear(); },
      onChange: (s) => { if (it || over) return;
        const lost = s.lost.map((x, j) => (x ? e().guests[j] : '')).filter(Boolean), open = s.vals.includes(null), won = s.lit.every(Boolean);
        say.innerHTML = won ? `${where(s.vals)} Everyone is pleased${open ? ', whatever the rest' : ''}.` : lost.length ? `${where(s.vals)} <b class="bad">${lost.join(' and ')} can’t be pleased${open ? ', whatever the rest' : ''}.</b> A search backs up here.`
          : `${where(s.vals)} Everyone can still get light, ${s.lit.some(Boolean) ? 'solid or dashed' : 'if only the dashed kind'}, so a search would carry on.`;
        drawTree(null); } });
    stage.replaceChildren(m.el); m.init();
  }
  function drawTree(at) {
    const W = 480, H = 250, svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `Search tree: ${seen.size} of 31 positions looked at.`);
    const xy = (p) => { let lo = 64, hi = W + 10; for (const c of p) { const mid = (lo + hi) / 2; if (c === 'y') hi = mid; else lo = mid; } return [(lo + hi) / 2, 16 + p.length * 54]; };
    const add = (tag, a, text) => { const x = document.createElementNS(NS, tag); for (const q in a) x.setAttribute(q, a[q]); if (text) x.textContent = text; svg.append(x); };
    const rec = (p) => { if (p.length === N) return; const [x, y] = xy(p); for (const c of 'yn') { const [x2, y2] = xy(p + c); add('path', { d: `M${x},${y}L${x2},${y2}`, class: seen.has(p + c) ? 'edge on' : 'edge' }); rec(p + c); } };
    rec('');
    const dots = (p) => { const s = seen.get(p), [x, y] = xy(p);
      if (s?.lost >= 0) add('path', { d: `M${x - 6},${y - 6}L${x + 6},${y + 6}M${x + 6},${y - 6}L${x - 6},${y + 6}`, class: 'cross' });
      else add('circle', { cx: x, cy: y, r: s?.found ? 9 : s ? 5.5 : 3, class: s?.found ? 'win' : s ? 'been' : 'un' });
      if (p === at) add('circle', { cx: x, cy: y, r: 12, class: 'here' });
      if (p.length < N) { dots(p + 'y'); dots(p + 'n'); } };
    dots('');
    TOPPINGS.forEach((t, i) => add('text', { x: 4, y: 16 + i * 54 + 34 }, `${t}?`));
    tree.replaceChildren(svg);
  }
  build();
}
