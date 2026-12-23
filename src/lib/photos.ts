// A photo is either one of the built-in destination photos (a name such as "kerala", served from /public/img/dest)
// or the address of a photo in the CMS's media library.
import { photoAlt } from '../data/site';

const LIBRARY = '/_emdash/api/media/file/';

export function photoSrc(img: string, size: 'wide' | 'mid') {
  if (!img.startsWith('/') && !/^https?:/.test(img)) return `/img/dest/${img}-${size}.webp`;
  // Library photos are made smaller on request by Astro's image endpoint, which only accepts addresses on this
  // site's own host (EMDASH_SITE_URL). Without that setting the photo is used as it is.
  const siteUrl = process.env.EMDASH_SITE_URL;
  if (!siteUrl || !img.startsWith(LIBRARY) || /\.(svg|gif)$/i.test(img)) return img;
  return `/_image?href=${encodeURIComponent(new URL(img, siteUrl).href)}&w=${size === 'wide' ? 1400 : 800}&f=webp&q=82`;
}

export const photoAltFor = (img: string) => photoAlt[img] ?? '';
