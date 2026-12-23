// @ts-check
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import amplify from '@aws-amplifygen3/adapter-astro';
import node from '@astrojs/node';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import emdash, { local } from 'emdash/astro';
import { postgres, sqlite } from 'emdash/db';
import { passwordLogin } from './src/auth/password/index.ts';
import { pages } from './src/data/pages/index.ts';
import { MAX_UPLOAD_MB } from './src/lib/uploads.ts';
import { moved } from './redirects.mjs';

// Makes local settings available as process.env, as they are on the host. Already-set values win.
for (const file of ['.env.local', '.env']) if (existsSync(file)) loadEnvFile(file);

// Hosting: AWS Amplify Hosting with DEPLOY_TARGET=amplify (`npm run build:amplify`, see amplify.jsonc), with content
// in Postgres (DATABASE_URL) and photos in S3 (S3_*). Otherwise a local Node server with SQLite and ./uploads.
const onAmplify = process.env.DEPLOY_TARGET === 'amplify';
const databaseUrl = process.env.DATABASE_URL;
const siteUrl = process.env.EMDASH_SITE_URL ?? '';
const siteHost = URL.canParse(siteUrl) ? new URL(siteUrl).hostname : undefined;
const file = (/** @type {string} */ path) => new URL(path, import.meta.url);

export default defineConfig({
  site: 'https://mountbell.com',
  output: 'server',
  // BASE_PATH is only set by the GitHub Pages preview build
  base: process.env.BASE_PATH || '/',
  // Page addresses end with a slash (src/middleware.ts). Astro's own setting would break the CMS's API addresses.
  trailingSlash: 'ignore',
  adapter: onAmplify ? amplify() : node({ mode: 'standalone' }),
  // Amplify has no session store; admin sign-ins are kept in Postgres.
  ...(databaseUrl && { session: { driver: { entrypoint: file('./src/lib/session-driver.ts') }, ttl: 60 * 60 * 24 * 30 } }),
  image: {
    // A local copy of Astro's own image service, which the Amplify adapter leaves alone.
    service: { entrypoint: './src/lib/image-service.ts' },
    domains: siteHost ? [siteHost] : [],
  },
  security: {
    checkOrigin: true,
    allowedDomains: [
      { hostname: 'mountbell.com', protocol: 'https' },
      { hostname: 'www.mountbell.com', protocol: 'https' },
      ...(onAmplify ? [{ hostname: '**.amplify.app', protocol: /** @type {const} */ ('https') }] : [{ hostname: 'localhost' }]),
    ],
  },
  redirects: {
    ...Object.fromEntries(Object.entries(moved).map(([from, to]) => [from.replace(/\/$/, ''), { status: /** @type {const} */ (301), destination: to }])),
    // The old admin's address.
    '/admin': '/_emdash/admin',
  },
  integrations: [
    react(),
    emdash({
      authProviders: [passwordLogin()],
      maxUploadSize: MAX_UPLOAD_MB * 1024 * 1024,
      database: databaseUrl
        ? postgres({ connectionString: databaseUrl, pool: { max: 3, connectionTimeoutMillis: 10_000 } })
        : sqlite({ url: 'file:./data.db' }),
      storage: process.env.S3_BUCKET
        ? {
            entrypoint: fileURLToPath(file('./src/lib/s3-storage.ts')),
            // Named here so the admin's security policy lets the browser upload straight to the bucket.
            config: { endpoint: process.env.S3_ENDPOINT || 'https://s3.us-east-1.amazonaws.com' },
          }
        : local({ directory: './uploads', baseUrl: '/_emdash/api/media/file' }),
    }),
    // Pages marked noindex stay out of the sitemap. Remove /about-us/team/ once adviser profiles are added.
    // Inner pages are not found by the sitemap scan, so they are listed here. Blog posts are in /sitemap-blog.xml.
    sitemap({
      customPages: ['/', ...pages.filter((p) => !p.noindex).map((p) => p.path)].map((p) => `https://mountbell.com${p}`),
      filter: (page) => !/^\/(image-credits|about-us\/team|admin|account|_emdash)(\/|$)/.test(new URL(page).pathname),
    }),
  ],
  devToolbar: { enabled: false },
});
