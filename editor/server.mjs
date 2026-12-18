import { randomBytes, randomInt } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { isSeq, parseDocument } from 'yaml';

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
  if (readFileSync(file, 'utf8') !== source) return 'The list changed. Reload and try again.';
  const temp = file + '.' + randomBytes(8).toString('hex') + '.tmp';
  writeFileSync(temp, updated, { flag: 'wx' });
  renameSync(temp, file);
  return null;
}

async function editor(req, res) {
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
      const page = readFileSync('editor/index.html');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(page);
    }
    const connected = authorized(req.headers['x-editor-key']);
    if (req.method === 'GET' && req.url === '/lists') {
      const entries = lists.map((id) => ({ id, ...readList(id).data }));
      return json(200, { connected, lists: entries });
    }
    if (req.method !== 'POST' || origin !== 'http://' + host || req.headers['content-type'] !== 'application/json') {
      return json(403, { error: 'Open the editor in its own local tab.' });
    }
    let body = '';
    req.setEncoding('utf8');
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 16384) return json(413, { error: 'Please shorten the title or note.' });
    }
    const input = JSON.parse(body);
    if ((req.url === '/code' || req.url === '/connect') && pairing?.tries === 0 && Date.now() < pairing.expires) {
      return json(429, { error: 'Too many attempts. Wait five minutes and request a new code.' });
    }
    if (req.url === '/code') {
      if (!pairing || Date.now() > pairing.expires) {
        pairing = { code: String(randomInt(100000, 1000000)), expires: Date.now() + 300000, tries: 5 };
      }
      console.log('\nList editor code (valid for five minutes)  ' + pairing.code + '\n');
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
    if (req.url !== '/add') return json(404, { error: 'Unknown action.' });
    if (!connected) return json(403, { error: 'Connect this browser before saving.' });
    const error = addEntry(input);
    return error ? json(400, { error }) : json(200, {});
  } catch (error) {
    console.error(error);
    json(400, { error: 'Could not process the list. Check the terminal for details.' });
  }
}

export default {
  name: 'local-list-editor',
  hooks: {
    'astro:server:setup': ({ server }) => server.middlewares.use('/edit', editor),
  },
};
