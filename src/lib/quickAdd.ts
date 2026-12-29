import { CARD_ID_RE, PRIORITIES, TAG_RE, type Priority } from '../types';

export interface QuickAddParse {
  title: string;
  tags: string[];
  priority: Priority;
  points: number;
  blockedBy: string[];
  errors: string[];
}

const TAG_TOKEN = /#([^\s#]+)/g;
const PRIORITY_TOKEN = /!(P[0-3])\b/gi;
const POINTS_TOKEN = /@(\d+)(?:pts?)?\b/gi;
const BLOCKER_TOKEN = />(KB-\d+)\b/gi;

export function parseQuickAdd(input: string): QuickAddParse {
  const errors: string[] = [];
  const tags: string[] = [];
  let priority: Priority = 'P2';
  let points = 1;
  const blockedBy: string[] = [];

  let rest = input.trim();

  rest = rest.replace(TAG_TOKEN, (_full, raw: string) => {
    const tag = raw.replace(/[.,;:]+$/, '');
    if (!TAG_RE.test(tag)) {
      errors.push(`Invalid tag "#${raw}". Use letters, numbers, _ or -.`);
    } else if (!tags.includes(tag.toLowerCase())) {
      tags.push(tag.toLowerCase());
    }
    return ' ';
  });

  rest = rest.replace(PRIORITY_TOKEN, (_full, raw: string) => {
    const value = raw.toUpperCase() as Priority;
    if (!PRIORITIES.includes(value)) {
      errors.push(`Invalid priority "!${raw}". Use !P0 through !P3.`);
    } else {
      priority = value;
    }
    return ' ';
  });

  rest = rest.replace(POINTS_TOKEN, (_full, raw: string) => {
    const value = Number(raw);
    if (!Number.isInteger(value) || value < 0 || value > 100) {
      errors.push(`Invalid points "@${raw}". Use @0pts through @100pts.`);
    } else {
      points = value;
    }
    return ' ';
  });

  rest = rest.replace(BLOCKER_TOKEN, (_full, raw: string) => {
    const id = raw.toUpperCase();
    if (!CARD_ID_RE.test(id)) {
      errors.push(`Invalid blocker ">${raw}". Use >KB-1 style IDs.`);
    } else if (!blockedBy.includes(id)) {
      blockedBy.push(id);
    }
    return ' ';
  });

  const title = rest.replace(/\s+/g, ' ').trim();
  if (!title) errors.push('Title is required. Example: Fix auth race #backend !P0 @3pts >KB-1');

  return { title, tags, priority, points, blockedBy, errors };
}

export function formatQuickAddHint(parsed: QuickAddParse): string {
  const bits = [
    parsed.priority,
    `${parsed.points} pts`,
    ...parsed.tags.map((tag) => `#${tag}`),
    ...parsed.blockedBy.map((id) => `blocked by ${id}`),
  ];
  return bits.join(' · ');
}
