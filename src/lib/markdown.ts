import {
  CARD_ID_RE,
  DEFAULT_COLUMNS,
  PRIORITIES,
  TAG_RE,
  type BoardState,
  type Card,
  type Column,
  type ColumnId,
  type Priority,
} from '../types';
import { detectCycle } from './dependencies';
import { maxCardNumber, nowIso } from './ids';
import type { ParseResult } from './json';

const COLUMN_ALIASES: Record<string, ColumnId> = {
  backlog: 'backlog',
  'in progress': 'in-progress',
  'in-progress': 'in-progress',
  doing: 'in-progress',
  'blocked / review': 'blocked-review',
  'blocked/review': 'blocked-review',
  blocked: 'blocked-review',
  review: 'blocked-review',
  done: 'done',
  complete: 'done',
  completed: 'done',
};

const CARD_LINE =
  /^- \[([ xX])\] \*\*(KB-\d+)\*\* (.+)$/;

function normalizeHeading(title: string): string {
  return title.trim().toLowerCase().replace(/\s+/g, ' ');
}

function columnIdFromHeading(title: string, columns: Column[]): ColumnId | null {
  const normalized = normalizeHeading(title);
  const alias = COLUMN_ALIASES[normalized];
  if (alias) return alias;
  const match = columns.find((column) => normalizeHeading(column.title) === normalized);
  return match?.id ?? null;
}

function parseTokens(rawTitle: string): {
  title: string;
  priority: Priority;
  points: number;
  tags: string[];
  blockedBy: string[];
  errors: string[];
} {
  const errors: string[] = [];
  let priority: Priority = 'P2';
  let points = 1;
  const tags: string[] = [];
  const blockedBy: string[] = [];

  const title = rawTitle
    .replace(/`([^`]+)`/g, (_full, token: string) => {
      const value = token.trim();
      if (/^!P[0-3]$/i.test(value)) {
        priority = value.slice(1).toUpperCase() as Priority;
        return '';
      }
      if (/^@\d+(?:pts?)?$/i.test(value)) {
        points = Number(value.replace(/[^\d]/g, ''));
        return '';
      }
      if (value.startsWith('#')) {
        const tag = value.slice(1).toLowerCase();
        if (!TAG_RE.test(tag)) errors.push(`Invalid tag \`${value}\`.`);
        else if (!tags.includes(tag)) tags.push(tag);
        return '';
      }
      const blocked = /^blockedBy:(KB-\d+(?:,KB-\d+)*)$/i.exec(value);
      if (blocked) {
        for (const id of blocked[1].toUpperCase().split(',')) {
          if (!CARD_ID_RE.test(id)) errors.push(`Invalid blocker \`${value}\`.`);
          else if (!blockedBy.includes(id)) blockedBy.push(id);
        }
        return '';
      }
      errors.push(`Unknown card token \`${value}\`.`);
      return '';
    })
    .replace(/\s+/g, ' ')
    .trim();

  if (!PRIORITIES.includes(priority)) errors.push(`Invalid priority on "${title}".`);
  if (!Number.isInteger(points) || points < 0 || points > 100) {
    errors.push(`Invalid points on "${title}".`);
  }

  return { title, priority, points, tags, blockedBy, errors };
}

export function serializeMarkdown(board: BoardState): string {
  const lines: string[] = [
    `# ${board.title}`,
    '',
    `<!-- zc-kanban:v1 nextId=${board.nextId} -->`,
    '',
  ];

  for (const column of board.columns) {
    lines.push(`## ${column.title}`, '');
    const cards = board.cards.filter((card) => card.columnId === column.id);
    if (cards.length === 0) {
      lines.push('_No cards._', '');
      continue;
    }
    for (const card of cards) {
      const check = card.columnId === 'done' ? 'x' : ' ';
      const tokens = [
        `\`!${card.priority}\``,
        `\`@${card.points}pts\``,
        ...card.tags.map((tag) => `\`#${tag}\``),
      ];
      if (card.blockedBy.length > 0) {
        tokens.push(`\`blockedBy:${card.blockedBy.join(',')}\``);
      }
      lines.push(`- [${check}] **${card.id}** ${card.title} ${tokens.join(' ')}`.trimEnd());
      if (card.description.trim()) {
        for (const descLine of card.description.replace(/\r\n/g, '\n').split('\n')) {
          lines.push(`  ${descLine}`);
        }
      }
    }
    lines.push('');
  }

  return `${lines.join('\n').trimEnd()}\n`;
}

