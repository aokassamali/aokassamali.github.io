// Keep the author's category order and restore open sections after a search.
const librarySearch = document.querySelector('#library-search');
if (librarySearch) {
  librarySearch.hidden = false;
  librarySearch.oninput = () => {
    const query = librarySearch.value.trim().toLowerCase();
    let total = 0;
    for (const section of document.querySelectorAll('.library details')) {
      let count = 0;
      for (const group of section.querySelectorAll('.library-group')) {
        let matches = 0;
        for (const row of group.querySelectorAll('.row')) {
          row.hidden = !(row.textContent + ' ' + row.dataset.search).toLowerCase().includes(query);
          if (!row.hidden) matches++;
        }
        group.hidden = !matches;
        count += matches;
      }
      section.querySelector('summary span').textContent = count;
      section.hidden = !count;
      if (query) {
        section.dataset.open ??= String(section.open);
        section.open = !!count;
      } else if (section.dataset.open !== undefined) {
        section.open = section.dataset.open === 'true';
        delete section.dataset.open;
      }
      total += count;
    }
    document.querySelector('#library-empty').hidden = !!total;
  };
}

// Chapter picker
const root = document.documentElement;
const favicon = document.querySelector('link[rel="icon"]');
const picker = document.querySelector('.picker');
const pick = picker.querySelector('.pick');
const menu = picker.querySelector('.menu');
const options = [...menu.querySelectorAll('[data-pick]')];

function showChapter(number) {
  root.dataset.ch = number;
  if (favicon) favicon.href = '/favicon/rounded-' + number + '.png';
  // Keep the mask in place while the line drawing fades out.
  if (number === '6') document.querySelector('.a-line').classList.add('loaded');
  for (const option of options) {
    const selected = option.dataset.pick === number;
    option.setAttribute('aria-pressed', selected);
    if (selected) {
      pick.querySelector('path').setAttribute('d', option.querySelector('path').getAttribute('d'));
      pick.querySelector('span').textContent = option.querySelector('span').textContent;
    }
  }
}

function openMenu(open) {
  menu.hidden = !open;
  pick.setAttribute('aria-expanded', open);
}

showChapter(root.dataset.ch);
window.addEventListener('storage', (event) => {
  if (event.key === 'chapter' && /^[1-6]$/.test(event.newValue)) showChapter(event.newValue);
});
pick.addEventListener('click', () => openMenu(menu.hidden));
for (const option of options) {
  option.addEventListener('click', () => {
    showChapter(option.dataset.pick);
    try { localStorage.setItem('chapter', option.dataset.pick); } catch {}
    openMenu(false);
    pick.focus({ preventScroll: true });
  });
}
picker.addEventListener('focusout', (event) => {
  if (event.relatedTarget && !picker.contains(event.relatedTarget)) openMenu(false);
});

document.addEventListener('click', (event) => {
  if (!picker.contains(event.target)) openMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (!menu.hidden) {
    openMenu(false);
    pick.focus({ preventScroll: true });
  }
});

// Lion note (public pages only)
const info = document.querySelector('.lion-info');
if (info) {
  const lion = info.querySelector('.lion-button');
  const note = info.querySelector('.lion-note');
  let pinned = false;

  function openNote(open) {
    if (!open) pinned = false;
    note.dataset.open = open ? 'yes' : 'no';
    note.inert = !open;
    lion.setAttribute('aria-expanded', open);
  }

  info.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') openNote(true);
  });
  info.addEventListener('pointerleave', () => {
    if (!pinned && !info.querySelector(':focus-visible')) openNote(false);
  });
  info.addEventListener('focusin', (event) => {
    if (event.target.matches(':focus-visible')) openNote(true);
  });
  info.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !info.contains(event.relatedTarget)) openNote(false);
  });
  lion.addEventListener('click', () => {
    pinned = !pinned;
    openNote(pinned);
  });

  document.addEventListener('click', (event) => {
    if (!info.contains(event.target)) openNote(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (note.contains(document.activeElement)) lion.focus({ preventScroll: true });
    openNote(false);
  });
}
