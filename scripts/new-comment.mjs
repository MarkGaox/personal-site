// Usage: npm run comment -- <post-id> "Your comment" [--quote "passage you're commenting on"]
// Adds an author comment to the end of a post: src/content/comments/<post-id>/<timestamp>.md
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';

const args = process.argv.slice(2);
const qi = args.indexOf('--quote');
const quote = qi >= 0 ? args.splice(qi, 2)[1] : '';
const [post, ...rest] = args;
const text = rest.join(' ').trim();
if (!post || !text) {
  console.error('Usage: npm run comment -- <post-id> "Your comment" [--quote "passage"]');
  process.exit(1);
}
if (!existsSync(`src/content/blog/${post}.md`) && !existsSync(`src/content/blog/${post}.mdx`)) {
  console.error(`No post named ${post} in src/content/blog/.`);
  process.exit(1);
}
const now = new Date();
const dir = `src/content/comments/${post}`;
mkdirSync(dir, { recursive: true });
const file = `${dir}/${now.toISOString().slice(0, 19).replace(/[:T]/g, '-')}.md`;
writeFileSync(file, `---
date: ${now.toISOString()}
${quote ? `quote: ${JSON.stringify(quote)}\n` : ''}---

${text}
`);
console.log(`Created ${file}. Commit and push to publish it.`);
