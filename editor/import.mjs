import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import { z } from 'astro/zod';
import { figureNames } from '../src/post-figures.mjs';

const localPandoc = join(homedir(), '.local', 'share', 'asad-site', 'pandoc');
const formats = { docx: 'docx', dockx: 'docx', odt: 'odt', tex: 'latex', latex: 'latex' };

function convert(bytes, format) {
  // Read only the dropped file over stdin. Never run a TeX engine or load linked files.
  const args = [
    '--sandbox', '--from=' + format, '--to=gfm-raw_html',
    '--standalone', '--wrap=none', '--shift-heading-level-by=1',
  ];
  return new Promise((resolve, reject) => {
    const child = execFile(existsSync(localPandoc) ? localPandoc : 'pandoc', args,
      { timeout: 12000, maxBuffer: 2 * 1024 * 1024 }, (error, stdout, stderr) => {
        if (error) reject(error);
        else resolve({ source: stdout, warnings: !!stderr.trim() });
      });
    child.stdin.on('error', reject);
    child.stdin.end(bytes);
  });
}

export async function importDocument(filename, bytes) {
  const ext = filename.split('.').pop().toLowerCase();
  const format = Object.hasOwn(formats, ext) && formats[ext];
  if (!format && !['md', 'markdown', 'txt'].includes(ext)) {
    return { error: 'Choose a Markdown, Word (.docx), LaTeX, OpenDocument or text file.' };
  }
  let source, warnings;
  try {
    if (format) ({ source, warnings } = await convert(bytes, format));
    else source = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch (error) {
    if (error.code === 'ENOENT') return { error: 'Install Pandoc locally to import this document.' };
    return { error: 'Could not read this document. Check its format or try exporting it again.' };
  }

  let fields = {};
  let body = source.replace(/\r\n?/g, '\n');
  if (ext !== 'txt') {
    try {
      ({ frontmatter: fields, content: body } = parseFrontmatter(body));
    } catch {
      return { error: 'Could not read the metadata at the top of this document.' };
    }
  }
  body = body.replace(/^\n+|\n+$/g, '');
  let title = typeof fields.title === 'string' ? fields.title.trim() : '';
  const heading = body.match(/^#[ \t]+(.+?)[ \t]*\n+/);
  if (!format && heading && (!title || title === heading[1])) {
    title = heading[1].trim();
    body = body.slice(heading[0].length);
  }
  if (!title) title = filename.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
  const date = fields.date instanceof Date ? fields.date.toISOString().slice(0, 10) : fields.date;
  const tags = fields.topics ?? fields.tags ?? fields.keywords;
  const topics = Array.isArray(tags) ? tags.filter((tag) => typeof tag === 'string') :
    typeof tags === 'string' ? tags.split(',').map((tag) => tag.trim()) : [];

  if (format) {
    // Translate just Pandoc's GitHub math syntax into the site's Markdown math delimiters.
    body = body.replace(/^`{3} math\n([\s\S]*?)\n`{3}$/gm, (_, math) => '$$\n' + math + '\n$$')
      .replace(/\$`([^`]+)`\$/g, (_, math) => '$' + math + '$');
    body = body.replace(/!\[([^\]]*)\]\((?!https?:\/\/)[^)]+\)/g, (_, alt) => {
      warnings = true;
      return alt;
    });
  }
  if (!body.trim() || body.includes('\0')) return { error: 'This document has no readable text.' };
  const post = { title, date: z.iso.date().safeParse(date).success ? date : '', topics, body };
  // List just the files used in the document. The browser reads those from
  // figures/site and leaves every other file in the selected folder alone.
  const names = figureNames(body);
  if (names.length) {
    post.figureNames = names;
    post.figures = fields.figures;
  }
  if (JSON.stringify(post).length > 500000) return { error: 'This post is too long. Try importing one section at a time.' };
  if (warnings) post.warning = 'Check the conversion for missing images or linked files.';
  return post;
}
