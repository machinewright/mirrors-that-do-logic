// A pizza with any of the four toppings, as an SVG string. Positions are fixed, so a topping always lands on the same places.
const P = (r, a) => [Math.round(1000 + r * Math.cos(a) * 10) / 10, Math.round(1000 + r * Math.sin(a) * 10) / 10];
const ring = (n, r, off) => Array.from({ length: n }, (_, k) => P(r, off + (k * 2 * Math.PI) / n));
const DRAW = {
  olives: () => [...ring(7, 58, 0.2), ...ring(3, 24, 0.9)].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="none" stroke="#2b3026" stroke-width="5"/>`),
  onion: () => [...ring(6, 46, 0.75), ...ring(2, 14, 0.1)].map(([x, y], k) => `<g transform="translate(${x} ${y}) rotate(${k * 67})"><path d="M-12 4A12 12 0 0 1 12 4" fill="none" stroke="#a7447c" stroke-width="3.4"/><path d="M-7 5A7 7 0 0 1 7 5" fill="none" stroke="#f0d4e6" stroke-width="2.6"/></g>`),
  chilli: () => [...ring(6, 64, 0.62), ...ring(3, 34, 0.25)].map(([x, y], k) => `<path transform="translate(${x} ${y}) rotate(${k * 49 + 20})" d="M-12 -2Q0 8 12 -5Q4 12 -8 5Z" fill="#c8281c"/>`),
  corn: () => [...ring(13, 69, 0.1), ...ring(9, 38, 0.5), ...ring(5, 19, 0.2)].map(([x, y], k) => `<rect transform="translate(${x} ${y}) rotate(${k * 37})" x="-4" y="-3.4" width="8" height="6.8" rx="2.4" fill="#ffd23c" stroke="#c98f0c" stroke-width="1"/>`),
};
export function pizzaSVG(names, vals) {
  return `<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="104" r="93" fill="#000" opacity=".28"/><circle cx="100" cy="100" r="93" fill="#b96f2e"/>`
    + `<circle cx="100" cy="100" r="90" fill="#dc9a4b"/><circle cx="100" cy="100" r="80" fill="#c8452b"/><path d="M100 24C142 20 178 60 174 100S142 178 100 175 24 142 26 100 58 28 100 24Z" fill="#f2cf83"/>`
    + `<g fill="#f8e2ab">${ring(5, 48, 1.1).map(([x, y], k) => `<ellipse cx="${x}" cy="${y}" rx="${15 + (k % 2) * 4}" ry="11"/>`).join('')}</g>`
    + names.map((t, i) => (vals[i] ? `<g>${DRAW[t]().join('').replace(/<circle cx="0" cy="0" r="0"\/>/g, '')}</g>` : '')).join('') + '</svg>';
}
