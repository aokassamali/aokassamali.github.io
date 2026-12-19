import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { parse } from 'yaml';

const run = promisify(execFile);
const repo = 'https://github.com/aokassamali/aokassamali.github.io.git';
const contentFiles = new Set([
  'content/home.md', 'content/home.yaml', 'content/about.md', 'content/site.yaml', 'content/lately.yaml',
  'content/library.json', 'content/data/sts2-runs.csv',
  'content/lists/movies.yaml', 'content/lists/tv.yaml', 'content/lists/games.yaml',
]);
function allowed(path) {
  return contentFiles.has(path) || /^content\/(projects|writing)\/[\p{L}\p{N}][\p{L}\p{N}._-]*\.md$/u.test(path) ||
    /^content\/log\/\d{4}-\d\d-\d\d(-\d+)?\.md$/.test(path);
}

// Display a list row the way a reader will see it, including any destination URL.
function displayPatch(path, patch) {
  if (path.startsWith('content/writing/')) {
    return patch.replace(/^([ +\-])figures: (.*)$/gm, (line, sign, value) => {
      try { return sign + 'Figures · ' + Object.keys(JSON.parse(value)).join(', '); }
      catch { return line; }
    });
  }
  if (path === 'content/home.yaml') {
    const labels = {
      projects: 'Projects heading', all_projects: 'Projects link', project_ids: 'Projects on Home',
      log: 'Log heading', all_entries: 'Log link', writing: 'Writing heading', all_posts: 'Writing link',
      lately: 'Lately heading',
    };
    return patch.replace(/^([ +\-])([a-z_]+): (.*)$/gm, (line, sign, key, value) => {
      if (!Object.hasOwn(labels, key)) return line;
      try {
        const field = parse(value);
        const text = Array.isArray(field) ? field.join(' → ') || '(none)' : field;
        return sign + labels[key] + ' · ' + text;
      } catch { return line; }
    });
  }
  if (path !== 'content/lately.yaml' && !path.startsWith('content/lists/')) return patch;
  return patch.replace(/^([ +\-]) *- (\{ .* \})$/gm, (line, sign, row) => {
    try {
      const item = parse(row);
      if (!item.title || Object.keys(item).some(key => !['label', 'title', 'by', 'link', 'note'].includes(key))) return line;
      return sign + [item.label, item.title, item.by, item.note, item.link].filter(Boolean).join(' · ');
    } catch { return line; }
  });
}
let pending;
let publishing = false;

