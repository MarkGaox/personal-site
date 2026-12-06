import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'blog'>;
export type Comment = CollectionEntry<'comments'>;

// The author's comments on a post, oldest first.
export async function getComments(postId: string): Promise<Comment[]> {
  const all = await getCollection('comments', ({ id }) => id.startsWith(postId + '/'));
  return all.sort((a, b) => a.data.date.valueOf() - b.data.date.valueOf());
}

export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('blog', ({ data }) => import.meta.env.DEV || !data.draft);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export function formatDate(d: Date, style: 'long' | 'short' = 'long') {
  return d.toLocaleDateString('en-US', style === 'long'
    ? { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }
    : { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function readingMinutes(body = '') {
  const words = body.replace(/```[\s\S]*?```/g, '').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 230));
}

// Prefix an internal path with the site's base path.
export function url(path = '/') {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return base + (path.startsWith('/') ? path : '/' + path);
}

export const LANGS = { zh: '中文', en: 'English' } as const;
export type Lang = keyof typeof LANGS;

// URL for a tag's page. Tags may contain non-ASCII characters.
export function tagUrl(tag: string) {
  return url(`/blog/tags/${encodeURIComponent(tag)}/`);
}

// Every tag in use, most used first, then alphabetical.
export function getTags(posts: Post[]) {
  const counts = new Map<string, number>();
  for (const p of posts) for (const t of p.data.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([tag, count]) => ({ tag, count }));
}
