import type { Card, Priority } from '../types';
import { isBlocked } from './dependencies';

export interface BoardFilter {
  query: string;
  priority: Priority | 'all';
  tag: string | 'all';
  blockedOnly: boolean;
}

export const EMPTY_FILTER: BoardFilter = {
  query: '',
  priority: 'all',
  tag: 'all',
  blockedOnly: false,
};

export function cardMatchesFilter(card: Card, cards: Card[], filter: BoardFilter): boolean {
  if (filter.priority !== 'all' && card.priority !== filter.priority) return false;
  if (filter.tag !== 'all' && !card.tags.includes(filter.tag)) return false;
  if (filter.blockedOnly && !isBlocked(card, cards)) return false;

  const q = filter.query.trim().toLowerCase();
  if (!q) return true;

  const haystack = [
    card.id,
    card.title,
    card.description,
    card.priority,
    `${card.points}pts`,
    ...card.tags,
    ...card.blockedBy,
  ]
    .join(' ')
    .toLowerCase();
  return haystack.includes(q);
}

export function collectTags(cards: Card[]): string[] {
  return [...new Set(cards.flatMap((card) => card.tags))].sort((a, b) => a.localeCompare(b));
}

export function sprintStats(cards: Card[]) {
  const totalPoints = cards.reduce((sum, card) => sum + card.points, 0);
  const completedPoints = cards
    .filter((card) => card.columnId === 'done')
    .reduce((sum, card) => sum + card.points, 0);
  const progress = totalPoints === 0 ? 0 : Math.round((completedPoints / totalPoints) * 100);
  return { totalPoints, completedPoints, progress };
}
