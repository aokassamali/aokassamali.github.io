import { z } from 'astro/zod';
import { webLink } from './library.mjs';

export const projectFields = z.strictObject({
  title: z.string().trim().min(1),
  status: z.enum(['In progress', 'Done', 'On GitHub']),
  summary: z.string().trim().nullish(),
  showcase: z.boolean().optional(),
  order: z.int().nonnegative(),
  started: z.string().regex(/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}$/, 'Use a month and year like Dec 2026.').nullish(),
  link: z.union([webLink, z.literal('')]).nullish(),
  chart: z.literal('sts2-runs').optional(),
}).refine((project) => project.status !== 'On GitHub' || !!project.link, {
  path: ['link'], message: 'Add the GitHub link or choose a different status.',
});

export function parseRuns(csv) {
  const [header, ...lines] = csv.trim().split(/\r?\n/);
  if (header !== 'steps,win_rate') throw new Error('Expected steps,win_rate in content/data/sts2-runs.csv');
  const points = lines.map((line, i) => {
    const match = /^(\d+)\s*,\s*(\d+(?:\.\d+)?)$/.exec(line.trim());
    if (!match) throw new Error('Invalid steps or win rate in content/data/sts2-runs.csv on line ' + (i + 2));
    return { steps: Number(match[1]), win_rate: Number(match[2]) };
  });
  return { 'sts2-runs': { points: points.sort((a, b) => a.steps - b.steps) } };
}

export const runFields = z.strictObject({
  points: z.array(z.strictObject({
    steps: z.int().nonnegative(),
    win_rate: z.number().min(0).max(100),
  })).refine((points) => points.every((p, i) => !i || p.steps !== points[i - 1].steps), 'Use one win rate per step count.'),
});
