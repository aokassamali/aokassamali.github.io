const post = document.querySelector('article');
const page = document.getElementById('top');

// Replace a linked chart preview only when it has a matching local HTML file.
// The image and link still work in feed readers and without JavaScript.
for (const image of post.querySelectorAll('a[href$=".html"] > img')) {
  const link = image.parentElement;
  const path = link.getAttribute('href');
  if (!/^\/writing\/[\w-]+\/assets\/[\w-]+\.html$/.test(path) ||
      image.getAttribute('src') !== path.replace(/\.html$/, '.png')) continue;
  const frame = document.createElement('iframe');
  if (path.endsWith('/replay.html')) frame.id = 'replay';
  frame.title = image.alt;
  frame.loading = 'lazy';
  frame.height = '600';
  frame.onload = () => {
    const chart = frame.contentDocument?.querySelector('main');
    if (!chart) return frame.replaceWith(link);
    frame.title = frame.contentDocument.title || image.alt;
    const root = document.documentElement;
    const sync = () => { frame.contentDocument.documentElement.dataset.ch = root.dataset.ch; };
    sync();
    new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-ch'] });
    new ResizeObserver(() => { frame.height = String(Math.ceil(chart.getBoundingClientRect().height)); }).observe(chart);
  };
  frame.src = path;
  link.replaceWith(frame);
}

// On phones, repeat wide table headers beside the corresponding values.
for (const table of post.querySelectorAll('figure table')) {
  const headers = table.tHead?.rows[0]?.cells;
  if (!headers || headers.length < 3) continue;
  // Three short numeric columns fit, but sentences need the full line.
  if (headers.length === 3 && table.tHead.querySelector('[align="right"]')) continue;
  for (const row of table.tBodies[0].rows) {
    for (const cell of row.cells) cell.dataset.label = headers[cell.cellIndex].textContent;
  }
  table.classList.add('wide');
}

// Move the drawing into a native dialog instead of duplicating SVG marker IDs.
for (const drawing of post.querySelectorAll('.drawing')) {
  const svg = drawing.querySelector('svg');
  const label = svg.getAttribute('aria-label');
  const open = document.createElement('button');
  open.type = 'button';
  open.setAttribute('aria-label', 'Enlarge ' + label);
  open.setAttribute('aria-haspopup', 'dialog');
  drawing.append(open);
  open.onclick = () => {
    const view = document.createElement('dialog');
    view.className = 'figure-view';
    view.setAttribute('aria-label', label);
    const close = document.createElement('button');
    close.setAttribute('aria-label', 'Close figure');
    close.textContent = '×';
    close.onclick = () => view.close();
    const scroll = document.createElement('div');
    scroll.tabIndex = 0;
    drawing.style.height = svg.getBoundingClientRect().height + 'px';
    scroll.append(svg);
    view.append(close, scroll);
    page.append(view);
    view.onclick = event => { if (event.target === view) view.close(); };
    view.onclose = () => {
      drawing.prepend(svg);
      drawing.style.height = '';
      view.remove();
    };
    view.showModal();
  };
}
function targetOf(hash) {
  try { return document.getElementById(decodeURIComponent(hash.slice(1))); }
  catch { return null; }
}

// A short post can run out of scroll space before a heading reaches the top.
// Let the footer move down just enough for the browser's normal anchor scroll.
function makeRoom(target, top = target?.getBoundingClientRect().top) {
  if (!target || !post.contains(target)) return;
  const margin = parseFloat(getComputedStyle(target).scrollMarginTop);
  const destination = scrollY + top - margin;
  // Keep both ends of the scroll reachable while an expanded note collapses.
  const offset = Math.ceil(Math.max(scrollY, destination));
  page.style.minHeight = 'calc(100dvh + ' + offset + 'px)';
  return destination;
}

post.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest('a[href^="#"]');
  if (!link) return;
  const target = targetOf(link.hash);
  makeRoom(target);
  // Retarget an in-flight scroll after the browser commits the latest fragment.
  requestAnimationFrame(() => {
    if (location.hash === link.hash) target?.scrollIntoView({ block: 'start' });
  });
});
if (location.hash) makeRoom(targetOf(location.hash));
addEventListener('popstate', () => makeRoom(targetOf(location.hash)));
addEventListener('scrollend', () => {
  if (page.style.minHeight && (!scrollY || post.getBoundingClientRect().bottom >= innerHeight)) {
    page.style.minHeight = '';
  }
});

