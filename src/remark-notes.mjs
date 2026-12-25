// Two kinds of notes for posts:
//   [^1] with "[^1]: text" further down  ->  a numbered footnote, placed right after its number
//   :note[text]                          ->  a short note on the left, about that paragraph
import { SKIP, visit } from 'unist-util-visit';
import { formatFigures } from './post-figures.mjs';

const el = (tag, props, children) => ({ type: 'noteElement', data: { hName: tag, hProperties: props }, children });
const text = (value) => ({ type: 'text', value });

export default function remarkNotes() {
  return (tree, file) => {
    const source = String(file);
    const isPost = /(?:^|[/\\])content[/\\]writing[/\\]/.test(file.path);

    // Restore literal text for other directives, including "Black Myth:Wukong".
    visit(tree, ['textDirective', 'leafDirective', 'containerDirective'], (node, index, parent) => {
      const raw = source.slice(node.position.start.offset, node.position.end.offset);
      if (isPost && node.type === 'leafDirective' && node.name === 'audio') {
        // Only local MP3s. Keep raw HTML disabled for imported posts.
        const src = node.attributes?.src;
        const label = node.children[0]?.value;
        if (!/^\/writing\/(?:[\w-]+\/)+[\w-]+\.mp3$/.test(src) ||
            node.children.length !== 1 || node.children[0].type !== 'text' || !label?.trim()) {
          file.fail('Use ::audio[Description]{src="/writing/post/assets/clip.mp3"}', node);
        }
        parent.children[index] = el('audio', { controls: true, preload: 'none', ariaLabel: label, src }, []);
      } else if (isPost && node.type === 'textDirective' && raw.startsWith(':note[')) {
        parent.children.splice(index, 1);
        parent.children.unshift(el('span', { className: ['margin-note'], role: 'note' }, node.children));
      } else {
        // In "Black Myth:Wukong[^1]" remark-directive consumes the reference as its label.
        const ref = isPost && node.type === 'textDirective' && raw.match(/^(:[^\[]+)\[\^([^\]]+)\]$/);
        if (ref) {
          const label = ref[2];
          parent.children.splice(index, 1, text(ref[1]), { type: 'footnoteReference', label, identifier: label.toLowerCase() });
          return [SKIP, index + 2];
        }
        const plain = text(raw);
        parent.children[index] = node.type === 'textDirective' ? plain : { type: 'paragraph', children: [plain] };
      }
      return [SKIP, index + 1];
    });
    if (!isPost) return;
    formatFigures(tree, file);

    // ---------- footnotes ----------
    const written = new Map();
    visit(tree, 'footnoteDefinition', (node, index, parent) => {
      const other = node.children.find((child) => child.type !== 'paragraph');
      if (other) file.fail('Footnote [^' + node.label + '] contains a ' + other.type + '. Use plain paragraphs only.', node);
      if (!node.children.length) file.fail('Footnote [^' + node.label + '] is empty.', node);
      written.set(node.identifier, node);
      parent.children.splice(index, 1);
      return [SKIP, index];
    });

    const numbers = new Map();
    visit(tree, 'footnoteReference', (node, index, parent) => {
      const note = written.get(node.identifier);
      if (!note) {
        parent.children[index] = text('[^' + node.label + ']');
        return [SKIP, index + 1];
      }
      const first = !numbers.has(node.identifier);
      if (first) numbers.set(node.identifier, numbers.size + 1);
      const n = numbers.get(node.identifier);

      const link = el('a', {
        href: `#fn-${n}`, className: ['fn-ref'], ...(first && { id: `fnref-${n}` }),
        ariaExpanded: 'false', ariaControls: `fn-${n}`, ariaLabel: `Footnote ${n}`,
      }, [text(String(n))]);
      if (!first) { parent.children[index] = link; return [SKIP, index + 1]; }

      // Keep the last word and the arrow on the same line.
      const back = el('a', { className: ['fn-back'], href: `#fnref-${n}`, ariaLabel: 'Back to the text' }, [text('↩')]);
      const paragraphs = note.children.map((p) => [...p.children]);
      const last = paragraphs.at(-1);
      const tail = last.pop();
      const cut = tail.type === 'text' ? tail.value.lastIndexOf(' ') + 1 : 0;
      if (cut) last.push(text(tail.value.slice(0, cut)), el('span', { className: ['fn-end'] }, [text(tail.value.slice(cut)), back]));
      else last.push(el('span', { className: tail.type === 'text' ? ['fn-end'] : [] }, [tail, back]));

      const footnote = el('span', { className: ['fn'], id: `fn-${n}`, role: 'note' }, [
        el('span', { className: ['fn-number'], ariaHidden: 'true' }, [text(String(n))]),
        ...paragraphs.map((children) => el('span', { className: ['fn-p'] }, children)),
      ]);
      parent.children.splice(index, 1, link, footnote);
      return [SKIP, index + 2];
    });
  };
}
