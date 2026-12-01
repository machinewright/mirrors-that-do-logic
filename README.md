# Mirrors that do logic

Interactive essay, sequel to [How do you know 7 is the best?](https://machinewright.github.io/proving-par/): why no program is expected to solve
every mirror puzzle fast. The reader builds logic out of mirrors (switch, fan-out with splitters, free crossings, OR at
a target), compiles any 3-CNF formula into a playable board, searches for a pizza that pleases seven friends, tries to cheat by unbolting the plumbing, and sees ghost
light (essay 1's pruning) slow but not stop the exponential growth on hard formulas.

Live: https://machinewright.github.io/mirrors-that-do-logic/ . Plain HTML/JS modules, no build step. 

- `src/compile.js`: CNF -> board (n variables, m clauses -> (4m+2) x (3n+1)). Flipping any non-switch piece only sends
  light off the board or into a wall, so the board can be fully lit iff the formula is satisfiable.
- `proto/verify.mjs [seed]`: brute force over every orientation of every piece on random small CNFs (seed 1: 2,568
  formulas with up to three variables, 955 unsatisfiable, no mismatch; about 5 minutes).
- `proto/scaling-unsat.mjs`: search positions of the essay-1 solver on unsatisfiable random 3-CNFs at 4.26 clauses
  per variable; writes `src/scaling-data.js` for the chart.
- Widgets: `evening` (the opening: three evenings, one pizza each), `taste`, `gadget` (ASCII-map boards, `src/maps.js`), `machine` (type a formula),
  `searcher` (ghost light and the search tree), `scaling`. `src/bench.js` draws boards turned over their diagonal and animates the light;
  `src/party.js` has the friends, their wishes and the search.
- `proto/preview.mjs` bundles the page into one file to look at from disk; `proto/fuzz.py` uses the page at random against an independent calculation
  (it reads the wishes from the page and traces beams itself), `proto/spots.py` checks particular moments. `scripts/og.py` renders og.png.
- `scripts/publish.sh` publishes to GitHub Pages.
- The pizza rule (each friend wants at least one of their requests met) is from "Pizza Anyone?", 1997 ACM South Central USA contest.
- Engine, ghost tracer and solver come from proving-par.