// A sentence can wrap across several lines or contain links and emphasis.
// Locate its first character without adding any markup to the paragraph.
function sentenceTop(number) {
  const block = number.closest('p, li');
  if (!block || !Intl.Segmenter) return;
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  const parts = [];
  let text = '';
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!(node.compareDocumentPosition(number) & Node.DOCUMENT_POSITION_FOLLOWING)) break;
    if (node.parentElement.closest('.fn, .fn-ref, .margin-note')) continue;
    parts.push({ node, start: text.length });
    text += node.data;
  }
  text = text.trimEnd();
  if (!text) return;
  const sentences = new Intl.Segmenter(document.documentElement.lang, { granularity: 'sentence' });
  const { index } = sentences.segment(text).containing(text.length - 1);
  const { node, start } = parts.findLast((part) => part.start <= index);
  const range = document.createRange();
  range.setStart(node, index - start);
  range.setEnd(node, index - start + 1);
  return range.getBoundingClientRect().top;
}

// Keep one note even when several numbers refer to it.
const inMargin = matchMedia('(min-width: 1180px)');
document.querySelectorAll('.fn').forEach((footnote) => {
  const numbers = document.querySelectorAll('.fn-ref[aria-controls="' + footnote.id + '"]');
  let origin = numbers[0];

  function open(yes) {
    footnote.classList.toggle('open', yes);
    for (const number of numbers) {
      if (inMargin.matches) number.removeAttribute('aria-expanded');
      else number.setAttribute('aria-expanded', String(yes && number === origin));
    }
  }

  for (const number of numbers) {
    number.addEventListener('click', (event) => {
      event.preventDefault();
      const closing = number === origin && footnote.classList.contains('open');
      origin = number;
      if (!inMargin.matches) {
        if (number.nextElementSibling !== footnote) number.after(footnote);
        open(!closing);
        if (closing) return;
      }
      footnote.scrollIntoView({ block: 'nearest' });
      footnote.classList.add('lit');
      setTimeout(() => footnote.classList.remove('lit'), 1200);
    });
  }

  footnote.querySelector('.fn-back').addEventListener('click', (event) => {
    event.preventDefault();
    const top = makeRoom(origin, sentenceTop(origin));
    open(false);
    origin.focus({ preventScroll: true });
    window.scrollTo({ top });
  });

  inMargin.addEventListener('change', () => {
    if (inMargin.matches) numbers[0].after(footnote);
    open(false);
  });
  open(false);
});

// Follow the active heading and make room for left-hand notes as they pass.
const sections = document.querySelector('.sections');
if (sections) {
  const links = [...sections.querySelectorAll('a')];
  const headings = links.map((link) => targetOf(link.hash));
  const notes = [...document.querySelectorAll('.margin-note')];
  const readingLine = parseFloat(getComputedStyle(headings.find(Boolean) ?? sections).scrollMarginTop) + 1;

  function update() {
    // Reaching the footer by hand is different from landing on a short section.
    const atEnd = !page.style.minHeight && scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    const index = headings.findLastIndex((heading) => heading && heading.getBoundingClientRect().top <= readingLine);
    const active = atEnd ? links.at(-1) : links[Math.max(index, 0)];
    if (!active.hasAttribute('aria-current')) {
      sections.querySelector('[aria-current]')?.removeAttribute('aria-current');
      active.setAttribute('aria-current', 'true');
      const y = active.offsetTop;
      if (y < sections.scrollTop || y + active.offsetHeight > sections.scrollTop + sections.clientHeight) {
        sections.scrollTop = y - sections.clientHeight / 2;
      }
    }
    const box = sections.getBoundingClientRect();
    sections.classList.toggle('away', notes.some((note) => {
      const r = note.getBoundingClientRect();
      return r.top < box.bottom + 14 && r.bottom > box.top - 14;
    }));
  }

  addEventListener('scroll', update, { passive: true });
  new ResizeObserver(update).observe(document.querySelector('.prose'));
  addEventListener('resize', update);
  update();
}