async function git(args, index) {
  const env = { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_LITERAL_PATHSPECS: '1' };
  if (index) env.GIT_INDEX_FILE = index;
  const { stdout } = await run('git', args, { env, timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
  return stdout.trimEnd();
}

// Use a separate index so unrelated changes and staged files cannot enter a release.
async function snapshot(dir) {
  const index = join(dir, 'index');
  const stage = (...args) => git(args, index);
  const base = await git(['rev-parse', 'HEAD']);
  if (await git(['branch', '--show-current']) !== 'main' ||
      await git(['remote', 'get-url', '--push', '--all', 'origin']) !== repo ||
      await git(['rev-parse', 'origin/main']) !== base) {
    return { error: 'The local main branch and GitHub need to match before publishing. Your edits are safe here.' };
  }
  await stage('read-tree', base);
  // The editor can publish Home settings once the matching template is on main.
  const hasHome = await stage('ls-files', '--', 'content/home.yaml');
  const paths = (await stage('ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', 'content'))
    .split('\0').filter(path => allowed(path) && (path !== 'content/home.yaml' || hasHome));
  if (paths.length) await stage('add', '-A', '--', ...paths);
  const diff = ['diff', '--cached', '--no-renames', '--no-ext-diff', '--no-textconv', '--no-color'];
  const files = (await stage(...diff, '--name-only', '-z', base)).split('\0').filter(Boolean);
  if (!files.length) return { files };
  if (files.some(path => !allowed(path)) ||
      (await stage('ls-files', '--stage', '-z', '--', ...files)).split('\0').some(row => row && !row.startsWith('100644 '))) {
    return { error: 'Only regular content files can be published here.' };
  }
  if (await git(['diff', '--cached', '--name-only', base, '--', ...files])) {
    return { error: 'Some of these files are already staged in Git. Finish that change before publishing here.' };
  }
  const tree = await stage('write-tree');
  return { base, tree, files, stage, diff };
}

export async function releaseSite(action, token) {
  if (publishing) return { error: 'A publication is already in progress.' };
  const review = action === 'review-site';
  const approved = pending;
  if (!review && (!approved || approved.token !== token || approved.expires < Date.now())) {
    return { error: 'Review your saved changes again before publishing.' };
  }
  pending = undefined;
  publishing = true;
  let dir, pushed;
  try {
    dir = await mkdtemp(join(tmpdir(), 'asad-publish-'));
    const { base, tree, files, stage, diff, error } = await snapshot(dir);
    if (error) return { error };
    if (review) {
      if (!files.length) return { changes: [] };
      const changes = [];
      for (const path of files) {
        const patch = await stage(...diff, '-U2', base, '--', path);
        changes.push({ path, patch: displayPatch(path, patch) });
      }
      pending = { base, tree, token: randomUUID(), expires: Date.now() + 15 * 60000 };
      return { changes, token: pending.token };
    }
    if (base !== approved.base || tree !== approved.tree) {
      return { error: 'Saved files changed after review. Review them again before publishing.' };
    }

    // Build the exact reviewed files, without the private drafts or local code edits.
    const cwd = join(dir, 'site');
    await stage('checkout-index', '--all', '--prefix=' + cwd + '/');
    await symlink(resolve('node_modules'), join(cwd, 'node_modules'), 'dir');
    try {
      await run(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build'], {
        cwd, env: { ...process.env, NODE_ENV: 'production' }, timeout: 120000,
      });
    } catch (err) {
      console.error(err.stderr || err.message);
      const output = [err.stderr, err.stdout].join('\n');
      const broken = output.match(/Broken internal links:\s*([^\n]+)/)?.[1];
      const file = output.match(/\/(content\/[^\n]+?\.(?:md|yaml|json|csv))(?=[:\s]|$)/)?.[1];
      if (file) return { error: 'The build found a problem in ' + file + '. Your edits are saved locally. Nothing was sent.' };
      return { error: 'The site failed its build or link checks. Nothing was sent. ' +
        (broken ? 'Check this link on ' + broken : 'Check the terminal for details.') };
    }
    const upstream = await git(['ls-remote', '--exit-code', repo, 'refs/heads/main']);
    if (upstream.split('\t')[0] !== base || await git(['rev-parse', 'HEAD']) !== base) {
      return { error: 'The site changed on GitHub or locally. Sync main before trying again.' };
    }
    // Push only this tree and its already-public parent. A failed push leaves main untouched.
    const commit = await git(['commit-tree', tree, '-p', base, '-m', 'Update site content from the local editor']);
    await git(['push', '--no-follow-tags', 'origin', commit + ':refs/heads/main']);
    pushed = commit;
    if (await git(['diff', '--cached', '--name-only', base, '--', ...files])) throw new Error('Staged changes');
    await git(['update-ref', 'refs/heads/main', commit, base]);
    await git(['restore', '--staged', '--source=' + commit, '--', ...files]);
    return { commit };
  } catch (err) {
    console.error('Site editor:', err.stderr || err.message);
    if (pushed) return { commit: pushed, warning: 'GitHub received the changes, but local Git needs to be synced.' };
    return { error: 'Could not finish the GitHub check. Your files are still here. Check the terminal before retrying.' };
  } finally {
    publishing = false;
    if (dir) await rm(dir, { recursive: true, force: true });
  }
}
