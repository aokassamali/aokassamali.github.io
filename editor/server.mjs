import { randomBytes, randomInt } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { isSeq, parseDocument } from 'yaml';
import { entry, readLibrary, uniqueLinks, webLink } from '../src/library.mjs';
import { chapterPicker } from '../src/chapter-picker.mjs';
import { metadata } from './metadata.mjs';
import { logCount } from '../src/journal.mjs';
import { addLog, changeDraft, listDrafts, publicPosts, linkPost } from './journal.mjs';
import { importDocument } from './import.mjs';
import { listProjects, saveProject } from './projects.mjs';
import { getPage, savePage } from './pages.mjs';
import { releaseSite } from './publish.mjs';

const lists = ['movies', 'tv', 'games'];
const privateDir = join(homedir(), '.local', 'share', 'asad-site');
const keyFile = join(privateDir, 'editor.key');
let pairing;

function authorized(key) {
  return Boolean(key && existsSync(keyFile) && key === readFileSync(keyFile, 'utf8'));
}

function readList(id) {
  const file = join('content', 'lists', id + '.yaml');
  const source = readFileSync(file, 'utf8');
  const doc = parseDocument(source);
  if (doc.errors.length) throw doc.errors[0];
  return { file, source, doc, data: doc.toJS() };
}

function addEntry({ list, group, title, note = '' }) {
  if (!lists.includes(list) || typeof group !== 'string' ||
      typeof title !== 'string' || !title.trim() || typeof note !== 'string') {
    return 'Choose a list and category and enter a title.';
  }

  const { file, source, doc, data } = readList(list);
  const index = data.groups.findIndex((entry) => entry.name === group);
  if (index < 0) return 'This category has changed. Reload the editor.';
  const items = data.groups[index].items;
  title = title.trim();
  note = note.trim();
  if (items.some((item) => item.title.trim().toLowerCase() === title.toLowerCase())) {
    return 'That title is already in this category.';
  }

  // Insert one line so existing text, comments and formatting stay intact.
  const sequence = doc.getIn(['groups', index, 'items']);
  if (!isSeq(sequence)) return 'The category needs an items list.';
  const row = '{ title: ' + JSON.stringify(title) + (note ? ', note: ' + JSON.stringify(note) : '') + ' }';
  const [start, end] = sequence.range;
  let updated;
  if (sequence.flow) {
    updated = source.slice(0, end - 1) + (items.length ? ', ' : '') + row + source.slice(end - 1);
  } else {
    const newline = source.includes('\r\n') ? '\r\n' : '\n';
    const indent = source.slice(source.lastIndexOf('\n', start) + 1, start);
    const before = source.slice(0, end);
    updated = before + (before.endsWith('\n') ? '' : newline) + indent + '- ' + row + newline + source.slice(end);
  }

  // Verify the proposed save against the entire original list before replacing it.
  items.push(note ? { title, note } : { title });
  const check = parseDocument(updated);
  if (check.errors.length || JSON.stringify(check.toJS()) !== JSON.stringify(data)) {
    return 'Could not safely add that row. The list has not changed.';
  }
  return replaceFile(file, source, updated);
}

function replaceFile(file, source, updated) {
  if (readFileSync(file, 'utf8') !== source) return 'The list changed. Reload and try again.';
  const temp = file + '.' + randomBytes(8).toString('hex') + '.tmp';
  writeFileSync(temp, updated, { flag: 'wx' });
  renameSync(temp, file);
  return null;
}

function reviewLinks(text) {
  const links = text.trim().split(/\s+|[,;](?=https?:\/\/)/i)
    .filter(Boolean).map((value) => ({ url: value.replace(/[,;]$/, '') }));
  return uniqueLinks(readLibrary().data.items, links);
}

function libraryLinks(data) {
  return data.items.map(({ url, title, subjects }) => ({ url, title, subjects }));
}

function categorize({ url, previous, subjects }) {
  const { file, source, data } = readLibrary();
  const item = data.items.find(link => link.url === url);
  if (!item || JSON.stringify(item.subjects) !== JSON.stringify(previous)) {
    return { error: 'This link changed elsewhere. Reload before saving.' };
  }
  const parsed = entry.shape.subjects.safeParse(subjects);
  if (!parsed.success) return { error: 'Check the category and subjects.' };
  item.subjects = parsed.data;
  const error = replaceFile(file, source, JSON.stringify(data, null, 2) + '\n');
  return error ? { error } : { links: libraryLinks(data) };
}

function saveLinks(input) {
  const { file, source, data } = readLibrary();
  const parsed = entry.array().min(1).safeParse(input);
  if (!parsed.success) return { error: 'Check the links, titles and types before saving.' };
  const { items, duplicates } = uniqueLinks(data.items, parsed.data);
  if (items.length) {
    const now = new Date();
    const date = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    data.items.unshift(...items.map((item) => ({ date, ...item })));
    const error = replaceFile(file, source, JSON.stringify(data, null, 2) + '\n');
    if (error) return { error };
  }
  return { saved: items.length, duplicates, links: libraryLinks(data) };
}

