import { readFileSync } from 'node:fs';
import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { namePath } from '../../logo';

export function getStaticPaths() {
  const css = readFileSync('public/site.css', 'utf8');
  return Array.from({ length: 6 }, (_, index) => {
    const chapter = String(index + 1);
    const rule = css.split('[data-ch="' + chapter + '"]')[1]?.split('}')[0];
    const head = rule?.match(/--head:\s*(#[\da-f]{6});/i)?.[1];
    const ground = rule?.match(/--ground:\s*(#[\da-f]{6});/i)?.[1];
    if (!head || !ground) throw new Error('Missing favicon colors for chapter ' + chapter);
    return { params: { chapter }, props: { head, ground } };
  });
}

export const GET: APIRoute = async ({ props: { head, ground } }) => {
  // A 16-unit grid keeps each stroke a full pixel wide at standard tab size.
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="-2 -2 16 16">' +
    '<rect x="-2" y="-2" width="16" height="16" rx="3.5" fill="' + head + '"/>' +
    '<path fill="' + ground + '" d="' + namePath + '"/></svg>';
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
