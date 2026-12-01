// Draws boards as a machine of light in the dark, and animates the light along its way. Boards are drawn turned over
// their diagonal (column and row swapped): compiled boards then have their lamps and switches along the top and one
// guest per row, so the wishes can be written beside the targets. A '/' stays a '/' under that turn.
import { MIRROR, SPLITTER, TARGET, WALL, EMITTER, DX, DY } from './engine.js';
import { traceGhost, UNDECIDED } from './ghost.js';

export const isMirror = (c) => (c.type === MIRROR || c.type === SPLITTER) && !c.fixed;
export const startState = (g) => Int8Array.from(g.cells, (c) => (isMirror(c) ? c.rot : UNDECIDED));
const PAD = { l: 0.7, r: 0.9, t: 0.5 }; // room around the board for lanterns and glow, in squares
const still = matchMedia('(prefers-reduced-motion: reduce)');
const C = { groove: 'rgba(150,190,184,0.17)', rim: '#3c5458', bolt: '#7d918f', piece: '#8fa5a2', mirror: '#f4ead6', flipped: '#8fd0ff', beam: '#ffcf70', beamCore: '#fff3d2',
  wall: '#31474a', lantern: '#2a3c3f', lanternRim: '#7f9592', lost: '#ff8b78', label: '#efe3cc', focus: '#fff', glass: '#12211f' };

// Where light could go at all: every switch undecided, everything else as it stands. Drawn as a faint groove.
const grooves = (g, switches) => traceGhost({ ...g, cells: g.cells.map((c, i) => (switches.includes(i) || !isMirror(c) ? c : { ...c, fixed: true })) },
  new Int8Array(g.cells.length).fill(UNDECIDED)).segments;

