// How long to taste every pizza, one a second.
import { h } from '../src/dom.js';
export function span(s) { // seconds -> words
  const Y = 31557600, f = (x, u) => { const v = x >= 10 ? Math.round(x) : Math.round(x * 10) / 10; return `${v.toLocaleString('en-US')} ${u}${v === 1 ? '' : 's'}`; };
  if (s < 60) return f(s, 'second'); if (s < 3600) return f(s / 60, 'minute'); if (s < 86400) return f(s / 3600, 'hour'); if (s < Y) return f(s / 86400, 'day');
  const y = s / Y; return y < 1e6 ? f(y, 'year') : y < 1e9 ? `${f(y / 1e6, 'million year')}` : `${f(y / 1e9, 'billion year')}`;
}
export function mount(el) {
  const lab = h('label'), r = h('input'), big = h('p', 'bigline'), small = h('p', 'note');
  r.type = 'range'; r.min = 4; r.max = 60; r.value = 20; lab.append('Toppings on the menu', r); el.append(lab, big, small);
  const go = () => { const n = +r.value, c = 2 ** n; r.setAttribute('aria-valuetext', `${n} toppings`);
    big.innerHTML = `<b>${n} toppings</b> make <b>${(2n ** BigInt(n)).toLocaleString('en-US')}</b> pizzas.`;
    small.textContent = `Looking at one a second: ${span(c)}. At a billion a second: ${c / 1e9 < 1 ? 'less than a second' : span(c / 1e9)}.`; };
  r.oninput = go; go();
}
