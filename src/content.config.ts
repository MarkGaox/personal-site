import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { TAG_IDS } from './tags';

// Every Markdown file in src/content/blog becomes a post.
// The file name (minus .md) is the URL: my-post.md -> /blog/my-post/
const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    summary: z.string().optional(),
    // Language of the post: 'zh' (中文) or 'en' (English).
    lang: z.enum(['zh', 'en']).default('en'),
    // Topics from src/tags.ts. Each one in use gets a page at /blog/tags/<tag>/.
    tags: z.array(z.enum(TAG_IDS)).default([]),
    draft: z.boolean().default(false),
    // Render a custom interactive article instead of the Markdown body.
    interactive: z.enum(['multimodality', 'goodput', 'multimodality-en', 'goodput-en', 'vae-en', 'vae-zh', 'flow-start', 'flow-inside', 'flow-start-en', 'flow-inside-en']).optional(),
    // Id (file name without .md) of the same post in the other language, if there is one.
    // The two are listed as one article with a language switch.
    translation: z.string().optional(),
    // Override the estimated reading time (useful for non-English posts).
    minutes: z.number().optional(),
    // Free-text time note shown instead of "N min read" (e.g. a suggested course length, not a measured reading time).
    timeNote: z.string().optional(),
  }),
});

// Author-only comments: src/content/comments/<post-id>/<anything>.md
// Only files committed to the repo appear, so only the author can comment.
const comments = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/comments' }),
  schema: z.object({
    date: z.coerce.date(),
    // Optional passage from the post this comment is about, shown as a quote.
    quote: z.string().optional(),
  }),
});

export const collections = { blog, comments };
