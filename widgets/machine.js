// Type a formula, get a machine. data-*: formula, presets ("name=formula;..."), unbolt, solver, locked, pizza (toppings and wishes in words).
import { parseCNF, clauseText, satisfiable } from '../src/cnf.js';
import { makeMachine } from '../src/bench.js';
import { wishes } from '../src/party.js';
import { h, button } from '../src/dom.js';

export function mount(el, opts) {
  const form = h('form', 'controls'), input = h('input', 'formula'), row = h('div', 'controls'), err = h('p', 'err'), holder = h('div'), acts = h('div', 'controls'), say = h('p', 'say'), side = h('div', 'side');
  input.type = 'text'; input.value = opts.formula || opts.presets.split(';')[0].split('=')[1]; input.setAttribute('aria-label', 'Formula'); input.spellcheck = false; input.autocapitalize = 'off';
  const go = button('Build it', null, 'primary'); go.type = 'submit'; form.append(input, go);
  err.setAttribute('role', 'alert'); say.setAttribute('role', 'status');
  for (const p of opts.presets?.split(';') || []) { const [name, formula] = p.split('='); row.append(button(name, () => { input.value = formula; build(); })); }
  if (opts.locked !== '1') el.append(form); if (opts.presets) el.append(row);
  side.append(acts, say); el.append(err, holder, side);
  let f, m, answer = '', last;
  form.onsubmit = (e) => { e.preventDefault(); build(); };
  function build() {
    try { f = parseCNF(input.value); } catch (e) { err.textContent = e.message; return; }
    err.textContent = ''; answer = '';
    const pizza = opts.pizza === '1', who = (opts.guests || '').split(',');
    m = makeMachine({ f, unbolt: opts.unbolt === '1', cell: 19, values: pizza ? ['yes', 'no'] : ['true', 'false'],
      guest: (j) => (pizza ? `<b>${who[j]}</b> <span>${wishes(f.names, f.clauses[j])}</span>` : `<span>${clauseText(f.names, f.clauses[j])}</span>`),
      onChange: (s) => { last = s; answer = ''; render(); } });
    holder.replaceChildren(m.el);
    acts.replaceChildren();
    if (opts.solver === '1') acts.append(button('Can it be solved?', () => { const v = satisfiable(f.names.length, f.clauses);
      answer = v ? `<b>Yes.</b> For example ${f.names.map((x, i) => `${x} = ${v[i]}`).join(', ')}.` : '<b>No.</b> I tried every setting of the switches, and none lights every lantern.'; render(); }));
    if (opts.unbolt === '1') acts.append(button('Put the plumbing back', () => m.straighten()));
    m.init();
  }
  function render() {
    const n = last.lit.filter(Boolean).length, all = n === last.lit.length;
    say.innerHTML = answer || `${last.lit.length === 1 ? (n ? 'The lantern is lit' : 'The lantern is dark') : `${n} of ${last.lit.length} lanterns lit`}${last.bent ? `, ${last.bent} piece${last.bent > 1 ? 's' : ''} of plumbing flipped` : ''}.${all && last.lit.length > 1 ? ' <b>Every lantern is lit, so these settings make the whole formula true.</b>' : ''}`;
  }
  build();
}
