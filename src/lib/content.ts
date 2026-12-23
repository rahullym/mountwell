// Content that staff edit in the CMS (/_emdash/admin). Every call reads the database, so published edits show at once.
// Each list falls back to the built-in content in src/data/site.ts if the database cannot be read, so a page never breaks.
import { getEmDashEntry } from 'emdash';
import { getDb } from 'emdash/runtime';
import { reviews as staticReviews, faqs as staticFaqs, updates as staticUpdates } from '../data/site';
import type { PortableNode } from './article';

export interface Review { name: string; role: string; text: string }
export interface Faq { q: string; a: string; href?: string; link?: string }
export interface PostCard { slug: string; title: string; tag: string; img: string; excerpt: string; date: Date; updated: Date }
export interface Post extends Omit<PostCard, 'updated'> { alt: string; body: PortableNode[] }
export interface Opening { id: string; title: string; category: string; country: string; location: string; salary: string; summary: string; requirements: string; listed: Date }
export interface UpdateCard { tag: string; img: string; title: string; excerpt: string; href: string }

interface ImageValue { src?: string; alt?: string; meta?: { storageKey?: string } }
type Row = Record<string, unknown>;

const DEFAULT_PHOTO = 'kerala';
function imageOf(value: unknown): { img: string; alt: string } {
  const image = (typeof value === 'string' && value ? JSON.parse(value) : value) as ImageValue | null;
  const img = image?.meta?.storageKey ? `/_emdash/api/media/file/${image.meta.storageKey}` : image?.src;
  return { img: img || DEFAULT_PHOTO, alt: image?.alt ?? '' };
}
const str = (value: unknown) => String(value ?? '').trim();

/** Published entries of a collection. */
async function rows(collection: string): Promise<Row[]> {
  // EmDash creates these tables from the content types, so they are not in the typed schema.
  const db = (await getDb()) as any;
  return db.selectFrom(`ec_${collection}`).selectAll().where('status', '=', 'published').where('deleted_at', 'is', null).execute();
}
const byPosition = (a: Row, b: Row) => Number(a.position ?? 0) - Number(b.position ?? 0) || str(a.created_at).localeCompare(str(b.created_at));

async function safe<T>(label: string, query: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await query();
  } catch (err) {
    console.error(`[cms] ${label} failed, using built-in content`, err);
    return fallback;
  }
}

const builtInReviews = () => staticReviews.map((r) => ({ ...r, role: 'Mount Bell client' }));
export function getReviews(): Promise<Review[]> {
  return safe('reviews', async () => {
    const list = (await rows('reviews')).sort(byPosition).map((r) => ({ name: str(r.title), role: str(r.role) || 'Mount Bell client', text: str(r.review) }));
    return list.length ? list : builtInReviews();
  }, builtInReviews());
}

export function getFaqs(): Promise<Faq[]> {
  return safe('faqs', async () => {
    const list = (await rows('faqs')).sort(byPosition).map((f) => ({ q: str(f.title), a: str(f.answer), href: str(f.link) || undefined, link: str(f.link_text) || undefined }));
    return list.length ? list : staticFaqs;
  }, staticFaqs);
}

/** Posts on the site, newest first. A post with a future date stays hidden until then. */
export function getPosts(limit = Infinity): Promise<PostCard[]> {
  return safe('posts', async () => (await rows('posts'))
    .map((p) => ({ slug: str(p.slug), title: str(p.title), tag: str(p.tag), img: imageOf(p.photo).img, excerpt: str(p.summary), date: new Date(p.date as string), updated: new Date(p.updated_at as string) }))
    .filter((p) => p.date.getTime() <= Date.now())
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .slice(0, limit), []);
}

/** One post. A draft is returned only to a signed-in editor's preview link. */
export async function getPost(slug: string): Promise<Post | null> {
  const { entry, error, isPreview } = await getEmDashEntry('posts' as never, slug);
  if (error) throw error;
  if (!entry) return null;
  const data = (entry as { data: Row }).data;
  const date = new Date(data.date as string);
  if (!isPreview && (data.status !== 'published' || date.getTime() > Date.now())) return null;
  return { slug, title: str(data.title), tag: str(data.tag), ...imageOf(data.photo), excerpt: str(data.summary), date, body: Array.isArray(data.content) ? data.content as PortableNode[] : [] };
}

/** Published job openings, newest first: all of them, only nursing, or everything except nursing. */
export function getOpenings(category?: 'nursing' | 'jobs'): Promise<Opening[]> {
  return safe('openings', async () => (await rows('openings'))
    .map((o) => ({ id: str(o.slug), title: str(o.title), category: str(o.category), country: str(o.country), location: str(o.location), salary: str(o.salary), summary: str(o.summary), requirements: str(o.requirements), listed: new Date((o.published_at ?? o.created_at) as string) }))
    .filter((o) => !category || (o.category === 'Nursing') === (category === 'nursing'))
    .sort((a, b) => b.listed.getTime() - a.listed.getTime()), []);
}

// Home page "Latest updates": newest blog posts first, topped up with the cards from Home updates.
export async function getUpdateCards(): Promise<UpdateCard[]> {
  const [posts, cards] = await Promise.all([getPosts(3), getCards()]);
  const fromPosts = posts.map((p) => ({ tag: p.tag, img: p.img, title: p.title, excerpt: p.excerpt, href: `/blog/${p.slug}/` }));
  return [...fromPosts, ...cards].slice(0, 3);
}
function getCards(): Promise<UpdateCard[]> {
  return safe('cards', async () => {
    const list = (await rows('cards')).sort(byPosition).map((c) => ({ tag: str(c.tag), img: imageOf(c.photo).img, title: str(c.title), excerpt: str(c.summary), href: str(c.link) }));
    return list.length ? list : staticUpdates;
  }, staticUpdates);
}

export const formatDate = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
