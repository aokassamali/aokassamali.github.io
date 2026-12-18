import { lookup } from 'node:dns';
import { get } from 'node:https';
import { BlockList, isIP } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { decodeHTML } from 'entities';
import { parse } from 'ultrahtml';
import { querySelector, querySelectorAll } from 'ultrahtml/selector';
import { identify } from '../src/library.mjs';

// Only open public HTTPS pages. Check the actual address used for the socket
// on every hop, so another DNS answer or a redirect can't target a local service.
const reserved = new BlockList();
for (const range of [
  '0.0.0.0/8', '10.0.0.0/8', '100.64.0.0/10', '127.0.0.0/8', '169.254.0.0/16',
  '172.16.0.0/12', '192.0.0.0/24', '192.0.2.0/24', '192.88.99.0/24', '192.168.0.0/16',
  '198.18.0.0/15', '198.51.100.0/24', '203.0.113.0/24', '224.0.0.0/4', '240.0.0.0/4',
]) {
  const [address, bits] = range.split('/');
  reserved.addSubnet(address, Number(bits));
}

function publicAddress(host, options, done) {
  lookup(host, { family: 4 }, (error, address) => {
    if (error) return done(error);
    if (reserved.check(address)) return done(new Error('Private address'));
    done(null, address, 4);
  });
}

async function download(url, accept = '*/*') {
  const signal = AbortSignal.timeout(7000);
  for (let hop = 0; hop <= 4; hop++) {
    const host = url.hostname;
    if (url.protocol !== 'https:' || url.port || url.username || url.password ||
        !host.includes('.') || isIP(host) || host.includes(':') || /\.(localhost|local|internal)\.?$/.test(host)) {
      throw new Error('Not a public HTTPS URL');
    }
    const response = await new Promise((resolve, reject) => {
      get(url, {
        signal, family: 4, lookup: publicAddress, agent: false,
        headers: { Accept: accept, 'User-Agent': 'PersonalLibraryEditor/1.0' },
      }, resolve).on('error', reject);
    });
    const { statusCode, headers } = response;
    if (statusCode >= 300 && statusCode < 400 && headers.location) {
      response.destroy();
      url = new URL(headers.location, url);
      continue;
    }
    const type = headers['content-type'] || '';
    if (statusCode !== 200 || !/html|json|xml/i.test(type)) {
      response.destroy();
      throw new Error('No readable page');
    }
    const chunks = [];
    let size = 0;
    for await (const chunk of response) {
      chunks.push(chunk);
      size += chunk.length;
      if (size >= 256 * 1024) break;
    }
    return { type, body: Buffer.concat(chunks).toString('utf8') };
  }
  throw new Error('Too many redirects');
}

const clean = (s) => typeof s === 'string' ? decodeHTML(s).replace(/\s+/g, ' ').trim() : '';
const text = (node) => node?.children?.map(text).join('') ?? node?.value ?? '';

// Keep the category codes if arXiv's list of readable names is unavailable.
let names;
async function subjectNames() {
  const { body } = await download(new URL('https://arxiv.org/category_taxonomy'));
  const labels = new Map();
  for (const heading of querySelectorAll(parse(body), 'h4')) {
    const match = clean(text(heading)).match(/^(\S+)\s+\((.+)\)$/);
    if (match) labels.set(match[1], match[2]);
  }
  return labels;
}

// arXiv accepts many identifiers in one query and asks for 3s between queries.
let arxivReady = Promise.resolve();
async function papers(ids) {
  const url = new URL('https://export.arxiv.org/api/query');
  url.searchParams.set('id_list', ids.join(','));
  if (ids.length > 10) url.searchParams.set('max_results', ids.length);
  const request = arxivReady.then(() => download(url));
  arxivReady = request.catch(() => {}).then(() => delay(3000));
  names ??= subjectNames().catch(() => { names = undefined; return new Map(); });
  const [{ body }, labels] = await Promise.all([request, names]);
  const results = new Map();
  for (const record of querySelectorAll(parse(body), 'entry')) {
    const id = text(querySelector(record, 'id')).split('/abs/')[1];
    if (!id) continue;
    const title = clean(text(querySelector(record, 'title')));
    const subjects = querySelectorAll(record, 'category').map((node) => node.attributes.term)
      .filter(Boolean).map((code) => labels.get(code) || code);
    results.set(id, { title, subjects });
    results.set(id.replace(/v\d+$/, ''), { title, subjects });
  }
  return results;
}

async function pageDetails(value, { youtube, type }) {
  let url = new URL(value);
  url.protocol = 'https:';
  if (youtube) {
    url = new URL('https://www.youtube.com/oembed');
    url.searchParams.set('url', 'https://www.youtube.com/watch?v=' + encodeURIComponent(youtube));
    url.searchParams.set('format', 'json');
  }
  const doi = /^(dx\.)?doi\.org$/.test(url.hostname);
  const page = await download(url, doi ? 'application/vnd.citationstyles.csl+json' : '*/*');
  if (page.type.includes('json')) {
    const data = JSON.parse(page.body);
    const subjects = Array.isArray(data.subject) ? data.subject.map(clean).filter(Boolean) : [];
    return { title: clean(data.title), subjects };
  }
  const doc = parse(page.body.split(/<\/head\s*>/i, 1)[0]);
  const fields = querySelectorAll(doc, 'meta').map(({ attributes: a }) =>
    [(a.name || a.property || '').toLowerCase(), clean(a.content)]);
  const field = (name) => fields.find(([key]) => key === name)?.[1];
  const title = field('citation_title') || field('og:title') || field('twitter:title') || clean(text(querySelector(doc, 'title')));
  const subjects = fields.filter(([key]) => ['dc.subject', 'citation_keywords', 'article:tag'].includes(key))
    .flatMap(([, value]) => value.split(/;\s*/)).filter(Boolean);
  if (!subjects.length && type === 'paper' && field('keywords')) {
    subjects.push(...field('keywords').split(/[,;]\s*/).filter(Boolean));
  }
  return { title, subjects: [...new Set(subjects)].slice(0, 10) };
}

export async function metadata(urls) {
  const links = urls.map(identify);
  const ids = links.map((link) => link.arxiv).filter(Boolean);
  const records = ids.length ? papers(ids).catch(() => new Map()) : null;
  const results = [];
  // Bound simultaneous downloads and keep a failed page from spoiling the batch.
  for (let i = 0; i < urls.length; i += 4) {
    const group = links.slice(i, i + 4).map(async (link, j) => {
      if (link.arxiv) return (await records).get(link.arxiv) || {};
      return pageDetails(urls[i + j], link).catch(() => ({}));
    });
    results.push(...await Promise.all(group));
  }
  return results;
}
