import { createHash, randomUUID } from 'node:crypto';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { z } from 'astro/zod';
import { parse, parseDocument } from 'yaml';
import { homeFields, latelyItems } from '../src/home.mjs';
import { webLink } from '../src/library.mjs';
import { listProjects } from './projects.mjs';

const contact = z.strictObject({
  heading: z.string().trim().min(1), email: z.email(), github: webLink, linkedin: webLink,
});
const homeFile = 'content/home.yaml';

function choices() {
  return listProjects().filter(item => item.showcase !== false).map(({ id, title }) => ({ id, title }));
}

function read(id) {
  if (id !== 'home' && id !== 'about') throw new Error('Unknown page');
  const file = 'content/' + id + '.md';
  const extra = id === 'home' ? 'content/lately.yaml' : 'content/site.yaml';
  const source = readFileSync(file, 'utf8');
  const yaml = readFileSync(extra, 'utf8');
  const doc = parseDocument(yaml);
  if (doc.errors.length) throw doc.errors[0];
  const home = id === 'home' ? readFileSync(homeFile, 'utf8') : '';
  const revision = createHash('sha256').update(source).update('\0').update(yaml).update(home).digest('hex');
  return { file, extra, source, yaml, doc, home, revision };
}

export function getPage(id) {
  const { source, doc, home, revision } = read(id);
  const fields = id === 'home' ? {
    items: latelyItems.parse(doc.toJS() ?? []), sections: homeFields.parse(parse(home)), choices: choices(),
  } : {
    contact: { heading: doc.getIn(['labels', 'contact']), email: doc.get('email'),
      github: doc.get('github'), linkedin: doc.get('linkedin') },
  };
  return { id, revision, body: source.replace(/\r?\n$/, ''), ...fields };
}

// Patch just the edited values, keeping comments, unrelated settings and their formatting.
function updateFields(source, doc, values) {
  const edits = [];
  for (const [key, value] of Object.entries(values)) {
    const path = key === 'heading' ? ['labels', 'contact'] : [key];
    const node = doc.getIn(path, true);
    if (JSON.stringify(node.toJSON()) === JSON.stringify(value)) continue;
    const [start, end] = node.range;
    edits.push({ start, end, value });
  }
  for (const { start, end, value } of edits.sort((a, b) => b.start - a.start)) {
    source = source.slice(0, start) + JSON.stringify(value) + source.slice(end);
  }
  return source;
}

export function savePage({ id, body, revision, items, sections, contact: links }) {
  const current = read(id);
  if (current.revision !== revision) return { error: 'This page changed elsewhere. Copy your edits before reloading.' };
  if (typeof body !== 'string' || /^---\s*$/m.test(body.split('\n', 1)[0]) || body.includes('\0')) {
    return { error: 'Start with your page text. Leave out the --- settings block.' };
  }
  const { file, extra, source, doc, yaml, home } = current;
  let updated = yaml;
  let updatedHome = home;
  if (id === 'home') {
    const settings = homeFields.safeParse(sections);
    if (!settings.success) return { error: 'Fill in the section titles and link text. Choose each project only once.' };
    const visible = new Set(choices().map(item => item.id));
    if (settings.data.project_ids.some(key => !visible.has(key))) {
      return { error: 'A selected project is hidden or missing. Remove it from Home or make it visible in Projects.' };
    }
    updatedHome = updateFields(home, parseDocument(home), settings.data);
    const parsed = latelyItems.safeParse(items);
    if (!parsed.success) return { error: 'Give each Lately item a label and title. Links must start with http:// or https://.' };
    const entries = parsed.data.map(({ label, title, by, link }) =>
      ({ label, title, ...(by && { by }), ...(link && { link }) }));
    if (JSON.stringify(entries) !== JSON.stringify(doc.toJS() ?? [])) {
      const header = yaml.match(/^(?:[ \t]*#[^\n]*\n|[ \t]*\n)*/)[0];
      updated = header + entries.map(item => '- { ' + Object.entries(item)
        .map(([key, value]) => key + ': ' + JSON.stringify(value)).join(', ') + ' }\n').join('');
    }
  } else {
    const parsed = contact.safeParse(links);
    if (!parsed.success) return { error: 'Check the contact heading, email and both profile links. Use full web addresses.' };
    updated = updateFields(yaml, doc, parsed.data);
  }
  const text = body.replace(/\r\n/g, '\n') + '\n';
  const changes = [[file, source, text], [extra, yaml, updated], [homeFile, home, updatedHome]]
    .filter(([, old, next]) => old !== next);
  const suffix = '.' + randomUUID() + '.tmp';
  for (const [path, , next] of changes) writeFileSync(path + suffix, next, { flag: 'wx' });
  for (const [path] of changes) renameSync(path + suffix, path);
  return getPage(id);
}
