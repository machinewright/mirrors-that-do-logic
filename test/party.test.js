import test from 'node:test';
import assert from 'node:assert/strict';
import { EVENINGS, TOPPINGS, search, clauseState, allSettings, leftOut, wishes, pizzaName } from '../src/party.js';
import { satisfiable, holds } from '../src/cnf.js';
import { span } from '../widgets/taste.js';

const count = (cl) => { let k = 0; for (let a = 0; a < 16; a++) if (cl.every((c) => holds(c, [0, 1, 2, 3].map((i) => !!(a >> i & 1))))) k++; return k; };
test('evenings: seven friends each; two pizzas work on Friday, none on Saturday, one on Sunday', () => {
  assert.deepEqual(EVENINGS.map((e) => count(e.clauses)), [2, 0, 1]);
  for (const e of EVENINGS) { assert.equal(e.clauses.length, 7); assert.equal(e.guests.length, 7); assert.equal(new Set(e.guests).size, 7);
    e.clauses.forEach((_, j) => assert.ok(count(e.clauses.filter((_, i) => i !== j)) > count(e.clauses))); } // nobody is there for show
  assert.ok(EVENINGS.every((e) => leftOut(e.clauses, [false, false, false, false]).length)); // none is won before you start
});
test('search agrees with brute force, sees nothing twice and is right about each position', () => {
  let s = 3; const rnd = (k) => { s = (s * 1664525 + 1013904223) >>> 0; return Math.floor(s / 2 ** 32 * k); };
  for (let t = 0; t < 2000; t++) {
    const n = 1 + rnd(5), cl = Array.from({ length: 1 + rnd(12) }, () => Array.from({ length: 1 + rnd(3) }, () => (rnd(2) ? 1 : -1) * (1 + rnd(n))));
    const it = search(n, cl), seen = new Set(); let r;
    while (!(r = it.next()).done) { const { vals, lost, found } = r.value, k = JSON.stringify(vals); assert.ok(!seen.has(k)); seen.add(k);
      const ext = allSettings(n).filter((v) => vals.every((x, i) => x === null || x === v[i]));
      if (lost >= 0) assert.ok(ext.every((v) => !holds(cl[lost], v)));
      if (found) assert.ok(!vals.includes(null) && cl.every((c) => holds(c, vals))); }
    assert.equal(r.value, !!satisfiable(n, cl)); assert.ok(seen.size <= 2 ** (n + 1) - 1);
  }
});
test('words', () => {
  assert.equal(wishes(TOPPINGS, [1, -2, 3]), 'olives, no onion or chilli'); assert.equal(wishes(TOPPINGS, [-1, 4]), 'no olives or corn');
  assert.equal(pizzaName(TOPPINGS, [true, false, true, true]), 'olives, chilli and corn'); assert.equal(pizzaName(TOPPINGS, [false, false, false, false]), 'no toppings');
  assert.equal(clauseState([1, -2], [false, null]), 0); assert.equal(clauseState([1, -2], [false, true]), -1);
  assert.equal(span(2 ** 4), '16 seconds'); assert.equal(span(2 ** 10), '17 minutes'); assert.equal(span(2 ** 20), '12 days'); assert.equal(span(2 ** 30), '34 years'); assert.equal(span(2 ** 50), '36 million years');
});
