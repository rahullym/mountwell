import { copyFile, readdir, readFile, writeFile } from 'node:fs/promises';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';
import amplify from '@aws-amplifygen3/adapter-astro';
import { pages } from './src/data/pages/index.ts';
import { moved, htaccess } from './redirects.mjs';
import { pageCache } from './src/lib/revalidate.ts';

// Writes dist/.htaccess so Apache/LiteSpeed hosts (Hostinger) send real 301s for the old URLs.
const apacheRedirects = {
  name: 'apache-redirects',
  hooks: {
    'astro:build:done': async ({ dir }) => writeFile(new URL('.htaccess', dir), htaccess()),
  },
};

// Admin pages and /api/ routes must never be cached. The adapter writes their routes without the trailing slash this
// site uses (^/admin/edit$), so /admin/edit/ would fall through to the cached catch-all route.
// This rewrites them to accept the slash. It fails the build if the routes are not where expected.
const adminRoutesFix = {
  name: 'admin-routes-fix',
  hooks: {
    'astro:build:done': async () => {
      const file = new URL('./.vercel/output/config.json', import.meta.url);
      const config = JSON.parse(await readFile(file, 'utf8'));
      let fixed = 0;
      let api = 0;
      for (const r of config.routes) {
        if (typeof r.src !== 'string' || r.dest !== '_render') continue;
        if (/^\^\/admin(\/[a-z]+)?\$$/.test(r.src)) fixed++;
        else if (/^\^\/api\/[a-z]+\$$/.test(r.src)) api++;
        else continue;
        r.src = r.src.replace(/\$$/, '/?$');
      }
      if (fixed < 5) throw new Error(`admin-routes-fix: expected 5 admin routes in .vercel/output/config.json, found ${fixed}`);
      if (api < 1) throw new Error('admin-routes-fix: expected the /api/lead route in .vercel/output/config.json');
      await writeFile(file, JSON.stringify(config, null, '\t'));
    },
  },
};

// Amplify output fixes, run after the adapter has written .amplify/:
// 1. With trailingSlash 'ignore' the catch-all page route ([...slug]) also matches files such as /favicon.png and
//    /robots.txt, and it is listed before the static files, so they 404ed. Paths ending in a file extension are left to
//    the static files (and fall back to the server when there is no such file).
// 2. The sitemap integration writes its files after the adapter has copied the static files, so copy them over.
// It fails the build if the output is not where expected.
const amplifyFixes = {
  name: 'amplify-fixes',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const out = new URL('./.amplify/', import.meta.url);
      const file = new URL('deployment-manifest.json', out);
      const manifest = JSON.parse(await readFile(file, 'utf8'));
      const catchAll = manifest.routes.filter((r) => r.source === '^(?:\\/(.*?))?\\/?$' && r.target?.kind === 'compute');
      if (catchAll.length !== 1) throw new Error(`amplify-fixes: expected 1 catch-all compute route in ${file.pathname}, found ${catchAll.length}`);
      catchAll[0].source = '^(?!.*\\.[A-Za-z0-9]+$)(?:\\/(.*?))?\\/?$';
      await writeFile(file, JSON.stringify(manifest, null, 2));
      const sitemaps = (await readdir(dir)).filter((f) => /^sitemap.*\.xml$/.test(f));
      if (!sitemaps.length) throw new Error('amplify-fixes: no sitemap files found');
      await Promise.all(sitemaps.map((f) => copyFile(new URL(f, dir), new URL(`static/${f}`, out))));
    },
  },
};

// Hosting: Vercel by default (the live site). `npm run build:amplify` (DEPLOY_TARGET=amplify) builds for AWS Amplify Hosting.
const onAmplify = process.env.DEPLOY_TARGET === 'amplify';

// Pages rendered on request are cached on Vercel's edge. With ISR_BYPASS_TOKEN set, the CMS refreshes
// a page the moment it is saved; without it, cached pages refresh at most a minute later.
const bypassToken = process.env.ISR_BYPASS_TOKEN;
const isr = {
  exclude: [/^\/admin(\/.*)?$/, /^\/api(\/.*)?$/, /^\/media\/.*$/],
  ...(bypassToken ? { bypassToken, expiration: false } : { expiration: 60 }),
};

// On Amplify the adapter installs its own cache provider. Public pages are kept on Amplify's edge for an hour
// (then served stale while they refresh) and the CMS purges a page the moment it is saved (lib/revalidate.ts),
// which replaces Vercel's ISR_BYPASS_TOKEN. Admin, /api/ and /media/ routes are not listed, so they are never cached here
// (/media/ sets its own year-long Cache-Control). Rules match by URL, so the catch-all page ([...slug]) cannot be listed
// (it would match /admin/ too); it sets the same rule itself.
const amplifyRouteRules = Object.fromEntries(
  [
    '/',
    '/blog/[slug]',
    '/sitemap-blog.xml',
    '/image-credits',
    '/tools/australia-pr-points-calculator',
    '/tools/opportunity-card-points-calculator',
    '/tools/immigration-eligibility-checker',
  ].map((route) => [route, pageCache]),
);

export default defineConfig({
  adapter: onAmplify ? amplify() : vercel({ isr }),
  ...(onAmplify && { routeRules: amplifyRouteRules }),
  site: 'https://mountbell.com',
  // BASE_PATH is only set by the GitHub Pages preview build
  base: process.env.BASE_PATH || '/',
  // Amplify's edge hands the server the path without its trailing slash, so 'always' would redirect every page to itself.
  // There the slash is optional; pages still link and point canonical tags at the slash form.
  trailingSlash: onAmplify ? 'ignore' : 'always',
  // Fallback redirect pages for hosts that ignore .htaccess
  redirects: Object.fromEntries(Object.entries(moved).map(([from, to]) => [from.replace(/\/$/, ''), to])),
  // Pages marked noindex stay out of the sitemap. Remove /about-us/team/ once adviser profiles are added.
  // Pages rendered on request are not found by the sitemap scan, so they are listed here. Blog posts are in /sitemap-blog.xml.
  integrations: [sitemap({
    customPages: ['/', ...pages.filter((p) => !p.noindex).map((p) => p.path)].map((p) => `https://mountbell.com${p}`),
    filter: (page) => !/\/(image-credits|about-us\/team)\/$/.test(page),
  }), apacheRedirects, ...(onAmplify ? [amplifyFixes] : [adminRoutesFix])],
});
