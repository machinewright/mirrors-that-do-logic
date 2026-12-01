// A small board from an ASCII map (src/maps.js), drawn turned over its diagonal. data-labels: "x,y=short|long;..." in map coordinates.
import { parseMap } from '../src/maps.js';
import { targets } from '../src/engine.js';
import { makeBench, isMirror, startState } from '../src/bench.js';
import { h } from '../src/dom.js';

export function mount(el, opts) {
  const g = parseMap(opts.map.trim().split(/\s+/)), goal = targets(g), short = new Map(), long = new Map();
  for (const s of opts.labels.split(';')) { const [xy, text] = s.split('='), [x, y] = xy.split(',').map(Number), [a, b] = text.split('|'); short.set(y * g.w + x, a); long.set(y * g.w + x, b || a); }
  const switches = g.cells.map((c, i) => (isMirror(c) ? i : -1)).filter((i) => i >= 0), state = startState(g);
  const bench = makeBench(g, { switches, labels: short, keys: true, label: opts.alt, reach: 1.5, big: 1.05, onActivate: (i) => { state[i] ^= 1; update(); },
    describe: (i) => `Mirror, sending the light ${state[i] === 0 ? 'left' : 'right'}` });
  const say = h('p', 'say'); say.setAttribute('role', 'status');
  el.append(bench.canvas, say);
  function update() {
    const { trace } = bench.show(Int8Array.from(state)), on = goal.filter((k) => trace.litReal.has(k)).map((k) => `<b>${long.get(k)}</b>`);
    say.innerHTML = `${opts.say} Lit: ${on.length ? on.join(' and ') : 'nothing'}.`;
  }
  update();
  const fit = () => bench.size(Math.floor(Math.min(+opts.cell || 56, (el.clientWidth - 8) / bench.cols)));
  new ResizeObserver(fit).observe(el); fit();
}
