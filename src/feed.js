import rss from '@astrojs/rss';
import { site } from './site';
import { getArticles, url } from './lib';

// One feed per language, so subscribers get each article once.
export async function feed(context, lang) {
  const articles = await getArticles();
  return rss({
    title: lang === 'zh' ? `${site.title}（中文）` : site.title,
    description: lang === 'zh' ? site.intro.zh : site.description,
    site: new URL(import.meta.env.BASE_URL, context.site).href,
    items: articles.map(({ editions: { [lang]: p } }) => ({
      title: p.data.title,
      pubDate: p.data.date,
      description: p.data.summary,
      link: url(`/blog/${p.id}/`),
    })),
  });
}
