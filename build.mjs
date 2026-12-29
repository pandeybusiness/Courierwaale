// Builds src/ into public/. Run: npm run build
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { feature } from 'topojson-client';

const OUT = 'public';
const cfg = JSON.parse(fs.readFileSync('site.config.json', 'utf8'));

// Wipe generated files only. Saved enquiries in api/_data are never touched.
for (const f of fs.existsSync(OUT) ? fs.readdirSync(OUT) : []) {
  if (f !== 'api') fs.rmSync(path.join(OUT, f), { recursive: true, force: true });
}
fs.cpSync('src/static', OUT, {
  recursive: true,
  filter: (_src, dest) => !(dest.includes('_data') && dest.endsWith('.php') && fs.existsSync(dest)),
});

for (const f of ['sofia-sans', 'sofia-sans-extra-condensed']) {
  fs.copyFileSync(`node_modules/@fontsource-variable/${f}/files/${f}-latin-wght-normal.woff2`, `${OUT}/assets/fonts/${f}.woff2`);
}

// Coastlines (Natural Earth 110m, public domain) flattened to rings for the 3D globe texture.
const topo = JSON.parse(fs.readFileSync('node_modules/world-atlas/land-110m.json', 'utf8'));
const land = feature(topo, topo.objects.land);
const rings = [];
for (const f of land.features ?? [land]) {
  const g = f.geometry;
  for (const poly of g.type === 'Polygon' ? [g.coordinates] : g.coordinates) {
    rings.push(poly[0].flatMap(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]));
  }
}
fs.writeFileSync('src/js/land.json', JSON.stringify(rings));

await build({
  entryPoints: ['src/js/main.js'],
  bundle: true, minify: true, splitting: true, format: 'esm', target: 'es2021',
  outdir: `${OUT}/assets/js`, loader: { '.json': 'json' }, legalComments: 'none', logLevel: 'warning',
});
fs.copyFileSync('src/css/site.css', `${OUT}/assets/site.css`);

const v = Date.now().toString(36);
const layout = fs.readFileSync('src/layout.html', 'utf8');
const digits = (s) => s.replace(/\D/g, '');
const vars = {
  name: cfg.name, site: cfg.siteUrl ? cfg.siteUrl.replace(/\/?$/, '/') : '',
  phone1: cfg.phones[0], phone2: cfg.phones[1],
  tel1: `+91${digits(cfg.phones[0])}`, tel2: `+91${digits(cfg.phones[1])}`,
  wa: digits(cfg.whatsapp), v, year: String(new Date().getFullYear()),
  logo: fs.readFileSync('src/logo.svg', 'utf8').trim(),
  // Rendered only once the owner fills them in site.config.json
  address: cfg.address ? `<div><dt>Shop</dt><dd>${cfg.address}</dd></div>` : '',
  email: cfg.email ? `<div><dt>Email</dt><dd><a href="mailto:${cfg.email}">${cfg.email}</a></dd></div>` : '',
  hours: cfg.hours ? `<div><dt>Open</dt><dd>${cfg.hours}</dd></div>` : '',
  map: cfg.mapUrl ? `<a class="btn btn--quiet" href="${cfg.mapUrl}" target="_blank" rel="noopener">Open in Google Maps</a>` : '',
};
const fill = (s, extra = {}) => s.replace(/\{\{(\w+)\}\}/g, (m, k) => {
  const val = { ...vars, ...extra }[k];
  if (val === undefined) throw new Error(`Unknown template value ${m}`);
  return val;
});
for (const file of fs.readdirSync('src/pages')) {
  const raw = fs.readFileSync(`src/pages/${file}`, 'utf8');
  const m = raw.match(/^<!--(\{[\s\S]*?\})-->\s*/);
  const meta = JSON.parse(m[1]);
  const body = fill(raw.slice(m[0].length));
  fs.writeFileSync(`${OUT}/${file}`, fill(layout, { ...meta, body, page: file.replace('.html', '') }));
}
console.log(`Built ${fs.readdirSync('src/pages').length} pages into ${OUT}/`);