export default async function editor(req, res, refreshContent) {
  const json = (status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
  };
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  const { host, origin } = req.headers;
  const { remoteAddress, localPort } = req.socket;
  const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(remoteAddress);
  const allowed = ['localhost', '127.0.0.1', '[::1]'].some((name) => host === name + ':' + localPort);
  if (!local || !allowed) return json(403, { error: 'Use localhost to open the editor.' });

  try {
    if (req.method === 'GET' && req.url === '/') {
      const site = parseDocument(readFileSync('content/site.yaml', 'utf8')).toJS();
      // Keep the editor's inline-only script policy while sharing the site's picker.
      const page = readFileSync('editor/index.html', 'utf8')
        .replace('/* site.js */', () => readFileSync('public/site.js', 'utf8'))
        .replace('<!-- chapter picker -->', () => chapterPicker(site));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(page);
    }
    const connected = authorized(req.headers['x-editor-key']);
    if (req.method === 'GET' && req.url === '/lists') {
      const entries = lists.map((id) => ({ id, ...readList(id).data }));
      return json(200, { connected, lists: entries, links: libraryLinks(readLibrary().data), logCount: logCount() });
    }
    if (req.method !== 'POST' || origin !== 'http://' + host) {
      return json(403, { error: 'Open the editor in its own local tab.' });
    }
    if (req.url === '/import') {
      if (!connected) return json(403, { error: 'Connect this browser before importing.' });
      if (req.headers['content-type'] !== 'application/octet-stream' || !req.headers['x-document-name']) {
        return json(400, { error: 'Choose a document to import.' });
      }
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 16 * 1024 * 1024) return json(413, { error: 'Choose a document under 16 MB.' });
        chunks.push(chunk);
      }
      const result = await importDocument(decodeURIComponent(req.headers['x-document-name']), Buffer.concat(chunks));
      return json(result.error ? 400 : 200, result);
    }
    if (req.headers['content-type'] !== 'application/json') {
      return json(403, { error: 'Open the editor in its own local tab.' });
    }
    let body = '';
    req.setEncoding('utf8');
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 524288) return json(413, { error: 'Please split this into smaller batches.' });
    }
    const input = JSON.parse(body);
    if ((req.url === '/code' || req.url === '/connect') && pairing?.tries === 0 && Date.now() < pairing.expires) {
      return json(429, { error: 'Too many attempts. Wait five minutes and request a new code.' });
    }
    if (req.url === '/code') {
      if (!pairing || Date.now() > pairing.expires) {
        pairing = { code: String(randomInt(100000, 1000000)), expires: Date.now() + 300000, tries: 5 };
      }
      console.log('\nSite editor code (valid for five minutes)  ' + pairing.code + '\n');
      return json(200, {});
    }
    if (req.url === '/connect') {
      if (!pairing || Date.now() >= pairing.expires) {
        return json(403, { error: 'Request a new code with Send again.' });
      }
      if (input.code !== pairing.code) {
        pairing.tries--;
        return json(403, { error: 'Check the code or request a new one.' });
      }
      pairing = undefined;
      mkdirSync(privateDir, { recursive: true, mode: 0o700 });
      if (!existsSync(keyFile)) writeFileSync(keyFile, randomBytes(32).toString('hex'), { mode: 0o600, flag: 'wx' });
      return json(200, { key: readFileSync(keyFile, 'utf8') });
    }
    if (req.url === '/review') {
      if (typeof input.text !== 'string') return json(400, { error: 'Paste links to review.' });
      return json(200, reviewLinks(input.text));
    }
    if (!connected) return json(403, { error: 'Connect this browser before saving.' });
    if (req.url === '/review-site' || req.url === '/publish-site') {
      const result = await releaseSite(req.url.slice(1), input.token);
      return json(result.error ? 400 : 200, result);
    }
    if (req.url === '/page' || req.url === '/save-page') {
      if (!['home', 'about'].includes(input.id)) return json(400, { error: 'Choose Home or About.' });
      if (req.url === '/page') return json(200, getPage(input.id));
      const result = savePage(input);
      if (result.error) return json(400, result);
      await refreshContent();
      return json(200, result);
    }
    if (req.url === '/projects') return json(200, listProjects());
    if (req.url === '/posts') return json(200, publicPosts());
    if (req.url === '/link-post') {
      const result = linkPost(input);
      if (result.error) return json(400, result);
      await refreshContent();
      return json(200, result);
    }
    if (req.url === '/project') {
      const result = saveProject(input);
      if (result.error) return json(400, result);
      await refreshContent();
      return json(200, result);
    }
    if (req.url === '/drafts') return json(200, listDrafts());
    if (req.url === '/draft' || req.url === '/publish' || req.url === '/log') {
      const result = req.url === '/log' ? addLog(input) : changeDraft(input, req.url === '/publish');
      if (result.error) return json(400, result);
      // Wait until Astro has picked up the new route before showing a preview link.
      await refreshContent();
      return json(200, result);
    }
    if (req.url === '/metadata') {
      const urls = webLink.array().min(1).max(20).safeParse(input.urls);
      if (!urls.success) return json(400, { error: 'Check the links before looking them up.' });
      return json(200, await metadata(urls.data));
    }
    if (req.url === '/library' || req.url === '/categorize') {
      const result = req.url === '/library' ? saveLinks(input.items) : categorize(input);
      return json(result.error ? 400 : 200, result);
    }
    if (req.url !== '/add') return json(404, { error: 'Unknown action.' });
    const error = addEntry(input);
    return error ? json(400, { error }) : json(200, {});
  } catch (error) {
    if (req.url === '/import') return json(400, { error: 'Could not import this document.' });
    console.error(error);
    json(400, { error: 'Could not process this request. Check the terminal for details.' });
  }
}
