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
lang: en      # en or zh: the language this file is written in
tags: [ml-systems]   # topics from src/tags.ts
draft: true   # drafts show up locally but are not published
---
```

Write the rest in normal Markdown: headings, lists, links, images, tables, quotes, and fenced code blocks with syntax highlighting. Put images in `public/images/` and link them as `/images/name.png`, or keep them next to the post and use a relative path.

When it's ready, set `draft: false` (or remove the line), commit, and push to `main`. The site rebuilds and publishes in about a minute.

## Languages and tags

Each post sets `lang: en` or `lang: zh`. An article written in both languages is two files that name each other in `translation:`; the site treats them as one article. It appears once in every list, its page has an English / 中文 switch that keeps the reader at the same section (so both files must use the same section ids), and older/newer links stay in the language being read. An article with one language shows up for everyone.

The language button in the dock switches the home page, lists, and tag pages, and the choice is remembered. A link with `?lang=zh` or `?lang=en` opens in that language. Interface text lives in `<T en="…" zh="…" />`; the home page text in `src/site.ts` has an `en` and a `zh` version. The feed at `/rss.xml` carries every post in both languages.

Tags are broad topics, listed with their English and Chinese names in `src/tags.ts`. Give each post one or two, the same in both languages. The build fails on a tag that is not in the list, so add a topic there first, and only when more than one article will use it. The Writing page has a row of topic chips that filter the list, e.g. `/blog/?tag=ml-systems`, and every topic has a page at `/blog/tags/<tag>/`.

## Comments

Only you can comment; readers never see a comment box. A comment that quotes a passage becomes a margin note: the passage is highlighted and, on screens wide enough for a side margin (about 1150 px and up), the note sits beside it, level with the passage. Notes stack instead of overlapping and step around wide figures. On narrower screens the notes are listed at the end of the post under "Author’s comments" (作者评论 on Chinese posts); tapping a highlight jumps to its note, and tapping the note's quote jumps back. Comments without a quote, or whose quote no longer matches the text, are always listed at the end.

**Comment from the page.** One-time setup per browser:

1. Create a fine-grained token at https://github.com/settings/personal-access-tokens/new: Repository access → Only select repositories → `personal-site`; Permissions → Repository → **Contents: Read and write**. Pick an expiry you're comfortable with.
2. Open any post with `?author` on the end, e.g. `…/blog/goodput-ml-system-efficiency/?author`, paste the token, and sign in. The token is kept only in that browser's local storage.

After that, every post shows a comment box at the bottom. Select text in the post and click "Comment on this" to quote it. Posting commits a Markdown file to `main`, which redeploys the site; the comment is visible to everyone in about a minute (until then you see it with a dashed border). Each of your comments has a Delete link while you're signed in. "Sign out of author mode" removes the token from the browser.

**Or from the terminal:**

```sh
npm run comment -- goodput-ml-system-efficiency "A follow-up thought on MFU."
npm run comment -- goodput-ml-system-efficiency "This number has changed since." --quote "the passage you're replying to"
```

Either way, each comment is a file in `src/content/comments/<post-id>/`; edit or delete the file to change or remove it.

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
Its component links the CSS with `?url`, so a page loads only its own article's styles.
A blog post opts in with `interactive: <name>` in its frontmatter (see
`src/content/blog/multimodality-vision-video.md`). To get a single self-contained HTML file:

```
node scripts/build-standalone.mjs [multimodality|goodput|multimodality-en|goodput-en] [output.html]   # default: standalone/<article>.html
```

English editions live in `src/knowledge/<name>-en/`: full copies of the Chinese article with every
string translated (prose, animation labels, labs). SVG labels have fixed coordinates, so an English
label that is wider than the Chinese one must be shortened; check the ≤640px view, where label fonts
are bumped. Link the two posts with `translation: <other post id>` in each post's frontmatter; the
post header then shows an English / 中文 switch.