// opts: switches (cells of the switch mirrors), describe(i), label, labels (Map cell -> text), onActivate(i), ghosts
export function makeBench(g, opts) {
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  canvas.className = 'bench';
  const free = g.cells.map((c, i) => (isMirror(c) ? i : -1)).filter((i) => i >= 0);
  const px = { W: g.h, H: g.w }, groove = grooves(g, opts.switches);
  let cell = 20, state = startState(g), t = traceGhost(g, state), before = new Set(), fresh = null, t0 = 0, span = 0, raf = 0, cursor = -1;
  const pos = (i) => [Math.floor(i / g.w), i % g.w]; // screen column, row
  const key = (s) => `${s.x1},${s.y1},${s.x2},${s.y2},${s.ghost}`;
  const SPEED = 34; // squares a second

  function show(next, { animate = true } = {}) { // returns, per target, when its light arrives (ms from now)
    state = next; const old = before; t = traceGhost(g, state); before = new Set(t.segments.map(key));
    cancelAnimationFrame(raf); fresh = null;
    const now = t.segments.filter((s) => !old.has(key(s)));
    const arrive = new Map();
    if (animate && !still.matches && now.length && canvas.isConnected) {
      const d0 = Math.min(...now.map((s) => s.d)), end = Math.max(...now.map((s) => s.d + len(s)));
      const v = Math.max(SPEED, (end - d0) / 0.75);
      fresh = new Map(now.map((s) => [s, (s.d - d0) / v * 1000])); span = (end - d0) / v * 1000;
      for (const s of now) { const i = Math.round(s.y2) * g.w + Math.round(s.x2); if (g.cells[i]?.type === TARGET && !s.ghost) arrive.set(i, Math.min(arrive.get(i) ?? 1e9, (s.d + len(s) - d0) / v * 1000)); }
      for (const s of t.segments) if (!fresh.has(s) && !s.ghost) { const i = Math.round(s.y2) * g.w + Math.round(s.x2); if (g.cells[i]?.type === TARGET) arrive.set(i, 0); }
      t0 = performance.now(); fresh.v = v; fresh.arrive = arrive;
      const tick = () => { draw(); if (performance.now() - t0 < span) raf = requestAnimationFrame(tick); else { fresh = null; draw(); } };
      raf = requestAnimationFrame(tick);
    } else draw();
    return { trace: t, arrive };
  }
  const len = (s) => Math.abs(s.x2 - s.x1) + Math.abs(s.y2 - s.y1);

  function draw() {
    const el = performance.now() - t0, X = (p) => (p + 0.5) * cell;
    const ghosts = opts.ghosts && opts.switches.some((i) => state[i] === UNDECIDED);
    const q = canvas.width / ((px.W + PAD.l + PAD.r) * cell); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(q, 0, 0, q, PAD.l * cell * q, PAD.t * cell * q); ctx.lineCap = 'round';
    const line = (s, part = 1) => { // screen x is the board's y
      const x1 = s.y1, y1 = s.x1, x2 = s.y1 + (s.y2 - s.y1) * part, y2 = s.x1 + (s.x2 - s.x1) * part;
      ctx.beginPath(); ctx.moveTo(X(x1), X(y1)); ctx.lineTo(X(x2), X(y2)); ctx.stroke();
    };
    ctx.strokeStyle = C.groove; ctx.lineWidth = Math.max(1, cell * 0.1); groove.forEach((s) => line(s));
    const parts = t.segments.map((s) => { const st = fresh?.get(s); return [s, st === undefined ? 1 : Math.min(1, Math.max(0, (el - st) / 1000 * fresh.v / (len(s) || 1)))]; }).filter(([, p]) => p > 0);
    if (ghosts) {
      ctx.strokeStyle = C.beam; ctx.globalAlpha = 0.75; ctx.lineWidth = Math.max(1.2, cell * 0.07); ctx.setLineDash([cell * 0.12, cell * 0.24]);
      for (let [s, p] of parts) if (s.ghost) { // dashes anchored to the board, or opposite beams fill each other's gaps
        if (s.x2 < s.x1 || s.y2 < s.y1) s = { x1: s.x2, y1: s.y2, x2: s.x1, y2: s.y1 };
        ctx.lineDashOffset = X(s.x1 === s.x2 ? s.y1 : s.x1); line(s, p);
      }
      ctx.setLineDash([]); ctx.lineDashOffset = 0; ctx.globalAlpha = 1;
    }
    for (const [w, a, c] of [[0.62, 0.07, C.beam], [0.34, 0.16, C.beam], [0.13, 1, C.beam], [0.05, 0.9, C.beamCore]]) {
      ctx.strokeStyle = c; ctx.globalAlpha = a; ctx.lineWidth = Math.max(w > 0.1 ? 1.4 : 0.6, cell * w);
      parts.forEach(([s, p]) => { if (!s.ghost) line(s, p); });
    }
    ctx.globalAlpha = 1;
    g.cells.forEach((c, i) => {
      const [sx, sy] = pos(i), x = X(sx), y = X(sy), r = cell * 0.36;
      if (c.type === WALL) { ctx.fillStyle = C.wall; ctx.beginPath(); ctx.roundRect(sx * cell + cell * 0.08, y - cell * 0.1, cell * 0.84, cell * 0.2, cell * 0.06); ctx.fill(); }
      else if (c.type === EMITTER) lamp(x, y, (4 - c.dir + 3) % 4, r);
      else if (c.type === TARGET) lantern(i, x, y, ghosts, el);
      else if (c.type === MIRROR || c.type === SPLITTER) {
        const sw = opts.switches.includes(i), mov = isMirror(c), d = mov ? state[i] : c.rot, off = mov && d !== UNDECIDED && d !== c.rot;
        const col = sw || (mov && !off) ? C.mirror : off ? C.flipped : C.piece;
        const stroke = (rot, w, a = 1) => {
          const q = rot === 0 ? -1 : 1, o = c.type === SPLITTER ? cell * 0.07 : 0; ctx.lineWidth = Math.max(1, o ? w * 0.5 : w); ctx.strokeStyle = col; ctx.globalAlpha = a;
          for (const k of o ? [-1, 1] : [0]) { ctx.beginPath(); ctx.moveTo(x - r + k * q * o * 0.7, y - q * r - k * o * 0.7); ctx.lineTo(x + r + k * q * o * 0.7, y + q * r - k * o * 0.7); ctx.stroke(); }
          ctx.globalAlpha = 1;
        };
        if (mov && d === UNDECIDED) { stroke(0, cell * 0.08, 0.6); stroke(1, cell * 0.08, 0.6); } else stroke(d, cell * (sw || mov ? 0.14 : 0.1));
        if (!mov && cell >= 12) { ctx.fillStyle = C.glass; ctx.beginPath(); ctx.arc(x, y, cell * 0.1, 0, 7); ctx.fill(); ctx.fillStyle = C.bolt; ctx.beginPath(); ctx.arc(x, y, cell * 0.06, 0, 7); ctx.fill(); }
      }
      const text = opts.labels?.get(i);
      if (text) { ctx.fillStyle = C.label; ctx.font = `600 ${Math.round(cell * 0.4)}px Inter, system-ui, sans-serif`; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
        const tgt = c.type === TARGET; ctx.fillText(text, x, tgt ? y + cell * 0.78 : y); }
      if (i === cursor) { ctx.strokeStyle = C.focus; ctx.lineWidth = 2; ctx.strokeRect(sx * cell + 1, sy * cell + 1, cell - 2, cell - 2); }
    });
  }
  function lamp(x, y, dir, r) { // dir in screen terms: the way the light leaves
    const dx = DX[dir], dy = DY[dir];
    ctx.fillStyle = C.rim; ctx.beginPath(); ctx.arc(x - dx * r * 0.2, y - dy * r * 0.2, r * 0.95, 0, 7); ctx.fill();
    ctx.save(); ctx.shadowColor = C.beam; ctx.shadowBlur = cell * 0.8; ctx.fillStyle = C.beamCore; ctx.beginPath(); ctx.arc(x + dx * r * 0.15, y + dy * r * 0.15, r * 0.55, 0, 7); ctx.fill(); ctx.restore();
  }
  function lantern(i, x, y, ghosts, el) { // a paper lantern
    const real = t.litReal.has(i) && !(fresh && el < (fresh.arrive.get(i) ?? 0)), lost = opts.ghosts && !t.lit.has(i);
    const s = opts.big ?? 1.15, rx = cell * 0.46 * s, ry = cell * 0.56 * s;
    ctx.save();
    if (real) { ctx.shadowColor = C.beam; ctx.shadowBlur = cell * 1.1; }
    ctx.fillStyle = real ? '#ffd88c' : C.lantern; ctx.strokeStyle = real ? '#fff0c9' : lost ? C.lost : C.lanternRim; ctx.lineWidth = Math.max(1, cell * 0.07);
    if (!real && ghosts && !lost) ctx.setLineDash([cell * 0.12, cell * 0.1]);
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
    ctx.strokeStyle = real ? '#c98a2c' : lost ? C.lost : C.lanternRim; ctx.lineWidth = Math.max(0.7, cell * 0.035); ctx.globalAlpha = 0.7;
    for (const k of [-0.45, 0, 0.45]) { const w = rx * Math.sqrt(1 - k * k); ctx.beginPath(); ctx.moveTo(x - w, y + k * ry); ctx.lineTo(x + w, y + k * ry); ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.fillStyle = C.rim; ctx.fillRect(x - rx * 0.45, y - ry - cell * 0.06, rx * 0.9, cell * 0.11); ctx.fillRect(x - rx * 0.45, y + ry - cell * 0.05, rx * 0.9, cell * 0.11);
  }

  if (opts.keys) {
    canvas.tabIndex = 0; canvas.setAttribute('role', 'application'); canvas.setAttribute('aria-roledescription', 'board');
    canvas.addEventListener('keydown', (e) => {
      const move = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
      if (!move && e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault(); const had = cursor >= 0; if (!had) cursor = free[0];
      if (!move) { if (had || free.length === 1) opts.onActivate(cursor); } // the first key only shows and names a piece
      else if (had) { const [x, y] = pos(cursor); let best = Infinity, to = cursor; // the nearest movable piece that way
        for (const m of free) { const [mx, my] = pos(m), along = (mx - x) * move[0] + (my - y) * move[1], across = Math.abs((mx - x) * move[1] + (my - y) * move[0]);
          if (along > 0 && along + 2 * across < best) { best = along + 2 * across; to = m; } }
        cursor = to; }
      draw(); canvas.setAttribute('aria-label', opts.describe(cursor));
    });
    canvas.addEventListener('blur', () => { cursor = -1; draw(); canvas.setAttribute('aria-label', opts.label); });
  } else canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', opts.label);
  const hit = (e) => { const b = canvas.getBoundingClientRect(), fx = (e.clientX - b.left) / b.width * (px.W + PAD.l + PAD.r) - PAD.l, fy = (e.clientY - b.top) / b.height * (px.H + PAD.t) - PAD.t;
    let to = -1, best = opts.reach ?? 0.75; // the nearest movable piece within reach of the finger
    for (const m of free) { const [x, y] = pos(m), d = Math.max(Math.abs(x + 0.5 - fx), Math.abs(y + 0.5 - fy)); if (d < best) { best = d; to = m; } }
    return to; };
  canvas.addEventListener('click', (e) => { const i = hit(e); if (i >= 0) { cursor = -1; opts.onActivate(i); } });
  canvas.addEventListener('mousemove', (e) => { canvas.style.cursor = hit(e) >= 0 ? 'pointer' : ''; });
  return {
    canvas, show, cols: px.W, rows: px.H, trace: () => t, state: () => state,
    size(c) { cell = c; canvas.style.width = `${(px.W + PAD.l + PAD.r) * c}px`; canvas.style.height = `${(px.H + PAD.t) * c}px`; canvas.style.margin = `${-PAD.t * c}px ${-PAD.r * c}px 0 ${-PAD.l * c}px`; const q = devicePixelRatio || 1;
      canvas.width = Math.round((px.W + PAD.l + PAD.r) * c * q); canvas.height = Math.round((px.H + PAD.t) * c * q); draw(); },
  };
}

// A compiled board with its switches above and its guests beside it.
// o: f {names, clauses}, guest(j) -> html, tag(i) -> html above a switch, values [yes, no] words, unbolt, ghosts, cell (largest square),
// onChange({ vals, lit, lost, bent, trace }), start (vals)
import { compile } from './compile.js';
import { targets } from './engine.js';
export function makeMachine(o) {
  const el = document.createElement('div'); el.className = 'machine';
  const { f } = o, n = f.names.length, { g, vars } = compile(n, f.clauses, { fixed: !o.unbolt }), goal = targets(g);
  const row = document.createElement('div'); row.className = 'switches'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Switches');
  const list = document.createElement('ol'); list.className = 'guests';
  const words = o.values || ['yes', 'no'], word = (v) => (v === null ? 'undecided' : words[v ? 0 : 1]), spoken = (i) => `${f.names[i]}: ${word(vals()[i])}`;
  let state = startState(g);
  vars.forEach((c, i) => { const v = o.start?.[i]; state[c] = v === undefined || v === true ? 0 : v === null ? UNDECIDED : 1; });
  const vals = () => vars.map((c) => (state[c] === UNDECIDED ? null : state[c] === 0));
  const bench = makeBench(g, { switches: vars, ghosts: o.ghosts, keys: o.unbolt, onActivate: act, reach: o.unbolt ? 0.6 : 1.4,
    label: o.label || 'The machine: light falls from a lamp under each switch, along splitters, to the guests’ lanterns on the right. The switches are above it, the guests are listed beside it.',
    describe: (i) => { const v = vars.indexOf(i); if (v >= 0) return `Switch ${spoken(v)}`; const c = g.cells[i]; return `${c.type === SPLITTER ? 'Splitter' : 'Mirror'} in row ${i % g.w + 1}, column ${Math.floor(i / g.w) + 1}, ${state[i] === c.rot ? 'as built' : 'flipped'}`; } });
  const btns = vars.map((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sw'; b.innerHTML = `<span class="tag">${o.tag ? o.tag(i) : f.names[i]}</span><span class="val"></span>`; b.onclick = () => act(c); return b; });
  row.append(...btns);
  f.clauses.forEach((_, j) => { const li = document.createElement('li'); li.innerHTML = o.guest(j); list.append(li); });
  const tray = document.createElement('div'); tray.className = 'tray'; tray.append(bench.canvas, list);
  el.append(row, tray);
  function act(i) { const v = vars.indexOf(i);
    if (v >= 0 && o.ghosts) state[i] = state[i] === UNDECIDED ? 0 : state[i] === 0 ? 1 : UNDECIDED; else state[i] ^= 1;
    o.onTouch?.(); update(); }
  function update(animate = true) {
    const { trace, arrive } = bench.show(Int8Array.from(state), { animate }), now = vals();
    const lit = goal.map((k) => trace.litReal.has(k)), lost = goal.map((k) => !!o.ghosts && !trace.lit.has(k));
    btns.forEach((b, i) => { b.dataset.v = now[i] === null ? 'open' : now[i] ? 'yes' : 'no'; b.lastChild.textContent = now[i] === null ? '?' : words[now[i] ? 0 : 1]; b.setAttribute('aria-label', spoken(i)); });
    [...list.children].forEach((li, j) => { li.style.setProperty('--wait', `${Math.round(arrive.get(goal[j]) ?? 0)}ms`); li.className = lit[j] ? 'lit' : lost[j] ? 'lost' : ''; });
    const bent = g.cells.filter((c, i) => isMirror(c) && !vars.includes(i) && state[i] !== c.rot).length;
    o.onChange?.({ vals: now, lit, lost, bent, arrive: Math.max(0, ...arrive.values()) });
  }
  let cell = 0;
  function fit() {
    const W = el.clientWidth; if (!W) return;
    const em = parseFloat(getComputedStyle(el).fontSize) / 15, side = Math.max(112 * em, Math.min(230 * em, W * 0.36));
    const cap = Math.round((o.cell ?? 20) * Math.max(1, em * 0.8)); let c = Math.max(10, Math.min(cap, Math.floor((W - side) / bench.cols)));
    el.classList.remove('below'); el.style.setProperty('--n', n); el.style.setProperty('--cell', `${c}px`);
    if ([...list.children].some((li) => li.scrollHeight > 4 * c + 1) || bench.cols * c + 100 * em > W) { // no room beside: the wishes go underneath
      c = Math.max(10, Math.min(cap, Math.floor(W / (bench.cols + 1)))); el.classList.add('below'); el.style.setProperty('--cell', `${c}px`);
    }
    el.classList.toggle('tiny', c * 3 < 44 * em);
    if (c !== cell) { cell = c; bench.size(c); }
  }
  new ResizeObserver(fit).observe(el);
  return { el, bench, vals, fit,
    set(v, animate) { vars.forEach((c, i) => { state[c] = v[i] === null ? UNDECIDED : v[i] ? 0 : 1; }); update(animate); },
    straighten() { g.cells.forEach((c, i) => { if (isMirror(c) && !vars.includes(i)) state[i] = c.rot; }); update(); },
    init() { update(false); fit(); } };
}
