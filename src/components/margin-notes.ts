// Margin notes: anchor each author comment to the passage it quotes.
// Wide screens: the comment moves into a rail beside the text, level with the passage.
// Narrow screens: the comment stays in the list at the end; the passage is highlighted
// and tapping it jumps to the comment (and the comment's quote jumps back).

const SKIP = 'script, style, svg, canvas, textarea, input, button, select, .comments, article > header, .tags, .pager, .quote-pop, .anno-rail';
const OBSTACLES = '.wide, figure, table, .table-wrap, pre, img, svg, canvas, iframe, video';
const GAP = 12;

const norm = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase();

// Find the quote in the article's text, ignoring whitespace and case. Returns a Range or null.
function findRange(scope: Element, quote: string): Range | null {
  const target = norm(quote);
  if (!target) return null;
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement?.closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  // Normalized text plus, for each normalized char, where it came from.
  let text = '';
  const map: [Text, number][] = [];
  let lastSpace = true;
  for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
    const s = n.data;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (/\s/.test(ch)) {
        if (lastSpace) continue;
        text += ' '; map.push([n, i]); lastSpace = true;
      } else {
        text += ch.toLowerCase(); map.push([n, i]); lastSpace = false;
      }
    }
    // Block boundaries between text nodes read as a space.
    if (!lastSpace) { text += ' '; map.push([n, s.length]); lastSpace = true; }
  }
  const at = text.indexOf(target);
  if (at < 0) return null;
  const [sn, so] = map[at];
  const [en, eo] = map[at + target.length - 1];
  const r = document.createRange();
  r.setStart(sn, so);
  r.setEnd(en, eo + 1);
  return r;
}

// Wrap every text piece of the range in <mark class="anno">.
function wrap(range: Range, id: string): HTMLElement[] {
  const nodes: Text[] = [];
  const walker = document.createTreeWalker(range.commonAncestorContainer, NodeFilter.SHOW_TEXT);
  if (range.commonAncestorContainer.nodeType === Node.TEXT_NODE) nodes.push(range.commonAncestorContainer as Text);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) if (range.intersectsNode(n)) nodes.push(n as Text);
  const marks: HTMLElement[] = [];
  for (const node of nodes) {
    const start = node === range.startContainer ? range.startOffset : 0;
    let end = node === range.endContainer ? range.endOffset : node.data.length;
    if (end <= start || !node.data.slice(start, end).trim()) continue;
    let target = node;
    if (start > 0) { target = node.splitText(start); end -= start; }
    if (end < target.data.length) target.splitText(end);
    const m = document.createElement('mark');
    m.className = 'anno';
    m.dataset.for = id;
    target.parentNode!.insertBefore(m, target);
    m.append(target);
    marks.push(m);
  }
  return marks;
}

function unwrap(id: string) {
  document.querySelectorAll<HTMLElement>(`mark.anno[data-for="${id}"]`).forEach((m) => {
    m.replaceWith(...m.childNodes);
  });
}