export function parseMarkdown(text: string): ParseResult {
  const errors: string[] = [];
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  let title = 'Untitled Sprint';
  let nextId = 1;
  const columns: Column[] = DEFAULT_COLUMNS.map((column) => ({ ...column }));
  const cards: Card[] = [];
  const seen = new Set<string>();

  let currentColumn: ColumnId | null = null;
  let currentCard: Card | null = null;
  const stamp = nowIso();

  const flushCard = () => {
    if (!currentCard) return;
    currentCard.description = currentCard.description.replace(/^\n+|\n+$/g, '');
    cards.push(currentCard);
    currentCard = null;
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      if (currentCard && currentCard.description) currentCard.description += '\n';
      continue;
    }

    const meta = /^<!--\s*zc-kanban:v1\s+nextId=(\d+)\s*-->$/.exec(trimmed);
    if (meta) {
      nextId = Number(meta[1]);
      continue;
    }

    if (trimmed.startsWith('# ') && !trimmed.startsWith('## ')) {
      title = trimmed.slice(2).trim() || title;
      continue;
    }

    if (trimmed.startsWith('## ')) {
      flushCard();
      const heading = trimmed.slice(3).trim();
      const columnId = columnIdFromHeading(heading, columns);
      if (!columnId) {
        errors.push(`Unknown column heading "## ${heading}". Use Backlog, In Progress, Blocked / Review, or Done.`);
        currentColumn = null;
      } else {
        currentColumn = columnId;
        const column = columns.find((item) => item.id === columnId);
        if (column) column.title = heading;
      }
      continue;
    }

    if (trimmed === '_No cards._') {
      flushCard();
      continue;
    }

    const cardMatch = CARD_LINE.exec(trimmed);
    if (cardMatch) {
      flushCard();
      if (!currentColumn) {
        errors.push(`Card on line ${i + 1} appears before a ## Column heading.`);
        continue;
      }
      const id = cardMatch[2].toUpperCase();
      if (seen.has(id)) {
        errors.push(`Duplicate card id ${id}.`);
        continue;
      }
      const parsed = parseTokens(cardMatch[3]);
      errors.push(...parsed.errors.map((error) => `${id}: ${error}`));
      if (!parsed.title) {
        errors.push(`${id} needs a title.`);
        continue;
      }
      seen.add(id);
      currentCard = {
        id,
        title: parsed.title,
        description: '',
        priority: parsed.priority,
        points: parsed.points,
        tags: parsed.tags,
        columnId: currentColumn,
        blockedBy: parsed.blockedBy,
        createdAt: stamp,
        updatedAt: stamp,
      };
      continue;
    }

    if (currentCard && (/^\s{2,}/.test(line) || trimmed.startsWith('>'))) {
      const desc = line.replace(/^\s{2}/, '').replace(/^>\s?/, '');
      currentCard.description = currentCard.description
        ? `${currentCard.description.replace(/\n+$/, '')}\n${desc}`
        : desc;
      continue;
    }

    if (trimmed.startsWith('<!--')) continue;
    errors.push(`Could not parse line ${i + 1}: ${trimmed}`);
  }

  flushCard();

  const known = new Set(cards.map((card) => card.id));
  for (const card of cards) {
    if (card.blockedBy.includes(card.id)) errors.push(`${card.id} cannot block itself.`);
    for (const dep of card.blockedBy) {
      if (!known.has(dep)) errors.push(`${card.id} is blockedBy unknown card ${dep}.`);
    }
  }

  const cycle = detectCycle(cards);
  if (!cycle.ok && cycle.message) errors.push(cycle.message);

  const maxId = maxCardNumber(cards);
  if (!Number.isInteger(nextId) || nextId <= maxId) nextId = maxId + 1;

  if (errors.length > 0) return { ok: false, board: null, errors };

  return {
    ok: true,
    board: {
      version: 1,
      title,
      nextId,
      columns,
      cards,
    },
    errors: [],
  };
}

export function detectPortableFormat(filename: string, text: string): 'json' | 'markdown' {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.md') || lower.endsWith('.markdown')) return 'markdown';
  if (lower.endsWith('.json')) return 'json';
  const trimmed = text.trim();
  if (trimmed.startsWith('{')) return 'json';
  return 'markdown';
}
