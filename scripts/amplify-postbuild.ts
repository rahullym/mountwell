// Runs after `astro build` in `npm run build:amplify`: trailing-slash fixes for AWS Amplify Hosting,
// so page addresses always end with a slash (see src/middleware.ts).
import { copyFileSync, cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

// 0. The adapter copies every traced package to the top level of the bundle's node_modules, so where npm keeps a second
//    version nested the versions were merged and the server failed to start. Those are copied again as npm installed them.
const bundleModules = '.amplify/compute/default/node_modules';
const packagesIn = (dir: string): string[] => existsSync(dir)
  ? readdirSync(dir).filter((n) => !n.startsWith('.')).flatMap((n) => n.startsWith('@') ? readdirSync(path.join(dir, n)).map((m) => `${n}/${m}`) : [n])
  : [];
const bundled = new Set(packagesIn(bundleModules));
const recopy = new Set<string>();
for (const pkg of bundled) {
  const nested = packagesIn(path.join('node_modules', pkg, 'node_modules')).filter((dep) => bundled.has(dep));
  if (nested.length) recopy.add(pkg);
  for (const dep of nested) recopy.add(dep);
}
for (const pkg of recopy) {
  const dest = path.join(bundleModules, pkg);
  rmSync(dest, { recursive: true, force: true });
  if (existsSync(path.join('node_modules', pkg))) cpSync(path.join('node_modules', pkg), dest, { recursive: true, dereference: true });
}
console.log(`amplify-postbuild: restored nested dependency versions for ${[...recopy].join(', ') || 'none'}`);

// 0b. The sitemap integration writes its files after the adapter has copied the static files, so they are copied here.
const sitemaps = readdirSync('dist/client').filter((f) => /^sitemap.*\.xml$/.test(f));
if (!sitemaps.length) throw new Error('amplify-postbuild: no sitemap files found in dist/client');
for (const f of sitemaps) copyFileSync(`dist/client/${f}`, `.amplify/static/${f}`);

// 1. Amplify strips the trailing slash from the path before it forwards a request to the server
//    (compute), so Astro would answer /faq/ with a redirect to /faq/ forever. Amplify's routes already
//    redirect /faq to /faq/ at the edge, so the server puts the slash back on page paths before Astro
//    sees them (not on files like /sitemap.xml, nor Astro's internal /_image and /_server-islands).
const entry = '.amplify/compute/default/server/entry.mjs';
const find = 'const url = new URL(req.url ?? "/", `${protocol}://${authority}`);';
const src = readFileSync(entry, 'utf8');
if (src.split(find).length !== 2) {
  throw new Error(`amplify-postbuild: expected one "${find}" in ${entry}; the Amplify adapter changed, check the fix still applies.`);
}
const fix = `${find}
\t\t\tif (!url.pathname.endsWith("/") && !url.pathname.startsWith("/_") && !/\\.[^/]+$/.test(url.pathname)) url.pathname += "/";`;
writeFileSync(entry, src.replace(find, () => fix));

type Route = { source: string; target: { kind: string; statusCode?: number; targetUri?: string }; fallback?: unknown };
const manifestFile = '.amplify/deployment-manifest.json';
const manifest = JSON.parse(readFileSync(manifestFile, 'utf8')) as { routes: Route[] };

// 2. Any page address without its trailing slash (/faq, /services/tanks/silos) gets a 308 to the address with it. The rule
//    goes before the first page route, because the adapter's page routes also match addresses without the slash. The
//    redirects from astro.config.mjs are moved ahead of it, so an old address goes to its new page in one step. Files (a
//    dot in the last segment), Astro's and the CMS's /_ paths are left alone.
const redirects = manifest.routes.filter((r) => r.target.kind === 'redirect');
const others = manifest.routes.filter((r) => r.target.kind !== 'redirect');
const first = others.findIndex((r) => r.target.kind === 'compute' && !/^\^\\?\/_/.test(r.source));
if (first < 0) throw new Error(`amplify-postbuild: no page route found in ${manifestFile}`);
// Files in the root of public/ (/robots.txt, /favicon.png) would also match the page route, so they are served first.
const rootFiles = readdirSync('.amplify/static', { withFileTypes: true }).filter((e) => e.isFile() && !e.name.endsWith('.html')).map((e) => e.name.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'));
const files: Route = { source: `^\\/(?:${rootFiles.join('|')})$`, target: { kind: 'static' } };
others.splice(first, 0, ...redirects, files, { source: '^(/(?!_)(?:[^/]+/)*[^/.]+)$', target: { kind: 'redirect', statusCode: 308, targetUri: '$1/' }, fallback: { kind: 'static' } });
manifest.routes = others;
writeFileSync(manifestFile, JSON.stringify(manifest, null, 2));
console.log('amplify-postbuild: trailing-slash fixes applied');
