// The opening: three evenings, one pizza each. Throw the switches, or say it can't be done; the machine checks the claim.
import { TOPPINGS, EVENINGS, wishes, allSettings, leftOut, pizzaName } from '../src/party.js';
import { pizzaSVG } from '../src/pizza.js';
import { makeMachine } from '../src/bench.js';
import { h, button } from '../src/dom.js';

export const icon = { olives: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="5.5" fill="none" stroke="currentColor" stroke-width="5"/></svg>',
  onion: '<svg viewBox="0 0 20 20" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="10" cy="10" r="8"/><circle cx="10" cy="10" r="3.6"/></g></svg>',
  chilli: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 4Q5 17 18 16Q17 18 12 18.500Q2 17 1 6Z" fill="currentColor"/><path d="M2 5Q1 2 4 1" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  corn: '<svg viewBox="0 0 20 20" aria-hidden="true"><g fill="currentColor"><rect x="2" y="2" width="7" height="7" rx="2.500"/><rect x="11" y="2" width="7" height="7" rx="2.500"/><rect x="2" y="11" width="7" height="7" rx="2.500"/><rect x="11" y="11" width="7" height="7" rx="2.500"/></g></svg>' };

export function mount(el) {
  const tabs = h('div', 'tabs'); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Evening');
  const plate = h('div', 'plate'), stage = h('div', 'stage'), say = h('p', 'say'), acts = h('div', 'controls'), all = h('div', 'all16');
  say.setAttribute('role', 'status');
  const mem = EVENINGS.map(() => ({ vals: [false, false, false, false], done: null, claim: null, show: false }));
  let k = 0, m, last, timer = 0;
  const tabBtns = EVENINGS.map((e, i) => button('', () => { k = i; build(); }));
  tabs.append(...tabBtns);
  const top = h('div', 'evening'), left = h('div', 'left');
  left.append(tabs, plate, say, acts); top.append(left, stage); el.append(top, all);

  function build() {
    const e = EVENINGS[k];
    m = makeMachine({ f: { names: TOPPINGS, clauses: e.clauses }, cell: 20, start: mem[k].vals, tag: (i) => `<i>${icon[TOPPINGS[i]]}</i>${TOPPINGS[i]}`,
      guest: (j) => `<b>${e.guests[j]}</b> <span>${wishes(TOPPINGS, e.clauses[j])}</span>`, onChange });
    stage.replaceChildren(m.el); m.init();
  }
  function onChange(s) { last = s; mem[k].vals = s.vals; if (s.lit.every(Boolean)) { mem[k].done = 'won'; mem[k].claim = null; } clearTimeout(timer);
    el.classList.remove('won'); if (s.lit.every(Boolean)) timer = setTimeout(() => el.classList.add('won'), s.arrive); render(); }
  const list = (a) => (a.length < 2 ? a[0] : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
  function render() {
    const e = EVENINGS[k], me = mem[k], out = leftOut(e.clauses, last.vals), won = !out.length;
    tabBtns.forEach((b, i) => { b.innerHTML = `${EVENINGS[i].name}${mem[i].done ? ` <span class="tick">${mem[i].done === 'won' ? '✓' : '✗'}</span>` : ''}`; b.setAttribute('aria-pressed', i === k);
      b.setAttribute('aria-label', EVENINGS[i].name + (mem[i].done === 'won' ? ', everyone happy' : mem[i].done ? ', cannot be done' : '')); });
    plate.innerHTML = pizzaSVG(TOPPINGS, last.vals); plate.setAttribute('role', 'img'); plate.setAttribute('aria-label', `The pizza: ${pizzaName(TOPPINGS, last.vals)}`);
    const name = pizzaName(TOPPINGS, last.vals), Name = name[0].toUpperCase() + name.slice(1);
    let text = won ? `<b>${Name}.</b> Everyone gets a wish. ${e.name} is saved.` : `<b>${Name}.</b> ${list(out.map((j) => e.guests[j]))} ${out.length > 1 ? 'get' : 'gets'} nothing from ${out.length > 1 ? 'their lists' : 'their list'}.`;
    if (me.claim === 'right' && !me.show) text += ' You were right: it isn’t you.';
    if (me.claim === 'wrong' && !won) text = `It can be done, so it’s worth another try. ${text}`;
    if (won && mem.every((x) => x.done)) text += ' That settles all three evenings.';
    say.innerHTML = text;
    acts.replaceChildren();
    if (!me.done && me.claim !== 'wrong') acts.append(button('It can’t be done', () => { const ok = !allSettings(4).some((v) => !leftOut(e.clauses, v).length);
      me.claim = ok ? 'right' : 'wrong'; if (ok) { me.done = 'cannot'; me.show = true; } render(); say.tabIndex = -1; say.focus({ preventScroll: true }); }, 'primary'));
    if (me.done || me.claim === 'wrong') acts.append(button(me.show ? 'Hide the 16 pizzas' : 'Show all 16 pizzas', () => { me.show = !me.show; render(); acts.querySelector('button')?.focus({ preventScroll: true }); }));
    const next = [1, 2].map((d) => (k + d) % 3).find((i) => !mem[i].done);
    if (me.done && next !== undefined) acts.append(button(`On to ${EVENINGS[next].name}`, () => { k = next; build(); tabBtns[k].focus({ preventScroll: true }); }, 'primary'));
    sixteen(e, me);
  }
  function sixteen(e, me) {
    all.hidden = !me.show; if (!me.show) { all.replaceChildren(); return; }
    const sets = allSettings(4), ok = sets.filter((v) => !leftOut(e.clauses, v).length).length;
    if (all.dataset.k !== String(k) || !all.firstChild) {
      all.dataset.k = k;
      const p = h('p'); p.innerHTML = ok ? `Four toppings make 16 pizzas. ${ok === 1 ? 'Only one of them pleases' : `${ok} of them please`} everyone.`
        : '<b>You’re right, it isn’t you.</b> Four toppings make 16 pizzas, and every one of them leaves somebody out. Touch one to see it on the machine.';
      const grid = h('div', 'grid16');
      sets.forEach((v) => { const out = leftOut(e.clauses, v), b = button('', () => { m.set(v); stage.scrollIntoView({ block: 'nearest' }); });
        b.className = out.length ? '' : 'ok'; b.innerHTML = `${pizzaSVG(TOPPINGS, v)}<span>${out.length ? `without ${list(out.map((j) => e.guests[j]))}` : 'everyone'}</span>`;
        b.setAttribute('aria-label', `${pizzaName(TOPPINGS, v)}: ${out.length ? `leaves out ${list(out.map((j) => e.guests[j]))}` : 'everyone gets a wish'}`); grid.append(b); });
      all.replaceChildren(p, grid);
    }
    [...all.querySelectorAll('button')].forEach((b, i) => b.setAttribute('aria-pressed', sets[i].every((x, q) => x === last.vals[q])));
  }
  build();
}
