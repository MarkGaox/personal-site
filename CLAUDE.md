# Working on this repo

Xiaxuan's personal site: Astro, posts in `src/content/blog/`, interactive articles in `src/knowledge/<name>/`
(see README). Build with `npx astro build`; Astro 7 needs Node >= 22.23.4.

## Pull request rules (required for every PR, human or agent)

Every PR description must contain:

1. **Reviewer notes** – a section titled `## Reviewer notes` that tells the reviewer:
   - what to look at first, and where (files or pages);
   - what was verified, and how (commands, browser checks, test results);
   - known limitations, shortcuts, or anything not done;
   - any decision the reviewer needs to make.
2. **UI screenshots** – a section titled `## Screenshots` with images of every page or
   component the PR adds or changes. Cover desktop and mobile (narrow viewport) and,
   when styles change, dark mode. Take them from a real browser render of the built
   site, not mockups.
   - Commit the images to `docs/pr/<PR number>/` on the PR branch and embed them with
     `https://raw.githubusercontent.com/MarkGaox/personal-site/<commit sha>/docs/pr/<n>/<file>.png`
     so they keep working after later pushes.
   - Keep each image under ~500 KB (resize to at most 1600 px wide).
   - A PR with no visible UI change states "No UI change" in the Screenshots section instead.

Update both sections whenever later pushes change the UI or what was verified.
