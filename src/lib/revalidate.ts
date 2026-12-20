// After a save, refresh the cached copy of each affected page.
// - Vercel: ask Vercel to rebuild each page (on-demand ISR). Needs ISR_BYPASS_TOKEN.
// - AWS Amplify: purge the pages from Amplify's edge cache through Astro's cache provider (pass `Astro.cache`);
//   the next visit renders them fresh. No token is needed there.
// A 404 is fine (a deleted post). Locally pages are rendered fresh anyway.
// How long Amplify's edge keeps a public page (seconds), then serves it stale while it refreshes. Used by routeRules in
// astro.config.mjs and by pages/[...slug].astro. Tag `pages` lets a settings change purge them all at once.
export const pageCache = { maxAge: 3600, swr: 86_400, tags: ['pages'] };

type Cache = { enabled?: boolean; invalidate(options: { path?: string; tags?: string | string[] }): Promise<void> };

export async function revalidate(origin: string, paths: string[], cache?: Cache) {
  const unique = [...new Set(paths)];
  if (!process.env.VERCEL) {
    if (!cache?.enabled || !unique.length) return { ok: true, skipped: true };
    try {
      // Site-wide changes (settings) purge everything tagged `pages` in one call (see routeRules in astro.config.mjs).
      if (unique.length > 20) await cache.invalidate({ tags: 'pages' });
      // Amplify's edge passes paths to the server without the trailing slash, so cached pages carry that spelling; purge both.
      else await Promise.all(unique.flatMap((p) => [...new Set([p, p.replace(/(.)\/$/, '$1')])]).map((path) => cache.invalidate({ path })));
      return { ok: true, skipped: false };
    } catch (err) {
      console.error('[cms] cache purge failed for', unique, err);
      return { ok: false, skipped: false };
    }
  }
  const token = process.env.ISR_BYPASS_TOKEN;
  if (!token) return { ok: true, skipped: true };
  // In batches, so a site-wide change (every page) does not open dozens of database connections at once.
  const results: PromiseSettledResult<Response>[] = [];
  for (let i = 0; i < unique.length; i += 15) {
    results.push(...await Promise.allSettled(
      unique.slice(i, i + 15).map((p) => fetch(new URL(p, origin), { method: 'HEAD', headers: { 'x-prerender-revalidate': token } })),
    ));
  }
  const failed = unique.filter((_, i) => results[i].status === 'rejected' || (results[i] as PromiseFulfilledResult<Response>).value.status >= 500);
  if (failed.length) console.error('[cms] revalidate failed for', failed);
  return { ok: failed.length === 0, skipped: false };
}
