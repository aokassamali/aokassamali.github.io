import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromHtml } from 'hast-util-from-html';
import { visit } from 'unist-util-visit';

export function checkLinks(dir, address, logger) {
  const root = fileURLToPath(dir);
  const site = new URL(address);
  const files = new Set();
  const anchors = new Map();
  const links = [];

  // Collect every page's targets before checking links between pages.
  for (const file of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (!file.isFile()) continue;
    const path = join(file.parentPath, file.name);
    const name = '/' + relative(root, path).replaceAll('\\', '/');
    files.add(name);
    if (!name.endsWith('.html')) continue;
    const page = name.replace(/\/index\.html$/, '/');
    const ids = new Set();
    anchors.set(name, ids);
    const tree = fromHtml(readFileSync(path, 'utf8'));
    visit(tree, 'element', ({ tagName, properties: props }) => {
      if (props.id) ids.add(props.id);
      if (tagName === 'a' && props.name) ids.add(props.name);
      const image = props.property === 'og:image' ? props.content : undefined;
      for (const href of [props.href, props.src, props.poster, image]) {
        if (typeof href === 'string') links.push({ page, href });
      }
    });
  }

  const errors = [];
  for (const { page, href } of links) {
    try {
      const url = new URL(href, new URL(page, site));
      if (url.origin !== site.origin) continue;
      const path = decodeURIComponent(url.pathname);
      const target = files.has(path) ? path : path.replace(/\/?$/, '/index.html');
      const id = decodeURIComponent(url.hash.slice(1));
      if (!files.has(target)) errors.push(`${page} → ${href} (missing file or page)`);
      else if (id && anchors.has(target) && !anchors.get(target).has(id)) {
        errors.push(`${page} → ${href} (missing anchor)`);
      }
    } catch {
      errors.push(`${page} → ${href} (invalid URL)`);
    }
  }
  if (errors.length) throw new Error('Broken internal links:\n' + [...new Set(errors)].join('\n'));
  logger.info(`Verified internal links on ${anchors.size} pages.`);
}
