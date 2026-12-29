import {
  BOARD_VERSION,
  CARD_ID_RE,
  COLUMN_IDS,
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
import { maxCardNumber } from './ids';

export interface ParseResult {
  ok: boolean;
  board: BoardState | null;
  errors: string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || value.length < 10) return false;
  const time = Date.parse(value);
  return Number.isFinite(time);
}

function asPriority(value: unknown): Priority | null {
  return typeof value === 'string' && (PRIORITIES as readonly string[]).includes(value)
    ? (value as Priority)
    : null;
}

function asColumnId(value: unknown): ColumnId | null {
  return typeof value === 'string' && (COLUMN_IDS as readonly string[]).includes(value)
    ? (value as ColumnId)
    : null;
}

function parseColumns(raw: unknown, errors: string[]): Column[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    errors.push('Board.columns must be a non-empty array.');
    return DEFAULT_COLUMNS.map((column) => ({ ...column }));
  }

  const columns: Column[] = [];
  const seen = new Set<string>();
  raw.forEach((item, index) => {
    if (!isRecord(item)) {
      errors.push(`columns[${index}] must be an object.`);
      return;
    }
    const id = asColumnId(item.id);
    if (!id) {
      errors.push(`columns[${index}].id must be one of: ${COLUMN_IDS.join(', ')}.`);
      return;
    }
    if (seen.has(id)) {
      errors.push(`Duplicate column id "${id}".`);
      return;
    }
    if (typeof item.title !== 'string' || !item.title.trim()) {
      errors.push(`columns[${index}].title must be a non-empty string.`);
      return;
    }
    seen.add(id);
    columns.push({ id, title: item.title.trim() });
  });

  for (const required of DEFAULT_COLUMNS) {
    if (!seen.has(required.id)) {
      columns.push({ ...required });
    }
  }

  const order = new Map(COLUMN_IDS.map((id, index) => [id, index]));
  columns.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  return columns;
}

function parseCard(raw: unknown, index: number, errors: string[]): Card | null {
  if (!isRecord(raw)) {
    errors.push(`cards[${index}] must be an object.`);
    return null;
  }

  const id = typeof raw.id === 'string' ? raw.id.trim().toUpperCase() : '';
  if (!CARD_ID_RE.test(id)) {
    errors.push(`cards[${index}].id must look like KB-1.`);
  }

  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  if (!title) errors.push(`cards[${index}] (${id || '?'}) needs a title.`);

  const description = typeof raw.description === 'string' ? raw.description : '';
  const priority = asPriority(raw.priority);
  if (!priority) errors.push(`cards[${index}] (${id || '?'}) priority must be P0–P3.`);

  const points = raw.points;
  if (typeof points !== 'number' || !Number.isInteger(points) || points < 0 || points > 100) {
    errors.push(`cards[${index}] (${id || '?'}) points must be an integer from 0 to 100.`);
  }

  const tags: string[] = [];
  if (raw.tags !== undefined) {
    if (!Array.isArray(raw.tags)) {
      errors.push(`cards[${index}] (${id || '?'}) tags must be an array of strings.`);
    } else {
      raw.tags.forEach((tag, tagIndex) => {
        if (typeof tag !== 'string' || !TAG_RE.test(tag)) {
          errors.push(`cards[${index}] (${id || '?'}) tags[${tagIndex}] is invalid.`);
        } else if (!tags.includes(tag.toLowerCase())) {
          tags.push(tag.toLowerCase());
        }
      });
    }
  }

  const columnId = asColumnId(raw.columnId);
  if (!columnId) {
    errors.push(`cards[${index}] (${id || '?'}) columnId must be one of: ${COLUMN_IDS.join(', ')}.`);
  }

  const blockedBy: string[] = [];
  if (raw.blockedBy !== undefined) {
    if (!Array.isArray(raw.blockedBy)) {
      errors.push(`cards[${index}] (${id || '?'}) blockedBy must be an array of card IDs.`);
    } else {
      raw.blockedBy.forEach((dep, depIndex) => {
        if (typeof dep !== 'string' || !CARD_ID_RE.test(dep.trim().toUpperCase())) {
          errors.push(`cards[${index}] (${id || '?'}) blockedBy[${depIndex}] must look like KB-1.`);
        } else {
          const normalized = dep.trim().toUpperCase();
          if (!blockedBy.includes(normalized)) blockedBy.push(normalized);
        }
      });
    }
  }

  if (!isIsoDate(raw.createdAt)) {
    errors.push(`cards[${index}] (${id || '?'}) createdAt must be an ISO timestamp.`);
  }
  if (!isIsoDate(raw.updatedAt)) {
    errors.push(`cards[${index}] (${id || '?'}) updatedAt must be an ISO timestamp.`);
  }

  if (!CARD_ID_RE.test(id) || !title || !priority || !columnId) return null;
  if (typeof points !== 'number' || !Number.isInteger(points)) return null;
  if (!isIsoDate(raw.createdAt) || !isIsoDate(raw.updatedAt)) return null;

  return {
    id,
    title,
    description,
    priority,
    points,
    tags,
    columnId,
    blockedBy,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

export function validateBoard(raw: unknown): ParseResult {
  const errors: string[] = [];
  if (!isRecord(raw)) {
    return { ok: false, board: null, errors: ['Board JSON must be an object.'] };
  }

  if (raw.version !== BOARD_VERSION) {
    errors.push(`Unsupported board version "${String(raw.version)}". Expected ${BOARD_VERSION}.`);
  }

  const title = typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : 'Untitled Sprint';
  const columns = parseColumns(raw.columns, errors);

  if (!Array.isArray(raw.cards)) {
    errors.push('Board.cards must be an array.');
    return { ok: false, board: null, errors };
  }

  const cards: Card[] = [];
  const seen = new Set<string>();
  raw.cards.forEach((item, index) => {
    const card = parseCard(item, index, errors);
    if (!card) return;
    if (seen.has(card.id)) {
      errors.push(`Duplicate card id ${card.id}.`);
      return;
    }
    seen.add(card.id);
    cards.push(card);
  });

  for (const card of cards) {
    if (card.blockedBy.includes(card.id)) {
      errors.push(`${card.id} cannot block itself.`);
    }
    for (const dep of card.blockedBy) {
      if (!seen.has(dep)) errors.push(`${card.id} is blockedBy unknown card ${dep}.`);
    }
  }

  const cycle = detectCycle(cards);
  if (!cycle.ok && cycle.message) errors.push(cycle.message);

  let nextId = typeof raw.nextId === 'number' && Number.isInteger(raw.nextId) ? raw.nextId : 1;
  const maxId = maxCardNumber(cards);
  if (nextId <= maxId) nextId = maxId + 1;
  if (nextId < 1) nextId = 1;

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

export function parseBoardJson(text: string): ParseResult {
  try {
    return validateBoard(JSON.parse(text) as unknown);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Invalid JSON.';
    return { ok: false, board: null, errors: [`Could not parse JSON: ${message}`] };
  }
}

export function serializeBoard(board: BoardState): string {
  const payload: BoardState = {
    version: 1,
    title: board.title,
    nextId: board.nextId,
    columns: board.columns,
    cards: board.cards.map((card) => ({
      ...card,
      tags: [...card.tags],
      blockedBy: [...card.blockedBy],
    })),
  };
  return `${JSON.stringify(payload, null, 2)}\n`;
}

export function cloneBoard(board: BoardState): BoardState {
  return JSON.parse(serializeBoard(board)) as BoardState;
}
