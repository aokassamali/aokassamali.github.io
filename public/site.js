// Chapter picker
const root = document.documentElement;
const picker = document.querySelector('.picker');
const pick = picker.querySelector('.pick');
const menu = picker.querySelector('.menu');
const options = [...menu.querySelectorAll('[data-pick]')];

function showChapter(number) {
  root.dataset.ch = number;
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

// Lion note
const info = document.querySelector('.lion-info');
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
  if (!picker.contains(event.target)) openMenu(false);
  if (!info.contains(event.target)) openNote(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (!menu.hidden) {
    openMenu(false);
    pick.focus({ preventScroll: true });
  }
  if (note.contains(document.activeElement)) lion.focus({ preventScroll: true });
  openNote(false);
});
