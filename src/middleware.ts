// 1. The CMS lives at /_emdash/admin. cmsGuard adds its lock switch (EMDASH_ADMIN_LOCKED=1) and the photo upload checks.
// 2. Public pages get the contact details saved in the CMS swapped in (see lib/settings.ts).
// 3. Copies on AWS Amplify's test address (*.amplify.app) are kept out of Google.
import './lib/rds-ca';
import { defineMiddleware } from 'astro:middleware';
import { cmsGuard } from './lib/cms-guard';
import { savedSettings, replacements, applyReplacements } from './lib/settings';

export const onRequest = defineMiddleware(async (context, next) => {
  if (context.isPrerendered) return next();
  const { pathname, search } = context.url;
  // One address per site: www redirects to the main domain.
  if (context.url.hostname === 'www.mountbell.com') return context.redirect(`https://mountbell.com${pathname}${search}`, 308);
  // The old admin's other pages.
  if (pathname.startsWith('/admin/') && pathname !== '/admin/') return context.redirect('/_emdash/admin', 302);
  // Page addresses end with a slash. Files (a dot in the last part) and Astro's and the CMS's own /_ paths do not.
  const reading = context.request.method === 'GET' || context.request.method === 'HEAD';
  if (reading && !/^\/[_@]/.test(pathname) && !/(\/|\.[^/]*)$/.test(pathname)) return context.redirect(`${pathname}/${search}`, 308);

  let response = await cmsGuard(context, next);
  if (!/^\/([_@]|api\/|account\/)/.test(pathname) && response.headers.get('content-type')?.includes('text/html')) response = await withSavedDetails(response);
  // Some responses (redirects, fetched bodies) have headers that cannot be changed, so they are copied.
  const headers = new Headers(response.headers);
  // The CDN keeps each public page for a minute, so a busy moment does not open a database connection per visit.
  if (isPublicPage(context.request, context.url, response)) headers.set('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300');
  if (context.url.hostname.endsWith('.amplify.app')) headers.set('X-Robots-Tag', 'noindex');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
});

/** Whether the CDN may keep this response: a public page, not for signed-in editors, previews, the CMS or forms. */
function isPublicPage(request: Request, url: URL, response: Response) {
  return request.method === 'GET' && response.status === 200 && !url.search && !/^\/([_@]|api\/|account\/|admin\/)/.test(url.pathname)
    && !request.headers.has('cookie') && !response.headers.has('set-cookie')
    && !!response.headers.get('content-type')?.startsWith('text/html');
}

async function withSavedDetails(response: Response): Promise<Response> {
  let pairs: [string, string][];
  try {
    pairs = replacements(await savedSettings());
  } catch (err) {
    console.error('[cms] could not read contact details, using built-in ones', err);
    return response;
  }
  if (!pairs.length) return response;
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  return new Response(applyReplacements(await response.text(), pairs), { status: response.status, statusText: response.statusText, headers });
}