export function setupMarginNotes(section: HTMLElement, list: HTMLOListElement, isAuthor: () => boolean) {
  const article = document.querySelector('article')!;
  const rail = document.createElement('div');
  rail.className = 'anno-rail';
  rail.setAttribute('aria-label', document.documentElement.lang === 'zh-CN' ? '正文旁的评论' : 'Comments beside the text');
  // Carry the component's scoped-style attribute so moved items keep their styles.
  const scope = [...section.attributes].find((a) => a.name.startsWith('data-astro-cid'));
  if (scope) rail.setAttribute(scope.name, '');
  document.body.append(rail);

  let seq = 0;
  const anchored = new Map<HTMLElement, HTMLElement[]>(); // li -> marks
  const order = () => [...list.querySelectorAll<HTMLElement>(':scope > li'), ...rail.querySelectorAll<HTMLElement>(':scope > li')]
    .sort((a, b) => Number(a.dataset.i) - Number(b.dataset.i));

  const anchor = (li: HTMLElement) => {
    li.dataset.i ??= String(seq++);
    if (anchored.has(li)) return;
    const quote = li.dataset.quote;
    if (!quote) return;
    const range = findRange(article, quote);
    if (!range) return;
    const id = li.id || (li.id = `c-${li.dataset.file?.replace(/\.md$/, '') ?? seq}`);
    const marks = wrap(range, id);
    if (!marks.length) return;
    anchored.set(li, marks);
    li.classList.add('anchored');
  };

  const flash = (el: HTMLElement) => {
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  };
  const setActive = (li: HTMLElement, on: boolean) => {
    li.classList.toggle('active', on);
    anchored.get(li)?.forEach((m) => m.classList.toggle('active', on));
  };

  let wide = false;
  const layout = () => {
    const a = article.getBoundingClientRect();
    const left = a.right + 40;
    const width = Math.min(280, innerWidth - left - 24);
    wide = width >= 200 && anchored.size > 0;
    document.documentElement.classList.toggle('has-margin-notes', wide);

    const items = order();
    if (!wide) {
      for (const li of items) { li.style.top = ''; list.append(li); }
      rail.hidden = true;
    } else {
      rail.hidden = false;
      rail.style.left = `${left + scrollX}px`;
      rail.style.width = `${width}px`;
      for (const li of items) (anchored.has(li) ? rail : list).append(li);
      // Things in the article wide enough to reach into the rail.
      const blocks = [...article.querySelectorAll<HTMLElement>(OBSTACLES)]
        .map((el) => el.getBoundingClientRect())
        .filter((r) => r.right > left - 8 && r.height > 0)
        .map((r) => [r.top + scrollY, r.bottom + scrollY]);
      const placed = [...anchored.keys()]
        .map((li) => ({ li, y: anchored.get(li)![0].getBoundingClientRect().top + scrollY - 6 }))
        .sort((p, q) => p.y - q.y);
      let floor = -Infinity;
      for (const { li, y: want } of placed) {
        const h = li.offsetHeight;
        let y = Math.max(want, floor);
        for (let moved = true; moved;) {
          moved = false;
          for (const [t, b] of blocks) if (y < b + GAP && y + h > t - GAP) { y = b + GAP; moved = true; }
        }
        li.style.top = `${y}px`;
        floor = y + h + GAP;
      }
    }
    const hasList = list.children.length > 0;
    list.hidden = !hasList;
    section.hidden = !hasList && !isAuthor() && !section.querySelector('form:not([hidden])');
    section.classList.toggle('only-side', !hasList);
  };

  let raf = 0;
  const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(layout); };

  const refresh = () => {
    for (const li of order()) anchor(li);
    for (const li of [...anchored.keys()]) if (!li.isConnected) { unwrap(li.id); anchored.delete(li); }
    schedule();
  };

  // Mark <-> note interactions.
  document.addEventListener('mouseover', (e) => {
    const m = (e.target as HTMLElement).closest?.('mark.anno') as HTMLElement | null;
    const li = m ? document.getElementById(m.dataset.for!) : (e.target as HTMLElement).closest?.('li.anchored') as HTMLElement | null;
    document.querySelectorAll('li.anchored.active').forEach((x) => x !== li && setActive(x as HTMLElement, false));
    if (li) setActive(li, true);
  });
  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const m = target.closest('mark.anno') as HTMLElement | null;
    if (m) {
      const li = document.getElementById(m.dataset.for!);
      if (!li) return;
      if (!wide) li.scrollIntoView({ behavior: 'smooth', block: 'center' });
      flash(li);
      return;
    }
    const bq = target.closest('li.anchored blockquote');
    if (bq) {
      const li = bq.closest('li') as HTMLElement;
      const first = anchored.get(li)?.[0];
      if (first) { first.scrollIntoView({ behavior: 'smooth', block: 'center' }); anchored.get(li)!.forEach(flash); }
    }
  });

  addEventListener('resize', schedule);
  document.fonts?.ready.then(schedule);
  addEventListener('load', schedule);
  new ResizeObserver(schedule).observe(article);
  refresh();
  return { refresh };
}
