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

export function formatDate(d: Date, style: 'long' | 'short' = 'long', lang: Lang = 'en') {
  return d.toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-US', style === 'long'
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

export const LANGS = { en: 'English', zh: '中文' } as const;
export type Lang = keyof typeof LANGS;
export const LANG_CODES = Object.keys(LANGS) as Lang[];
export const HTML_LANG: Record<Lang, string> = { en: 'en', zh: 'zh-CN' };

// An article is one piece of writing with an edition per language. A post without a
// translation stands in for both, so every reader sees every article exactly once.
export interface Article { date: Date; tags: string[]; editions: Record<Lang, Post> }

export function toArticles(posts: Post[]): Article[] {
  const byId = new Map(posts.map((p) => [p.id, p]));
  const seen = new Set<string>();
  const articles: Article[] = [];
  for (const post of posts) {
    if (seen.has(post.id)) continue;
    // The link counts from either side, so a one-sided `translation:` still pairs the two.
    const other = byId.get(post.data.translation ?? '') ?? posts.find((p) => p.data.translation === post.id) ?? post;
    seen.add(post.id).add(other.id);
    const [en, zh] = post.data.lang === 'en' ? [post, other] : [other, post];
    articles.push({ date: post.data.date, tags: [...new Set([...post.data.tags, ...other.data.tags])], editions: { en, zh } });
  }
  return articles;
}

export const getArticles = async () => toArticles(await getPosts());

// URL for a tag's page. Tags may contain non-ASCII characters.
export function tagUrl(tag: string) {
  return url(`/blog/tags/${encodeURIComponent(tag)}/`);
}

// Every tag in use, most used first, then alphabetical.
export function getTags(articles: Article[]) {
  const counts = new Map<string, number>();
  for (const a of articles) for (const t of a.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([tag, count]) => ({ tag, count }));
}
