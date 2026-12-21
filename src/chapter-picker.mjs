const chapterIcons = [
  'M1 5h9v1H1z',
  'M2 3h7v1H2zM1 8h9v1H1z',
  'M1 2h9v1H1zM2 5h7v1H2zM1 8h9v1H1z',
  'M1 2h9v8H1zM2 3v6h7V6H6V3H5v3H4V3z',
  'M1 1h9v1H1zM4 2h1v7H4zM2 5h7v4H8V6H2zM0 9h11v1H0z',
  'M5 0h1v2H5zM0 4h11v1H0zM3 6h1v2H3zM1 8h2v2H1zM7 6h1v2H7zM8 8h2v2H8z',
];

// The static pages and the local editor use the same controls and labels.
function escapeLabel(label) {
  return label.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
}

function tile(index, fixedColor = false) {
  return `<svg class="tile" ${fixedColor ? `data-ch="${index + 1}"` : ''} width="32" height="32" viewBox="-2 -2 15 15" aria-hidden="true">
    <path d="${chapterIcons[index]}"></path>
  </svg>`;
}

export function chapterPicker({ labels, first_chapter }) {
  const first = first_chapter - 1;
  const names = labels.chapters.map(escapeLabel);
  return `<div class="picker">
    <div>
      <button class="pick" type="button" aria-expanded="false" aria-controls="chapters">
        ${tile(first)}<span>${names[first]}</span>
      </button>
      <div class="menu" id="chapters" role="group" aria-label="${escapeLabel(labels.choose_chapter)}" hidden>
        ${names.map((name, index) => `
          <button type="button" data-pick="${index + 1}" aria-pressed="${index === first}">
            ${tile(index, true)}<span>${name}</span>
          </button>`).join('')}
      </div>
    </div>
  </div>`;
}
