# personal-site

Xiaxuan Gao's personal site and blog, built with [Astro](https://astro.build) and published to GitHub Pages.

## Write a new post

Every Markdown file in `src/content/blog/` is a post. The file name becomes the URL, so `src/content/blog/raft-notes.md` is served at `/blog/raft-notes/`.

The quickest way to start one:

```sh
npm run new -- "Notes on Raft log compaction"
```

That creates a draft with today's date. Each post starts with a short header:

```yaml
---
title: Notes on Raft log compaction
date: 2026-11-02
summary: One sentence shown in the post list and in link previews.
lang: en      # en or zh — drives the 中文 / English switch on /blog/
tags: [distributed-systems]
draft: true   # drafts show up locally but are not published
---
```

Write the rest in normal Markdown: headings, lists, links, images, tables, quotes, and fenced code blocks with syntax highlighting. Put images in `public/images/` and link them as `/images/name.png`, or keep them next to the post and use a relative path.

When it's ready, set `draft: false` (or remove the line), commit, and push to `main`. The site rebuilds and publishes in about a minute.

## Languages and tags

Each post sets `lang: en` or `lang: zh`. The Writing page has an All / 中文 / English switch (remembered per reader) and a row of tag chips; both filter the list in place and are reflected in the URL, e.g. `/blog/?lang=zh&tag=cs336`. Every tag also has its own page at `/blog/tags/<tag>/`, and `/blog/tags/` lists them all. Keep tags lowercase and hyphenated.

## Comments

Only you can comment. Comments are Markdown files in `src/content/comments/<post-id>/`, shown at the end of that post under "Author’s comments" (作者评论 on Chinese posts), oldest first. There is no public comment box and no sign-in, so readers can't add anything.

```sh
npm run comment -- goodput-ml-system-efficiency "A follow-up thought on MFU."
npm run comment -- goodput-ml-system-efficiency "This number has changed since." --quote "the passage you're replying to"
```

That writes a file with the current time; commit and push to publish. Edit or delete the file to change or remove a comment. A post with no comment files shows no comments section.

## Change the home page

Your intro, links, projects, and stack all live in `src/site.ts`. To use a photo instead of the initials, put a square image at `public/avatar.jpg` and set `avatar: '/avatar.jpg'`.

## Run it locally

Requires Node 22.23.4 or newer.

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # outputs to dist/
```

## Design notes

A minimal single-column layout in the spirit of the Framer "Basics" template: Inter, soft neutrals with one orange accent, a tabbed Writing / Projects / Stack section, blur-in entrance motion (skipped when reduced motion is on), a progressive blur along the bottom edge, and a floating dock with a light/dark toggle. Colors are tokens at the top of `src/styles/global.css`.

## Interactive knowledge articles

`src/knowledge/<name>/` holds an interactive article (article.html, article.css, JS modules).
A blog post opts in with `interactive: <name>` in its frontmatter (see
`src/content/blog/multimodality-vision-video.md`). To get a single self-contained HTML file:

```
node scripts/build-standalone.mjs [multimodality|goodput] [output.html]   # default: standalone/<article>.html
```
