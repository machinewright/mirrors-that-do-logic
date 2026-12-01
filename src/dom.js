export const h = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
export function button(text, fn, cls) { const b = h('button', cls); b.type = 'button'; b.textContent = text; if (fn) b.onclick = fn; return b; }
