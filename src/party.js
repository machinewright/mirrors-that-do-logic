// The evenings: friends sharing one pizza. A wish list is a clause: the friend is happy if at least one wish comes true.
export const TOPPINGS = ['olives', 'onion', 'chilli', 'corn'];
export const EVENINGS = [
  { name: 'Friday', guests: ['Ada', 'Ben', 'Cleo', 'Dev', 'Esra', 'Finn', 'Gil'],
    clauses: [[1, 2], [1, -2, 3], [2, 3, 4], [-1, -3], [1, -4], [-2, -3, 4], [-2, 3, -4]] },
  { name: 'Saturday', guests: ['Gwen', 'Hana', 'Ivo', 'Jin', 'Kemi', 'Lou', 'Mia'],
    clauses: [[-1, -4], [1, 2, 3], [1, -2], [-1, 3, 4], [1, -3], [-1, -2], [2, -3, 4]] },
  { name: 'Sunday', guests: ['Noor', 'Otto', 'Pia', 'Quin', 'Ravi', 'Sol', 'Tom'],
    clauses: [[3, 4], [-1, -3, 4], [2, -4], [1, 2], [-3, -4], [-1, -2, 3], [1, 3]] },
];
export const wish = (names, l) => (l < 0 ? 'no ' : '') + names[Math.abs(l) - 1];
export function wishes(names, c) { // "olives, onion or no corn"
  const w = c.map((l) => wish(names, l));
  return w.length < 2 ? w[0] : `${w.slice(0, -1).join(', ')} or ${w.at(-1)}`;
}
// vals[i]: true, false or null (undecided). A clause is +1 granted, -1 lost whatever happens, 0 still open.
export function clauseState(c, vals) {
  let open = false;
  for (const l of c) { const v = vals[Math.abs(l) - 1]; if (v === null) open = true; else if (v === l > 0) return 1; }
  return open ? 0 : -1;
}
export const allSettings = (n) => Array.from({ length: 2 ** n }, (_, a) => Array.from({ length: n }, (_, i) => ((a >> (n - 1 - i)) & 1) === 1));
export const leftOut = (clauses, vals) => clauses.map((c, j) => (clauseState(c, vals) < 0 ? j : -1)).filter((j) => j >= 0);
// "olives and corn" / "olives, onion and corn" / "no toppings"
export function pizzaName(names, vals) {
  const on = names.filter((_, i) => vals[i]);
  return on.length < 2 ? on[0] ?? 'no toppings' : `${on.slice(0, -1).join(', ')} and ${on.at(-1)}`;
}
// Decide the switches from left to right, "yes" first; back up as soon as a clause is lost. Each step is one position
// looked at: { vals, lost: index of a lost clause or -1, found }. Stops at the first setting that grants everything.
export function* search(n, clauses) {
  const vals = Array(n).fill(null);
  function* go(i) {
    const lost = clauses.findIndex((c) => clauseState(c, vals) < 0), found = lost < 0 && i === n;
    yield { vals: vals.slice(), lost, found };
    if (lost >= 0 || found) return found;
    for (const v of [true, false]) { vals[i] = v; if (yield* go(i + 1)) return true; }
    vals[i] = null; return false;
  }
  return yield* go(0);
}
