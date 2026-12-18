import rss from '@astrojs/rss';
import { getEntry } from 'astro:content';
import { getLog, getPosts } from '../entries';
import { formatDate } from '../journal.mjs';

export async function GET() {
  const settings = await getEntry('settings', 'site');
  if (!settings) throw new Error('Missing content/site.yaml');
  const { name, address, labels } = settings.data;
  const [posts, log] = await Promise.all([getPosts(false), getLog()]);
  const items = [
    ...posts.map((post) => ({
      title: post.data.title,
      link: new URL('/writing/' + post.id + '/', address).href,
      pubDate: new Date(post.data.date),
      categories: post.data.topics,
      content: post.rendered?.html,
    })),
    ...log.map((entry) => ({
      title: labels.log + ' · ' + formatDate(entry.id.slice(0, 10)),
      link: new URL('/log/#' + entry.id, address).href,
      pubDate: new Date(entry.id.slice(0, 10)),
      content: entry.rendered?.html,
    })),
  ];
  items.sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime());
  return rss({ title: name, description: labels.writing + ' · ' + labels.log, site: address, items });
}
