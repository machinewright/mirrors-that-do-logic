// Bundle the page into one HTML file, to look at from disk. Usage: node proto/preview.mjs <path to esbuild main.js> <out.html>
import fs from 'node:fs';
const [esPath, out] = process.argv.slice(2), es = await import(esPath), R = new URL('..', import.meta.url).pathname, W = fs.readdirSync(R + 'widgets').map((f) => f.replace('.js', ''));
const entry = `${W.map((w) => `import * as ${w} from './widgets/${w}.js';`).join('\n')}\nconst all = {${W}};\nfor (const el of document.querySelectorAll('[data-widget]')) all[el.dataset.widget].mount(el, { ...el.dataset });`;
const a = (await es.build({ stdin: { contents: entry, resolveDir: R }, bundle: true, write: false, format: 'iife', logLevel: 'error' })).outputFiles[0].text;
const css = (await es.build({ entryPoints: [R + 'style.css'], bundle: true, write: false, loader: { '.woff2': 'dataurl' } })).outputFiles[0].text;
fs.writeFileSync(out, fs.readFileSync(R + 'index.html', 'utf8').replace(/<link rel="preload.*\n/, '').replace('<link rel="stylesheet" href="style.css">', () => `<style>${css}</style>`)
  .replace(/<script type="module".*<\/script>\n/, '').replace('</body>', () => `<script>${a.replace(/<\/script/g, '<\\/script')}</script></body>`));
