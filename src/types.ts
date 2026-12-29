export const PRIORITIES = ['P0', 'P1', 'P2', 'P3'] as const;
export type Priority = (typeof PRIORITIES)[number];

export const COLUMN_IDS = ['backlog', 'in-progress', 'blocked-review', 'done'] as const;
export type ColumnId = (typeof COLUMN_IDS)[number];

export interface Column {
  id: ColumnId;
  title: string;
}

export interface Card {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  points: number;
  tags: string[];
  columnId: ColumnId;
  blockedBy: string[];
  createdAt: string;
  updatedAt: string;
}

export interface BoardState {
  version: 1;
  title: string;
  nextId: number;
  columns: Column[];
  cards: Card[];
}

export const DEFAULT_COLUMNS: Column[] = [
  { id: 'backlog', title: 'Backlog' },
  { id: 'in-progress', title: 'In Progress' },
  { id: 'blocked-review', title: 'Blocked / Review' },
  { id: 'done', title: 'Done' },
];

export const STORAGE_KEY = 'zero-cloud-kanban:v1';
export const BOARD_VERSION = 1 as const;
export const CARD_ID_RE = /^KB-\d+$/;
export const TAG_RE = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,31}$/;
