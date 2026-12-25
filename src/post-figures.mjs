import { fromHtml } from 'hast-util-from-html';
import { visit } from 'unist-util-visit';

// Only the static drawing vocabulary of figures/site is supported. Never insert
// an imported stylesheet, script, link or event handler into the reading page.
const elements = new Set('svg g title desc defs marker path rect text circle line'.split(' '));
const attributes = new Set((
  'viewBox width height x y x1 y1 x2 y2 cx cy r rx ry d textAnchor strokeWidth ' +
  'strokeDashArray strokeOpacity strokeLineCap refX refY markerWidth markerHeight orient ' +
  'fillOpacity fontSize fontWeight'
).split(' '));

function drawing(source, prefix, alt) {
  const root = fromHtml(source.trim(), { fragment: true });
  const svg = root.children[0];
  if (root.children.length !== 1 || svg?.tagName !== 'svg' || !svg.properties.className?.includes('gi')) {
    throw new Error('Choose a theme-ready SVG from figures/site.');
  }
  svg.children = svg.children.filter(child => child.tagName !== 'style');
  visit(svg, node => {
    if (node.type === 'text' || node.type === 'comment') return;
    if (!elements.has(node.tagName)) throw new Error('Unsupported element in figure.');
    const props = node.properties;
    node.properties = Object.fromEntries(Object.entries(props).filter(([key]) => attributes.has(key)));
    if (props.className) node.properties.className = props.className.filter(name => /^gi(?:-[\w-]+)?$/.test(name));
    if (node.tagName === 'marker' && /^gi-[\w-]+$/.test(props.id)) node.properties.id = prefix + props.id;
    const arrow = /^url\(#(gi-[\w-]+)\)$/.exec(props.markerEnd);
    if (arrow) node.properties.markerEnd = 'url(#' + prefix + arrow[1] + ')';
  });
  svg.properties.role = 'img';
  svg.properties.ariaLabel = alt;
  return svg;
}

// Use the same list for the browser import and for saving. Only referenced
// drawings travel with a post, so a private draft needs no public asset files.
const figureLink = /^(!\[[^\n]*?\]\()(?:\.\/)?figures\/(?:site|light|dark)\/([\w.-]+\.svg)\)[ \t]*$/gm;

export function figureNames(body) {
  return [...new Set(Array.from(body.matchAll(figureLink), match => match[2]))];
}

export function postFigures(body, sources) {
  const figures = {};
  for (const name of figureNames(body)) {
    const source = sources?.[name];
    if (typeof source !== 'string') throw new Error('Missing ' + name + '. Drop the folder containing post.md and figures/site.');
    drawing(source, '', '');
    figures[name] = source;
  }
  return { body: body.replace(figureLink, '$1figures/site/$2)'), figures: Object.keys(figures).length ? figures : undefined };
}

const element = (tag, children) => ({ type: 'postElement', data: { hName: tag }, children });

export function formatFigures(tree, file) {
  const figures = file.data.astro.frontmatter.figures;
  const blocks = tree.children;
  for (const [index, block] of blocks.entries()) {
    const image = block.type === 'paragraph' && block.children.length === 1 && block.children[0];
    const name = image?.type === 'image' && image.url.match(/^(?:\.\/)?figures\/site\/([\w.-]+\.svg)$/)?.[1];
    const table = block.type === 'table';
    if (!name && !table) continue;
    let contents = block;
    if (name) {
      if (!figures?.[name]) file.fail('Missing site figure ' + name, image);
      const svg = drawing(figures[name], 'figure-' + index + '-', image.alt);
      contents = { type: 'drawing', data: { hName: 'div', hProperties: { className: ['drawing'] }, hChildren: [svg] } };
    }
    const figure = element('figure', [contents]);
    const next = blocks[index + 1];
    if (next?.type === 'paragraph' && next.children.length === 1 && next.children[0].type === 'emphasis') {
      figure.children.push(element('figcaption', next.children[0].children));
      blocks.splice(index + 1, 1);
    }
    blocks[index] = figure;
  }
}
